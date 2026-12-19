from datetime import date
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.analytics.metrics import CurrencyMismatchError, aggregate_metrics, calc_pct_delta
from app.database.session import get_db
from app.repositories.campaign_repo import CampaignRepository
from app.repositories.metrics_repo import MetricsRepository
from app.services.analytics_service import AnalyticsService, _to_metric_block

router = APIRouter(prefix="/compare", tags=["Compare"])


def get_analytics_service(db: Session = Depends(get_db)) -> AnalyticsService:
    return AnalyticsService(MetricsRepository(db), CampaignRepository(db))


@router.get("")
def compare_campaigns(
    ids: str = Query(..., description="Comma-separated campaign IDs (min 2, max 5)"),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    service: AnalyticsService = Depends(get_analytics_service),
) -> dict:
    id_list = [i.strip() for i in ids.split(",") if i.strip()][:5]
    if len(id_list) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least 2 campaign IDs to compare.",
        )

    s_date, e_date = service.resolve_window(start_date, end_date, days)
    entities: list[dict] = []

    try:
        for cid in id_list:
            camp = service.campaign_repo.get_by_id(cid)
            if not camp:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Campaign '{cid}' not found.",
                )
            rows = service.metrics_repo.fetch_rows(
                start_date=s_date,
                end_date=e_date,
                campaign_id=cid,
                include_archived=True,
            )
            agg = aggregate_metrics(rows)
            entities.append(
                {
                    "campaign_id": camp.id,
                    "name": camp.name,
                    "platform": camp.platform,
                    "campaign_type": camp.campaign_type,
                    "status": camp.status,
                    "objective": camp.objective,
                    "data_source": camp.data_source,
                    "metrics": _to_metric_block(agg).model_dump(mode="json"),
                }
            )
    except CurrencyMismatchError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    metric_specs = [
        ("cost", True),
        ("impressions", False),
        ("clicks", False),
        ("ctr", False),
        ("cpc", True),
        ("cpm", True),
        ("conversions", False),
        ("conversion_rate", False),
        ("cpa", True),
        ("conversion_value", False),
        ("roas", False),
    ]

    deltas: list[dict] = []
    for key, lower_is_better in metric_specs:
        v0 = Decimal(str(entities[0]["metrics"][key]))
        v1 = Decimal(str(entities[1]["metrics"][key]))
        pct = calc_pct_delta(v0, v1)
        deltas.append(
            {
                "metric": key,
                "lower_is_better": lower_is_better,
                "values": [e["metrics"][key] for e in entities],
                "delta_pct_a_vs_b": str(pct) if pct is not None else None,
            }
        )

    best_by_objective = {
        "efficiency_roas": max(entities, key=lambda e: Decimal(str(e["metrics"]["roas"])))["campaign_id"],
        "acquisition_cost_cpa": min(
            [e for e in entities if Decimal(str(e["metrics"]["cpa"])) > 0] or entities,
            key=lambda e: Decimal(str(e["metrics"]["cpa"])),
        )["campaign_id"],
        "volume_conversions": max(entities, key=lambda e: Decimal(str(e["metrics"]["conversions"])))["campaign_id"],
        "engagement_ctr": max(entities, key=lambda e: Decimal(str(e["metrics"]["ctr"])))["campaign_id"],
    }

    return {
        "start_date": str(s_date),
        "end_date": str(e_date),
        "entities": entities,
        "deltas": deltas,
        "best_by_objective": best_by_objective,
        "methodology_note": (
            "No universal winning campaign is declared. Optimal performance depends on the campaign objective "
            "(efficiency/ROAS, acquisition cost/CPA, conversion volume, or engagement/CTR)."
        ),
    }
