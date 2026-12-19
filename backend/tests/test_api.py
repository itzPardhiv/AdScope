from datetime import date
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.database.seed import seed_demo_data


def test_health_endpoint(client: TestClient) -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"


def test_campaign_crud_and_archive(client: TestClient) -> None:
    create_payload = {
        "name": "API CRUD Test Campaign",
        "platform": "Google Ads",
        "campaign_type": "Search",
        "status": "active",
        "objective": "conversions",
        "budget": "1250.50",
        "currency": "usd",
        "start_date": "2026-12-01",
    }
    created_res = client.post("/api/v1/campaigns", json=create_payload)
    assert created_res.status_code == 201
    created = created_res.json()
    assert created["currency"] == "USD"
    camp_id = created["id"]

    # Read
    get_res = client.get(f"/api/v1/campaigns/{camp_id}")
    assert get_res.status_code == 200
    assert get_res.json()["name"] == "API CRUD Test Campaign"

    # Update
    patch_res = client.patch(f"/api/v1/campaigns/{camp_id}", json={"status": "paused", "budget": "1500.00"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "paused"
    assert patch_res.json()["budget"] == "1500.00"

    # Archive (soft delete)
    del_res = client.delete(f"/api/v1/campaigns/{camp_id}")
    assert del_res.status_code == 200
    assert del_res.json()["is_archived"] is True

    # Excluded from default list
    list_res = client.get("/api/v1/campaigns")
    assert list_res.status_code == 200
    assert all(item["id"] != camp_id for item in list_res.json()["items"])

    # Visible when include_archived=true
    archived_res = client.get("/api/v1/campaigns?include_archived=true")
    assert any(item["id"] == camp_id for item in archived_res.json()["items"])


def test_campaign_not_found_returns_404(client: TestClient) -> None:
    res = client.get("/api/v1/campaigns/nonexistent-id")
    assert res.status_code == 404


def test_dashboard_and_analytics_with_demo_data(client: TestClient, db_session: Session) -> None:
    seed_demo_data(db_session, days=95, anchor=date(2026, 12, 19))

    summary_res = client.get("/api/v1/dashboard/summary?days=30")
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert summary["data_source_label"] == "DEMO"
    assert summary["campaign_count"] == 12
    assert float(summary["current"]["cost"]) > 0
    assert float(summary["current"]["roas"]) > 0

    trends_res = client.get("/api/v1/dashboard/trends?days=14")
    assert trends_res.status_code == 200
    assert len(trends_res.json()["points"]) == 14

    overview_res = client.get("/api/v1/analytics/overview?days=30")
    assert overview_res.status_code == 200
    assert len(overview_res.json()["by_platform"]) == 5

    # Filtering & pagination
    filtered_res = client.get("/api/v1/analytics/campaigns?platform=Meta%20Ads&page=1&page_size=2")
    assert filtered_res.status_code == 200
    body = filtered_res.json()
    assert len(body["items"]) == 2
    assert all(i["platform"] == "Meta Ads" for i in body["items"])
