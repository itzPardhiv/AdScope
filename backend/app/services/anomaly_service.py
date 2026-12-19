"""Rule-based statistical anomaly detection & intelligence engine.

Detects 8 advertising performance anomalies using a rolling baseline window
compared against a recent observation window:
1. spend_spike             — unusual spend increase
2. ctr_drop                — significant CTR decrease
3. cpc_spike               — unexpected CPC increase
4. conversion_drop         — significant conversion drop
5. cpa_spike               — unusual CPA increase
6. spend_no_conversions    — campaign spending without conversions
7. impression_fluctuation  — abnormal impression increase or drop
8. conversion_value_swing  — sudden conversion value change

Safeguards:
- Never invents insights when historical data is insufficient.
- Never treats missing days as zero values.
- Clearly marks statistical correlation without claiming causation.
- Uses transparent, configurable thresholds.
"""

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import uuid
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.analytics.metrics import aggregate_metrics, calc_pct_delta
from app.models.campaign import Campaign, DailyCampaignMetric
from app.models.operations import Insight


@dataclass(frozen=True)
class AnomalyThresholds:
    baseline_days: int = 21
    recent_days: int = 7
    min_baseline_points: int = 7
    min_recent_points: int = 3
    spend_spike_pct: Decimal = Decimal("30.00")
    ctr_drop_pct: Decimal = Decimal("-20.00")
    cpc_spike_pct: Decimal = Decimal("25.00")
    conversion_drop_pct: Decimal = Decimal("-25.00")
    cpa_spike_pct: Decimal = Decimal("25.00")
    min_spend_without_conv: Decimal = Decimal("250.00")
    impression_swing_pct: Decimal = Decimal("35.00")
    conversion_value_swing_pct: Decimal = Decimal("30.00")


@dataclass(frozen=True)
class DetectedAnomaly:
    campaign_id: str
    campaign_name: str
    metric: str
    category: str
    severity: str
    title: str
    summary: str
    evidence: str
    recommendation: str
    current_value: Decimal
    baseline_value: Decimal
    pct_change: Decimal | None
    data_source: str


def _row_to_dict(r: DailyCampaignMetric) -> dict:
    return {
        "impressions": r.impressions,
        "clicks": r.clicks,
        "cost": r.cost,
        "conversions": r.conversions,
        "conversion_value": r.conversion_value,
        "currency": r.currency,
    }


def _avg_daily(total: Decimal | int, days_observed: int) -> Decimal:
    if days_observed <= 0:
        return Decimal("0.00")
    return (Decimal(str(total)) / Decimal(str(days_observed))).quantize(Decimal("0.01"))


