from datetime import date
from decimal import Decimal
from pydantic import BaseModel


class MetricBlock(BaseModel):
    impressions: int
    clicks: int
    cost: Decimal
    conversions: Decimal
    conversion_value: Decimal
    currency: str
    ctr: Decimal
    cpc: Decimal
    cpm: Decimal
    conversion_rate: Decimal
    cpa: Decimal
    roas: Decimal


class DashboardSummaryResponse(BaseModel):
    start_date: date
    end_date: date
    previous_start_date: date
    previous_end_date: date
    data_source_label: str
    campaign_count: int
    current: MetricBlock
    previous: MetricBlock
    deltas: dict[str, Decimal | None]


class TrendPoint(BaseModel):
    date: date
    impressions: int
    clicks: int
    cost: Decimal
    conversions: Decimal
    conversion_value: Decimal
    ctr: Decimal
    cpc: Decimal
    cpm: Decimal
    cpa: Decimal
    roas: Decimal


class TrendsResponse(BaseModel):
    start_date: date
    end_date: date
    currency: str
    points: list[TrendPoint]


class CampaignAnalyticsRow(BaseModel):
    campaign_id: str
    name: str
    platform: str
    campaign_type: str
    status: str
    objective: str
    budget: Decimal
    data_source: str
    metrics: MetricBlock


class AnalyticsCampaignsResponse(BaseModel):
    start_date: date
    end_date: date
    total: int
    page: int
    page_size: int
    items: list[CampaignAnalyticsRow]


class PlatformBreakdownRow(BaseModel):
    platform: str
    spend_share_pct: Decimal
    metrics: MetricBlock


class AnalyticsOverviewResponse(BaseModel):
    start_date: date
    end_date: date
    currency: str
    totals: MetricBlock
    by_platform: list[PlatformBreakdownRow]
