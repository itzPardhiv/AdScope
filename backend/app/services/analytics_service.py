from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP

from app.analytics.metrics import ComputedMetrics, aggregate_metrics, calc_pct_delta
from app.repositories.campaign_repo import CampaignRepository
from app.repositories.metrics_repo import MetricsRepository
from app.schemas.analytics import (
    AnalyticsCampaignsResponse,
    AnalyticsOverviewResponse,
    CampaignAnalyticsRow,
    DashboardSummaryResponse,
    MetricBlock,
    PlatformBreakdownRow,
    TrendPoint,
    TrendsResponse,
)


def _to_metric_block(m: ComputedMetrics) -> MetricBlock:
    return MetricBlock(
        impressions=m.impressions,
        clicks=m.clicks,
        cost=m.cost,
        conversions=m.conversions,
        conversion_value=m.conversion_value,
        currency=m.currency,
        ctr=m.ctr,
        cpc=m.cpc,
        cpm=m.cpm,
        conversion_rate=m.conversion_rate,
        cpa=m.cpa,
        roas=m.roas,
    )


class AnalyticsService:
    def __init__(
        self,
        metrics_repo: MetricsRepository,
        campaign_repo: CampaignRepository,
    ) -> None:
        self.metrics_repo = metrics_repo
        self.campaign_repo = campaign_repo

    def resolve_window(
        self,
        start_date: date | None,
        end_date: date | None,
        days: int = 30,
    ) -> tuple[date, date]:
        if start_date and end_date:
            return start_date, end_date
        latest = self.metrics_repo.get_latest_metric_date() or date.today()
        resolved_end = end_date or latest
        resolved_start = start_date or (resolved_end - timedelta(days=max(1, days) - 1))
        return resolved_start, resolved_end

    def get_dashboard_summary(
        self,
        *,
        start_date: date | None = None,
        end_date: date | None = None,
        days: int = 30,
        platform: str | None = None,
    ) -> DashboardSummaryResponse:
        s_date, e_date = self.resolve_window(start_date, end_date, days)
        window_len = (e_date - s_date).days + 1
        prev_end = s_date - timedelta(days=1)
        prev_start = prev_end - timedelta(days=window_len - 1)

        curr_rows = self.metrics_repo.fetch_rows(
            start_date=s_date,
            end_date=e_date,
            platform=platform,
        )
        prev_rows = self.metrics_repo.fetch_rows(
            start_date=prev_start,
            end_date=prev_end,
            platform=platform,
        )

        curr = aggregate_metrics(curr_rows)
        prev = aggregate_metrics(prev_rows)

        sources = {r.get("data_source", "MANUAL") for r in curr_rows}
        source_label = "DEMO" if sources and sources == {"DEMO"} else (
            "MIXED" if len(sources) > 1 else next(iter(sources), "EMPTY")
        )

        _, campaign_count = self.campaign_repo.list(
            platform=platform,
            include_archived=False,
            page=1,
            page_size=1,
        )

        deltas = {
            "cost": calc_pct_delta(curr.cost, prev.cost),
            "impressions": calc_pct_delta(curr.impressions, prev.impressions),
            "clicks": calc_pct_delta(curr.clicks, prev.clicks),
            "ctr": calc_pct_delta(curr.ctr, prev.ctr),
            "conversions": calc_pct_delta(curr.conversions, prev.conversions),
            "conversion_value": calc_pct_delta(curr.conversion_value, prev.conversion_value),
            "cpa": calc_pct_delta(curr.cpa, prev.cpa),
            "roas": calc_pct_delta(curr.roas, prev.roas),
        }

        return DashboardSummaryResponse(
            start_date=s_date,
            end_date=e_date,
            previous_start_date=prev_start,
            previous_end_date=prev_end,
            data_source_label=source_label,
            campaign_count=campaign_count,
            current=_to_metric_block(curr),
            previous=_to_metric_block(prev),
            deltas=deltas,
        )

    def get_trends(
        self,
        *,
        start_date: date | None = None,
        end_date: date | None = None,
        days: int = 30,
        platform: str | None = None,
        campaign_id: str | None = None,
    ) -> TrendsResponse:
        s_date, e_date = self.resolve_window(start_date, end_date, days)
        rows = self.metrics_repo.fetch_rows(
            start_date=s_date,
            end_date=e_date,
            platform=platform,
            campaign_id=campaign_id,
        )

        by_day: dict[date, list[dict]] = defaultdict(list)
        for r in rows:
            by_day[r["metric_date"]].append(r)

        points: list[TrendPoint] = []
        currency = "USD"
        for d in sorted(by_day.keys()):
            agg = aggregate_metrics(by_day[d])
            currency = agg.currency
            points.append(
                TrendPoint(
                    date=d,
                    impressions=agg.impressions,
                    clicks=agg.clicks,
                    cost=agg.cost,
                    conversions=agg.conversions,
                    conversion_value=agg.conversion_value,
                    ctr=agg.ctr,
                    cpc=agg.cpc,
                    cpm=agg.cpm,
                    cpa=agg.cpa,
                    roas=agg.roas,
                )
            )
        return TrendsResponse(start_date=s_date, end_date=e_date, currency=currency, points=points)

    def get_overview(
        self,
        *,
        start_date: date | None = None,
        end_date: date | None = None,
        days: int = 30,
    ) -> AnalyticsOverviewResponse:
        s_date, e_date = self.resolve_window(start_date, end_date, days)
        rows = self.metrics_repo.fetch_rows(start_date=s_date, end_date=e_date)
        totals = aggregate_metrics(rows)

        by_platform: dict[str, list[dict]] = defaultdict(list)
        for r in rows:
            by_platform[r["platform"]].append(r)

        breakdown: list[PlatformBreakdownRow] = []
        for plat, plat_rows in by_platform.items():
            agg = aggregate_metrics(plat_rows)
            share = (
                ((agg.cost / totals.cost) * Decimal("100")).quantize(
                    Decimal("0.01"), rounding=ROUND_HALF_UP
                )
                if totals.cost > 0
                else Decimal("0.00")
            )
            breakdown.append(
                PlatformBreakdownRow(
                    platform=plat,
                    spend_share_pct=share,
                    metrics=_to_metric_block(agg),
                )
            )
        breakdown.sort(key=lambda x: x.metrics.cost, reverse=True)

        return AnalyticsOverviewResponse(
            start_date=s_date,
            end_date=e_date,
            currency=totals.currency,
            totals=_to_metric_block(totals),
            by_platform=breakdown,
        )

    def get_campaign_analytics(
        self,
        *,
        start_date: date | None = None,
        end_date: date | None = None,
        days: int = 30,
        platform: str | None = None,
        status: str | None = None,
        search: str | None = None,
        sort_by: str = "cost",
        sort_dir: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> AnalyticsCampaignsResponse:
        s_date, e_date = self.resolve_window(start_date, end_date, days)
        campaigns, _ = self.campaign_repo.list(
            search=search,
            platform=platform,
            status=status,
            include_archived=False,
            page=1,
            page_size=500,
        )
        rows = self.metrics_repo.fetch_rows(
            start_date=s_date,
            end_date=e_date,
            platform=platform,
            status=status,
        )
        by_campaign: dict[str, list[dict]] = defaultdict(list)
        for r in rows:
            by_campaign[r["campaign_id"]].append(r)

        items: list[CampaignAnalyticsRow] = []
        for c in campaigns:
            agg = aggregate_metrics(by_campaign.get(c.id, []))
            items.append(
                CampaignAnalyticsRow(
                    campaign_id=c.id,
                    name=c.name,
                    platform=c.platform,
                    campaign_type=c.campaign_type,
                    status=c.status,
                    objective=c.objective,
                    budget=c.budget,
                    data_source=c.data_source,
                    metrics=_to_metric_block(agg),
                )
            )

        reverse = sort_dir.lower() != "asc"
        if sort_by in {"name", "platform", "status"}:
            items.sort(key=lambda x: getattr(x, sort_by).lower(), reverse=reverse)
        else:
            items.sort(key=lambda x: getattr(x.metrics, sort_by, x.metrics.cost), reverse=reverse)

        total = len(items)
        start_idx = (page - 1) * page_size
        return AnalyticsCampaignsResponse(
            start_date=s_date,
            end_date=e_date,
            total=total,
            page=page,
            page_size=page_size,
            items=items[start_idx : start_idx + page_size],
        )