def detect_anomalies_for_campaign(
    *,
    campaign: Campaign,
    metrics: list[DailyCampaignMetric],
    anchor_date: date,
    thresholds: AnomalyThresholds | None = None,
) -> list[DetectedAnomaly]:
    """Run all 8 deterministic rules against one campaign's daily history."""
    t = thresholds or AnomalyThresholds()
    if not metrics:
        return []

    recent_start = anchor_date - timedelta(days=t.recent_days - 1)
    baseline_end = recent_start - timedelta(days=1)
    baseline_start = baseline_end - timedelta(days=t.baseline_days - 1)

    recent_rows = [m for m in metrics if recent_start <= m.metric_date <= anchor_date]
    baseline_rows = [m for m in metrics if baseline_start <= m.metric_date <= baseline_end]

    # Do NOT generate insights when history is insufficient
    if len(recent_rows) < t.min_recent_points or len(baseline_rows) < t.min_baseline_points:
        return []

    recent_agg = aggregate_metrics([_row_to_dict(r) for r in recent_rows])
    base_agg = aggregate_metrics([_row_to_dict(r) for r in baseline_rows])
    source = recent_rows[0].data_source
    out: list[DetectedAnomaly] = []

    def add(
        metric: str,
        category: str,
        severity: str,
        title: str,
        summary: str,
        recommendation: str,
        curr_val: Decimal,
        base_val: Decimal,
        pct: Decimal | None,
    ) -> None:
        evidence = (
            f"Recent {len(recent_rows)}-day observation ({recent_start}..{anchor_date}): {curr_val} "
            f"vs {len(baseline_rows)}-day baseline ({baseline_start}..{baseline_end}): {base_val}"
            + (f" ({pct:+}%)" if pct is not None else "")
            + ". Correlation observed; inspect delivery logs to confirm cause."
        )
        out.append(
            DetectedAnomaly(
                campaign_id=campaign.id,
                campaign_name=campaign.name,
                metric=metric,
                category=category,
                severity=severity,
                title=title,
                summary=summary,
                evidence=evidence,
                recommendation=recommendation,
                current_value=curr_val,
                baseline_value=base_val,
                pct_change=pct,
                data_source=source,
            )
        )

    # 1. Spend spike (average daily cost)
    curr_daily_cost = _avg_daily(recent_agg.cost, len(recent_rows))
    base_daily_cost = _avg_daily(base_agg.cost, len(baseline_rows))
    spend_pct = calc_pct_delta(curr_daily_cost, base_daily_cost)
    if base_daily_cost > 0 and spend_pct is not None and spend_pct >= t.spend_spike_pct:
        add(
            metric="cost",
            category="pacing",
            severity="critical" if spend_pct >= Decimal("60.00") else "warning",
            title=f"Daily spend rose {spend_pct}% on {campaign.name}",
            summary=f"Average daily spend jumped from {base_daily_cost} to {curr_daily_cost} ({campaign.currency}).",
            recommendation="Check daily budget caps, bid strategy changes, and platform auction competition.",
            curr_val=curr_daily_cost,
            base_val=base_daily_cost,
            pct=spend_pct,
        )

    # 2. CTR drop
    ctr_pct = calc_pct_delta(recent_agg.ctr, base_agg.ctr)
    if base_agg.ctr > 0 and ctr_pct is not None and ctr_pct <= t.ctr_drop_pct:
        add(
            metric="ctr",
            category="creative",
            severity="warning",
            title=f"CTR declined {ctr_pct}% on {campaign.name}",
            summary=f"Click-through rate moved from {base_agg.ctr}% to {recent_agg.ctr}%.",
            recommendation="Inspect ad frequency, creative fatigue, and placement mix shifts.",
            curr_val=recent_agg.ctr,
            base_val=base_agg.ctr,
            pct=ctr_pct,
        )

    # 3. CPC spike
    cpc_pct = calc_pct_delta(recent_agg.cpc, base_agg.cpc)
    if base_agg.cpc > 0 and cpc_pct is not None and cpc_pct >= t.cpc_spike_pct:
        add(
            metric="cpc",
            category="efficiency",
            severity="warning",
            title=f"CPC increased {cpc_pct}% on {campaign.name}",
            summary=f"Average cost per click rose from {base_agg.cpc} to {recent_agg.cpc}.",
            recommendation="Review high-CPC search terms or audience segments competing in auction.",
            curr_val=recent_agg.cpc,
            base_val=base_agg.cpc,
            pct=cpc_pct,
        )

    # 4. Conversion drop (average daily conversions)
    curr_daily_conv = _avg_daily(recent_agg.conversions, len(recent_rows))
    base_daily_conv = _avg_daily(base_agg.conversions, len(baseline_rows))
    conv_pct = calc_pct_delta(curr_daily_conv, base_daily_conv)
    if base_daily_conv > 0 and conv_pct is not None and conv_pct <= t.conversion_drop_pct:
        add(
            metric="conversions",
            category="efficiency",
            severity="critical" if conv_pct <= Decimal("-45.00") else "warning",
            title=f"Conversions dropped {conv_pct}% on {campaign.name}",
            summary=f"Daily conversions fell from {base_daily_conv} to {curr_daily_conv}.",
            recommendation="Verify conversion tracking tags, landing page uptime, and checkout errors.",
            curr_val=curr_daily_conv,
            base_val=base_daily_conv,
            pct=conv_pct,
        )

    # 5. CPA spike
    cpa_pct = calc_pct_delta(recent_agg.cpa, base_agg.cpa)
    if base_agg.cpa > 0 and recent_agg.conversions > 0 and cpa_pct is not None and cpa_pct >= t.cpa_spike_pct:
        add(
            metric="cpa",
            category="efficiency",
            severity="critical" if cpa_pct >= Decimal("50.00") else "warning",
            title=f"CPA rose {cpa_pct}% on {campaign.name}",
            summary=f"Cost per acquisition increased from {base_agg.cpa} to {recent_agg.cpa}.",
            recommendation="Compare CPA by ad set/device and throttle spend on degrading segments.",
            curr_val=recent_agg.cpa,
            base_val=base_agg.cpa,
            pct=cpa_pct,
        )

    # 6. Spending without conversions
    if recent_agg.cost >= t.min_spend_without_conv and recent_agg.conversions == 0:
        add(
            metric="conversions",
            category="efficiency",
            severity="critical",
            title=f"Zero conversions after {recent_agg.cost} spend on {campaign.name}",
            summary=f"Campaign spent {recent_agg.cost} {campaign.currency} across {len(recent_rows)} days with 0 recorded conversions.",
            recommendation="Confirm pixel/tag firing immediately and pause non-converting ad groups if verified.",
            curr_val=Decimal("0.00"),
            base_val=base_daily_conv,
            pct=Decimal("-100.00") if base_daily_conv > 0 else None,
        )

    # 7. Impression fluctuation (abs swing)
    curr_daily_imp = _avg_daily(recent_agg.impressions, len(recent_rows))
    base_daily_imp = _avg_daily(base_agg.impressions, len(baseline_rows))
    imp_pct = calc_pct_delta(curr_daily_imp, base_daily_imp)
    if base_daily_imp > 0 and imp_pct is not None and abs(imp_pct) >= t.impression_swing_pct:
        direction = "surged" if imp_pct > 0 else "dropped"
        add(
            metric="impressions",
            category="pacing",
            severity="info",
            title=f"Impressions {direction} {imp_pct}% on {campaign.name}",
            summary=f"Average daily impressions shifted from {base_daily_imp} to {curr_daily_imp}.",
            recommendation="Check targeting breadth, bid caps, and disapproved creative notifications.",
            curr_val=curr_daily_imp,
            base_val=base_daily_imp,
            pct=imp_pct,
        )

    # 8. Conversion value swing (abs swing)
    curr_daily_val = _avg_daily(recent_agg.conversion_value, len(recent_rows))
    base_daily_val = _avg_daily(base_agg.conversion_value, len(baseline_rows))
    val_pct = calc_pct_delta(curr_daily_val, base_daily_val)
    if base_daily_val > 0 and val_pct is not None and abs(val_pct) >= t.conversion_value_swing_pct:
        direction = "rose" if val_pct > 0 else "fell"
        add(
            metric="conversion_value",
            category="opportunity" if val_pct > 0 else "efficiency",
            severity="positive" if val_pct > 0 else "warning",
            title=f"Conversion value {direction} {val_pct}% on {campaign.name}",
            summary=f"Average daily conversion value shifted from {base_daily_val} to {curr_daily_val}.",
            recommendation="Validate average order value and revenue-passing tags before adjusting tROAS.",
            curr_val=curr_daily_val,
            base_val=base_daily_val,
            pct=val_pct,
        )

    return out


