"""Repeatable, idempotent demo data seed script for AdScope.

Creates:
- 12 DEMO campaigns across 5 advertising platforms
- 95 days of daily performance metrics per campaign (1,140 atomic rows)
- Intentional anomaly scenarios (CPA spike, spend burst, conversion drop) for future detection
Every seeded record is explicitly tagged with data_source="DEMO".
"""

from datetime import date, timedelta
from decimal import Decimal
import random
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.models.campaign import Campaign, DailyCampaignMetric

DEMO_CAMPAIGNS = [
    {
        "id": "demo-cmp-01",
        "name": "[DEMO] US Brand Search — Exact Match",
        "platform": "Google Ads",
        "campaign_type": "Search",
        "status": "active",
        "objective": "conversions",
        "budget": Decimal("1850.00"),
        "daily_spend": 1720.0,
        "cpm": 68.5,
        "ctr": 0.058,
        "cvr": 0.048,
        "aov": 158.0,
    },
    {
        "id": "demo-cmp-02",
        "name": "[DEMO] Performance Max — Core Catalog",
        "platform": "Google Ads",
        "campaign_type": "Performance Max",
        "status": "active",
        "objective": "revenue",
        "budget": Decimal("3200.00"),
        "daily_spend": 2980.0,
        "cpm": 22.8,
        "ctr": 0.019,
        "cvr": 0.031,
        "aov": 148.0,
    },
    {
        "id": "demo-cmp-03",
        "name": "[DEMO] Non-Brand High-Intent Search",
        "platform": "Google Ads",
        "campaign_type": "Search",
        "status": "active",
        "objective": "conversions",
        "budget": Decimal("2100.00"),
        "daily_spend": 1940.0,
        "cpm": 58.2,
        "ctr": 0.031,
        "cvr": 0.029,
        "aov": 155.0,
        "anomaly": "cpa_spike",
    },
    {
        "id": "demo-cmp-04",
        "name": "[DEMO] Advantage+ Shopping — Prospecting",
        "platform": "Meta Ads",
        "campaign_type": "Paid Social",
        "status": "active",
        "objective": "purchases",
        "budget": Decimal("2600.00"),
        "daily_spend": 2480.0,
        "cpm": 19.6,
        "ctr": 0.0165,
        "cvr": 0.028,
        "aov": 142.0,
    },
    {
        "id": "demo-cmp-05",
        "name": "[DEMO] Dynamic Product Retargeting 14d",
        "platform": "Meta Ads",
        "campaign_type": "Retargeting",
        "status": "active",
        "objective": "purchases",
        "budget": Decimal("950.00"),
        "daily_spend": 890.0,
        "cpm": 24.5,
        "ctr": 0.021,
        "cvr": 0.042,
        "aov": 152.0,
    },
    {
        "id": "demo-cmp-06",
        "name": "[DEMO] Q4 Creator UGC — Broad 25-44",
        "platform": "TikTok Ads",
        "campaign_type": "Video",
        "status": "learning",
        "objective": "complete_payment",
        "budget": Decimal("1200.00"),
        "daily_spend": 1090.0,
        "cpm": 11.4,
        "ctr": 0.0125,
        "cvr": 0.013,
        "aov": 118.0,
        "anomaly": "conversion_drop",
    },
    {
        "id": "demo-cmp-07",
        "name": "[DEMO] Bing Brand & Shopping Parity",
        "platform": "Microsoft Ads",
        "campaign_type": "Search",
        "status": "active",
        "objective": "conversions",
        "budget": Decimal("620.00"),
        "daily_spend": 560.0,
        "cpm": 42.2,
        "ctr": 0.044,
        "cvr": 0.038,
        "aov": 168.0,
    },
    {
        "id": "demo-cmp-08",
        "name": "[DEMO] Cart Abandonment — Video Cutdown",
        "platform": "Meta Ads",
        "campaign_type": "Retargeting",
        "status": "paused",
        "objective": "purchases",
        "budget": Decimal("480.00"),
        "daily_spend": 210.0,
        "cpm": 24.4,
        "ctr": 0.015,
        "cvr": 0.021,
        "aov": 129.0,
    },
    {
        "id": "demo-cmp-09",
        "name": "[DEMO] Wholesale & Trade Lead Gen",
        "platform": "LinkedIn Ads",
        "campaign_type": "Paid Social",
        "status": "active",
        "objective": "lead_generation",
        "budget": Decimal("740.00"),
        "daily_spend": 685.0,
        "cpm": 48.0,
        "ctr": 0.0092,
        "cvr": 0.039,
        "aov": 310.0,
    },
    {
        "id": "demo-cmp-10",
        "name": "[DEMO] YouTube In-Stream — Holiday Lookbook",
        "platform": "Google Ads",
        "campaign_type": "Video",
        "status": "active",
        "objective": "awareness",
        "budget": Decimal("1400.00"),
        "daily_spend": 1310.0,
        "cpm": 11.8,
        "ctr": 0.011,
        "cvr": 0.017,
        "aov": 144.0,
        "anomaly": "spend_burst",
    },
    {
        "id": "demo-cmp-11",
        "name": "[DEMO] Static Carousel — Best Sellers",
        "platform": "Meta Ads",
        "campaign_type": "Paid Social",
        "status": "active",
        "objective": "purchases",
        "budget": Decimal("1100.00"),
        "daily_spend": 1020.0,
        "cpm": 18.9,
        "ctr": 0.016,
        "cvr": 0.024,
        "aov": 136.0,
    },
    {
        "id": "demo-cmp-12",
        "name": "[DEMO] Early Access Promo — VIP List",
        "platform": "Google Ads",
        "campaign_type": "Display",
        "status": "ended",
        "objective": "purchases",
        "budget": Decimal("800.00"),
        "daily_spend": 390.0,
        "cpm": 16.6,
        "ctr": 0.022,
        "cvr": 0.031,
        "aov": 165.0,
    },
]


