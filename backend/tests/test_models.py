from datetime import date
from decimal import Decimal
import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.seed import seed_demo_data
from app.models.campaign import Campaign, DailyCampaignMetric


def test_duplicate_daily_metric_prevented(db_session: Session) -> None:
    camp = Campaign(
        name="Unique Test Campaign",
        platform="Google Ads",
        campaign_type="Search",
        status="active",
        objective="conversions",
        budget=Decimal("500.00"),
        currency="USD",
        start_date=date(2026, 12, 1),
        data_source="TEST",
    )
    db_session.add(camp)
    db_session.flush()

    m1 = DailyCampaignMetric(
        campaign_id=camp.id,
        metric_date=date(2026, 12, 2),
        impressions=1000,
        clicks=50,
        cost=Decimal("75.00"),
        conversions=Decimal("5"),
        conversion_value=Decimal("250.00"),
        currency="USD",
        data_source="TEST",
    )
    db_session.add(m1)
    db_session.commit()

    m2 = DailyCampaignMetric(
        campaign_id=camp.id,
        metric_date=date(2026, 12, 2),
        impressions=1100,
        clicks=55,
        cost=Decimal("80.00"),
        conversions=Decimal("6"),
        conversion_value=Decimal("300.00"),
        currency="USD",
        data_source="TEST",
    )
    db_session.add(m2)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_clicks_cannot_exceed_impressions(db_session: Session) -> None:
    camp = Campaign(
        name="Check Constraint Campaign",
        platform="Meta Ads",
        campaign_type="Paid Social",
        status="active",
        objective="purchases",
        budget=Decimal("200.00"),
        currency="USD",
        start_date=date(2026, 12, 1),
        data_source="TEST",
    )
    db_session.add(camp)
    db_session.flush()

    bad = DailyCampaignMetric(
        campaign_id=camp.id,
        metric_date=date(2026, 12, 2),
        impressions=10,
        clicks=20,
        cost=Decimal("10.00"),
        conversions=Decimal("0"),
        conversion_value=Decimal("0"),
        currency="USD",
        data_source="TEST",
    )
    db_session.add(bad)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_seed_demo_data_is_idempotent(db_session: Session) -> None:
    first = seed_demo_data(db_session, days=95, anchor=date(2026, 12, 19))
    assert first["campaigns_created"] == 12
    assert first["metrics_created"] == 12 * 95

    second = seed_demo_data(db_session, days=95, anchor=date(2026, 12, 19))
    assert second["campaigns_created"] == 0
    assert second["metrics_created"] == 0
