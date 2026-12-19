from datetime import date
import io
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.seed import seed_demo_data
from app.imports.parser import neutralize_csv_cell, sanitize_filename
from app.models.campaign import DailyCampaignMetric


def test_template_download(client: TestClient) -> None:
    res = client.get("/api/v1/imports/template")
    assert res.status_code == 200
    assert "text/csv" in res.headers["content-type"]
    assert "campaign_id" in res.text
    assert "conversion_value" in res.text


def test_filename_sanitization_and_formula_neutralization() -> None:
    assert sanitize_filename("../../etc/passwd.csv") == "passwd.csv"
    assert sanitize_filename("bad file$name.txt") == "bad_file_name.txt.csv"
    assert neutralize_csv_cell("=CMD|' /C calc'!A0").startswith("'")
    assert neutralize_csv_cell("+SUM(A1:A2)").startswith("'")
    assert neutralize_csv_cell("normal value") == "normal value"


def test_valid_csv_end_to_end_and_idempotent_confirm(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=10, anchor=date(2026, 12, 19))

    csv_content = (
        "date,campaign_id,Views,clicks,Ad Spend,conversions,Conversions Value,currency\n"
        "2026-12-20,demo-cmp-01,25000,1400,1600.00,65,10270.00,USD\n"
        "2026-12-21,demo-cmp-04,110000,1900,2200.00,52,7384.00,USD\n"
    )
    upload_res = client.post(
        "/api/v1/imports/upload",
        files={"file": ("alt_headers.csv", io.BytesIO(csv_content.encode("utf-8")), "text/csv")},
    )
    assert upload_res.status_code == 201
    uploaded = upload_res.json()
    import_id = uploaded["id"]

    # Check alternative header auto-mapping
    assert uploaded["suggested_mapping"]["impressions"] == "Views"
    assert uploaded["suggested_mapping"]["cost"] == "Ad Spend"
    assert uploaded["suggested_mapping"]["conversion_value"] == "Conversions Value"

    # Validate / preview must NOT persist campaign metrics yet
    before_count = len(
        db_session.execute(
            select(DailyCampaignMetric).where(DailyCampaignMetric.data_source == "CSV_IMPORT")
        ).scalars().all()
    )
    val_res = client.post(
        f"/api/v1/imports/{import_id}/validate",
        json={"mapping": uploaded["suggested_mapping"], "duplicate_strategy": "skip"},
    )
    assert val_res.status_code == 200
    preview = val_res.json()
    assert preview["valid_rows"] == 2
    assert preview["invalid_rows"] == 0
    assert preview["duplicate_rows"] == 0

    during_count = len(
        db_session.execute(
            select(DailyCampaignMetric).where(DailyCampaignMetric.data_source == "CSV_IMPORT")
        ).scalars().all()
    )
    assert during_count == before_count == 0

    # Confirm requires explicit confirmed=true
    blocked = client.post(f"/api/v1/imports/{import_id}/confirm", json={"confirmed": False})
    assert blocked.status_code == 400

    # Confirm persists rows with import_id provenance
    conf1 = client.post(
        f"/api/v1/imports/{import_id}/confirm",
        json={"mapping": uploaded["suggested_mapping"], "duplicate_strategy": "skip", "confirmed": True},
    )
    assert conf1.status_code == 200
    body1 = conf1.json()
    assert body1["imported_rows"] == 2
    assert body1["already_confirmed"] is False

    persisted = (
        db_session.execute(
            select(DailyCampaignMetric).where(DailyCampaignMetric.import_id == import_id)
        )
        .scalars()
        .all()
    )
    assert len(persisted) == 2

    # Second confirm is idempotent
    conf2 = client.post(
        f"/api/v1/imports/{import_id}/confirm",
        json={"confirmed": True},
    )
    assert conf2.status_code == 200
    assert conf2.json()["already_confirmed"] is True

    # Verify imported rows appear in live dashboard analytics
    dash = client.get("/api/v1/dashboard/summary?start_date=2026-12-20&end_date=2026-12-21")
    assert dash.status_code == 200
    assert dash.json()["data_source_label"] == "CSV_IMPORT"
    assert dash.json()["current"]["cost"] == "3800.00"


