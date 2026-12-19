from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.analytics.metrics import CurrencyMismatchError
from app.database.session import get_db
from app.repositories.campaign_repo import CampaignRepository
from app.repositories.metrics_repo import MetricsRepository
from app.schemas.analytics import DashboardSummaryResponse, TrendsResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def get_analytics_service(db: Session = Depends(get_db)) -> AnalyticsService:
    return AnalyticsService(MetricsRepository(db), CampaignRepository(db))


@router.get("/summary", response_model=DashboardSummaryResponse)
def dashboard_summary(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    platform: str | None = Query(default=None),
    service: AnalyticsService = Depends(get_analytics_service),
) -> DashboardSummaryResponse:
    try:
        return service.get_dashboard_summary(
            start_date=start_date,
            end_date=end_date,
            days=days,
            platform=platform,
        )
    except CurrencyMismatchError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/trends", response_model=TrendsResponse)
def dashboard_trends(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    platform: str | None = Query(default=None),
    campaign_id: str | None = Query(default=None),
    service: AnalyticsService = Depends(get_analytics_service),
) -> TrendsResponse:
    try:
        return service.get_trends(
            start_date=start_date,
            end_date=end_date,
            days=days,
            platform=platform,
            campaign_id=campaign_id,
        )
    except CurrencyMismatchError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
