from datetime import date
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.campaign import Campaign, DailyCampaignMetric


class MetricsRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_latest_metric_date(self) -> date | None:
        return self.db.execute(select(func.max(DailyCampaignMetric.metric_date))).scalar_one_or_none()

    def fetch_rows(
        self,
        *,
        start_date: date,
        end_date: date,
        platform: str | None = None,
        status: str | None = None,
        campaign_id: str | None = None,
        include_archived: bool = False,
    ) -> list[dict]:
        stmt = (
            select(
                DailyCampaignMetric.campaign_id,
                DailyCampaignMetric.metric_date,
                DailyCampaignMetric.impressions,
                DailyCampaignMetric.clicks,
                DailyCampaignMetric.cost,
                DailyCampaignMetric.conversions,
                DailyCampaignMetric.conversion_value,
                DailyCampaignMetric.currency,
                DailyCampaignMetric.data_source,
                Campaign.name.label("campaign_name"),
                Campaign.platform,
                Campaign.campaign_type,
                Campaign.status,
                Campaign.objective,
                Campaign.budget,
            )
            .join(Campaign, Campaign.id == DailyCampaignMetric.campaign_id)
            .where(
                DailyCampaignMetric.metric_date >= start_date,
                DailyCampaignMetric.metric_date <= end_date,
            )
        )
        if not include_archived:
            stmt = stmt.where(Campaign.is_archived.is_(False))
        if platform:
            stmt = stmt.where(Campaign.platform == platform)
        if status:
            stmt = stmt.where(Campaign.status == status)
        if campaign_id:
            stmt = stmt.where(DailyCampaignMetric.campaign_id == campaign_id)

        rows = self.db.execute(stmt.order_by(DailyCampaignMetric.metric_date.asc())).mappings().all()
        return [dict(r) for r in rows]