def test_validation_catches_errors_and_exports_error_csv(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=5, anchor=date(2026, 12, 19))

    bad_csv = (
        "date,campaign_id,impressions,clicks,cost,conversions,conversion_value,currency\n"
        "2026-12-22,demo-cmp-01,1000,1200,500.00,10,1500.00,USD\n"
        "not-a-date,demo-cmp-02,15000,320,-45.00,5,750.00,XYZ\n"
        "2026-12-22,unknown-cmp,12000,240,310.00,-1,400.00,USD\n"
    )
    up = client.post(
        "/api/v1/imports/upload",
        files={"file": ("bad.csv", io.BytesIO(bad_csv.encode("utf-8")), "text/csv")},
    ).json()

    val = client.post(
        f"/api/v1/imports/{up['id']}/validate",
        json={"mapping": up["suggested_mapping"], "duplicate_strategy": "skip"},
    ).json()
    assert val["valid_rows"] == 0
    assert val["invalid_rows"] == 3
    assert val["can_confirm"] is False

    err_types = {e["error_type"] for e in val["errors_sample"]}
    assert "clicks_exceed_impressions" in err_types
    assert "invalid_date" in err_types
    assert "negative_value" in err_types
    assert "invalid_currency" in err_types
    assert "invalid_campaign_id" in err_types

    dl = client.get(f"/api/v1/imports/{up['id']}/errors/download")
    assert dl.status_code == 200
    assert "clicks_exceed_impressions" in dl.text


def test_duplicate_detection_in_file_and_error_strategy(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=5, anchor=date(2026, 12, 19))

    dup_csv = (
        "date,campaign_id,impressions,clicks,cost,conversions,conversion_value,currency\n"
        "2026-12-25,demo-cmp-01,20000,1000,1200.00,50,7500.00,USD\n"
        "2026-12-25,demo-cmp-01,20500,1020,1210.00,51,7650.00,USD\n"
    )
    up = client.post(
        "/api/v1/imports/upload",
        files={"file": ("dups.csv", io.BytesIO(dup_csv.encode("utf-8")), "text/csv")},
    ).json()

    val_err = client.post(
        f"/api/v1/imports/{up['id']}/validate",
        json={"mapping": up["suggested_mapping"], "duplicate_strategy": "error"},
    ).json()
    assert val_err["duplicate_rows"] == 1
    assert val_err["can_confirm"] is False

    blocked = client.post(
        f"/api/v1/imports/{up['id']}/confirm",
        json={"mapping": up["suggested_mapping"], "duplicate_strategy": "error", "confirmed": True},
    )
    assert blocked.status_code == 400


def test_empty_and_invalid_encoding_rejected(client: TestClient) -> None:
    empty = client.post(
        "/api/v1/imports/upload",
        files={"file": ("empty.csv", io.BytesIO(b""), "text/csv")},
    )
    assert empty.status_code == 400

    bad_utf8 = client.post(
        "/api/v1/imports/upload",
        files={"file": ("latin.csv", io.BytesIO(b"\xff\xfe\x80\x81"), "text/csv")},
    )
    assert bad_utf8.status_code == 400


def test_ambiguous_headers_not_silently_mapped(client: TestClient) -> None:
    amb_csv = (
        "date,campaign_id,impressions,clicks,spend,ad_spend,conversions,conversion_value\n"
        "2026-12-20,demo-cmp-01,1000,50,100.00,105.00,5,500.00\n"
    )
    res = client.post(
        "/api/v1/imports/upload",
        files={"file": ("ambiguous.csv", io.BytesIO(amb_csv.encode("utf-8")), "text/csv")},
    )
    assert res.status_code == 201
    body = res.json()
    assert "cost" in body["ambiguous_fields"]
    assert "cost" not in body["suggested_mapping"]


def test_missing_required_mapping_returns_error(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=5, anchor=date(2026, 12, 19))
    csv_text = "date,impressions,clicks\n2026-12-20,1000,50\n"
    up = client.post(
        "/api/v1/imports/upload",
        files={"file": ("missing.csv", io.BytesIO(csv_text.encode("utf-8")), "text/csv")},
    ).json()
    val = client.post(
        f"/api/v1/imports/{up['id']}/validate",
        json={"mapping": {"date": "date"}, "duplicate_strategy": "skip"},
    ).json()
    assert val["valid_rows"] == 0
    assert any(e["error_type"] == "missing_required_mapping" for e in val["errors_sample"])
