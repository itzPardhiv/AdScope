from datetime import date, timedelta
from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.database.seed import seed_demo_data
from app.integrations.google_ads import GoogleAdsProvider
from app.models.campaign import Campaign, DailyCampaignMetric
from app.services.anomaly_service import AnomalyThresholds, detect_anomalies_for_campaign


def _make_campaign_and_metrics(
    *,
    spend_mult: float = 1.0,
    ctr_val: float = 0.04,
    cvr_val: float = 0.05,
    zero_conv_recent: bool = False,
    baseline_days: int = 21,
    recent_days: int = 7,
) -> tuple[Campaign, list[DailyCampaignMetric], date]:
    camp = Campaign(
        id="anom-cmp-1",
        name="Anomaly Unit Test Campaign",
        platform="Google Ads",
        campaign_type="Search",
        status="active",
        objective="conversions",
        budget=Decimal("1000.00"),
        currency="USD",
        start_date=date(2026, 11, 1),
        data_source="TEST",
    )
    anchor = date(2026, 12, 19)
    total = baseline_days + recent_days
    rows: list[DailyCampaignMetric] = []
    for i in range(total):
        d = anchor - timedelta(days=total - 1 - i)
        is_recent = i >= baseline_days
        cost = Decimal("100.00") * Decimal(str(spend_mult if is_recent else 1.0))
        imp = 10000
        clicks = int(imp * (ctr_val if is_recent else 0.04))
        conv = Decimal("0") if (is_recent and zero_conv_recent) else Decimal(str(int(clicks * (cvr_val if is_recent else 0.05))))
        val = conv * Decimal("100.00")
        rows.append(
            DailyCampaignMetric(
                campaign_id=camp.id,
                metric_date=d,
                impressions=imp,
                clicks=clicks,
                cost=cost,
                conversions=conv,
                conversion_value=val,
                currency="USD",
                data_source="TEST",
            )
        )
    return camp, rows, anchor


def test_anomaly_detection_flags_spend_spike_and_cpa_and_ctr_drop() -> None:
    camp, rows, anchor = _make_campaign_and_metrics(spend_mult=1.8, ctr_val=0.02, cvr_val=0.02)
    anomalies = detect_anomalies_for_campaign(
        campaign=camp,
        metrics=rows,
        anchor_date=anchor,
        thresholds=AnomalyThresholds(),
    )
    metrics_flagged = {a.metric for a in anomalies}
    assert "cost" in metrics_flagged
    assert "ctr" in metrics_flagged
    assert "cpc" in metrics_flagged
    assert "conversions" in metrics_flagged
    assert "cpa" in metrics_flagged
    assert "conversion_value" in metrics_flagged


def test_anomaly_detection_flags_spend_without_conversions() -> None:
    camp, rows, anchor = _make_campaign_and_metrics(zero_conv_recent=True)
    anomalies = detect_anomalies_for_campaign(campaign=camp, metrics=rows, anchor_date=anchor)
    assert any("Zero conversions" in a.title for a in anomalies)


def test_anomaly_detection_skips_insufficient_history() -> None:
    camp, rows, anchor = _make_campaign_and_metrics(baseline_days=3, recent_days=2, spend_mult=5.0)
    anomalies = detect_anomalies_for_campaign(campaign=camp, metrics=rows, anchor_date=anchor)
    assert anomalies == []


def test_compare_endpoint_returns_no_universal_winner(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=35, anchor=date(2026, 12, 19))
    res = client.get("/api/v1/compare?ids=demo-cmp-01,demo-cmp-04&days=30")
    assert res.status_code == 200
    body = res.json()
    assert len(body["entities"]) == 2
    assert len(body["deltas"]) == 11
    assert "best_by_objective" in body
    assert "No universal winning campaign" in body["methodology_note"]


def test_insights_detect_and_lifecycle(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=45, anchor=date(2026, 12, 19))
    det = client.post("/api/v1/insights/detect")
    assert det.status_code == 200
    items = det.json()["items"]
    assert len(items) > 0

    first_id = items[0]["id"]
    upd = client.patch(f"/api/v1/insights/{first_id}", json={"status": "dismissed"})
    assert upd.status_code == 200
    assert upd.json()["status"] == "dismissed"


def test_reports_create_export_pdf_csv_and_delete(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=30, anchor=date(2026, 12, 19))
    created = client.post(
        "/api/v1/reports",
        json={"title": "Release Verification Report", "output_format": "PDF", "date_range_preset": "30d"},
    )
    assert created.status_code == 201
    rid = created.json()["id"]

    csv_res = client.get(f"/api/v1/reports/{rid}/export?format=csv")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "Release Verification Report" in csv_res.text

    pdf_res = client.get(f"/api/v1/reports/{rid}/export?format=pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF")

    del_res = client.delete(f"/api/v1/reports/{rid}")
    assert del_res.status_code == 200


def test_google_ads_provider_reports_not_connected_without_secrets(client: TestClient, monkeypatch) -> None:
    for var in (
        "GOOGLE_ADS_DEVELOPER_TOKEN",
        "GOOGLE_ADS_CLIENT_ID",
        "GOOGLE_ADS_CLIENT_SECRET",
        "GOOGLE_ADS_REFRESH_TOKEN",
    ):
        monkeypatch.delenv(var, raising=False)

    res = client.get("/api/v1/integrations")
    assert res.status_code == 200
    gads = res.json()["integrations"][0]
    assert gads["connected"] is False
    assert gads["status"] == "not_connected"

    oauth = client.post("/api/v1/integrations/google-ads/oauth/start")
    assert oauth.status_code == 503

    provider = GoogleAdsProvider()
    state = provider.generate_oauth_state()
    assert provider.validate_oauth_state(state) is True
    assert provider.validate_oauth_state(state) is False