class AnomalyService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def run_detection(self, thresholds: AnomalyThresholds | None = None) -> list[Insight]:
        campaigns = (
            self.db.execute(select(Campaign).where(Campaign.is_archived.is_(False)))
            .scalars()
            .all()
        )
        now = datetime.now(timezone.utc)
        created: list[Insight] = []

        # Clear previously auto-generated open insights so re-running is clean & deterministic
        existing_open = (
            self.db.execute(select(Insight).where(Insight.status == "open"))
            .scalars()
            .all()
        )
        for old in existing_open:
            self.db.delete(old)
        self.db.flush()

        for camp in campaigns:
            rows = (
                self.db.execute(
                    select(DailyCampaignMetric)
                    .where(DailyCampaignMetric.campaign_id == camp.id)
                    .order_by(DailyCampaignMetric.metric_date.asc())
                )
                .scalars()
                .all()
            )
            if not rows:
                continue
            anchor = max(r.metric_date for r in rows)
            anomalies = detect_anomalies_for_campaign(
                campaign=camp,
                metrics=list(rows),
                anchor_date=anchor,
                thresholds=thresholds,
            )
            for a in anomalies:
                ins = Insight(
                    id=str(uuid.uuid4()),
                    campaign_id=a.campaign_id,
                    severity=a.severity,
                    category=a.category,
                    title=a.title,
                    summary=a.summary,
                    evidence=a.evidence,
                    recommendation=a.recommendation,
                    status="open",
                    detected_at=now,
                    data_source=a.data_source,
                )
                self.db.add(ins)
                created.append(ins)

        self.db.commit()
        return created