def seed_demo_data(db: Session, *, days: int = 95, anchor: date | None = None) -> dict[str, int]:
    """Idempotently seed DEMO campaigns and daily metrics."""
    end_date = anchor or date(2026, 12, 19)
    start_date = end_date - timedelta(days=days - 1)

    campaigns_created = 0
    metrics_created = 0

    for spec in DEMO_CAMPAIGNS:
        existing = db.get(Campaign, spec["id"])
        if existing is None:
            existing = Campaign(
                id=spec["id"],
                name=spec["name"],
                platform=spec["platform"],
                campaign_type=spec["campaign_type"],
                status=spec["status"],
                objective=spec["objective"],
                budget=spec["budget"],
                currency="USD",
                start_date=start_date,
                end_date=end_date if spec["status"] == "ended" else None,
                data_source="DEMO",
                is_archived=False,
            )
            db.add(existing)
            db.flush()
            campaigns_created += 1

        existing_dates = set(
            db.execute(
                select(DailyCampaignMetric.metric_date).where(
                    DailyCampaignMetric.campaign_id == spec["id"],
                    DailyCampaignMetric.data_source == "DEMO",
                )
            )
            .scalars()
            .all()
        )

        rng = random.Random(hash(spec["id"]) & 0xFFFFFFFF)
        anomaly = spec.get("anomaly")

        for i in range(days):
            d = start_date + timedelta(days=i)
            if d in existing_dates:
                continue

            weekday_factor = 0.88 if d.weekday() >= 5 else 1.05
            spend = spec["daily_spend"] * weekday_factor * rng.uniform(0.86, 1.15)
            cvr_mod = 1.0

            # Intentional anomaly scenarios in the final 10 days
            if anomaly == "spend_burst" and i >= days - 5:
                spend *= 1.85
            if anomaly == "cpa_spike" and i >= days - 7:
                spend *= 1.35
                cvr_mod = 0.58
            if anomaly == "conversion_drop" and i >= days - 6:
                cvr_mod = 0.35

            cost = round(spend, 2)
            impressions = max(100, int((cost / spec["cpm"]) * 1000))
            clicks = max(1, min(impressions, int(impressions * spec["ctr"] * rng.uniform(0.9, 1.12))))
            conversions = max(0, int(clicks * spec["cvr"] * cvr_mod * rng.uniform(0.85, 1.18)))
            conv_value = round(conversions * spec["aov"] * rng.uniform(0.94, 1.08), 2)

            db.add(
                DailyCampaignMetric(
                    campaign_id=spec["id"],
                    metric_date=d,
                    impressions=impressions,
                    clicks=clicks,
                    cost=Decimal(str(cost)),
                    conversions=Decimal(str(conversions)),
                    conversion_value=Decimal(str(conv_value)),
                    currency="USD",
                    data_source="DEMO",
                )
            )
            metrics_created += 1

    db.commit()
    return {
        "campaigns_created": campaigns_created,
        "metrics_created": metrics_created,
    }


if __name__ == "__main__":
    with SessionLocal() as session:
        result = seed_demo_data(session)
        print(f"Seed complete: {result}")
