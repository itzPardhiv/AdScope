from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.analytics.metrics import CurrencyMismatchError
from app.database.session import get_db
from app.repositories.campaign_repo import CampaignRepository
from app.repositories.metrics_repo import MetricsRepository
from app.schemas.analytics import (
    AnalyticsCampaignsResponse,
    AnalyticsOverviewResponse,
    TrendsResponse,
)
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def get_analytics_service(db: Session = Depends(get_db)) -> AnalyticsService:
    return AnalyticsService(MetricsRepository(db), CampaignRepository(db))


@router.get("/overview", response_model=AnalyticsOverviewResponse)
def analytics_overview(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    service: AnalyticsService = Depends(get_analytics_service),
) -> AnalyticsOverviewResponse:
    try:
        return service.get_overview(start_date=start_date, end_date=end_date, days=days)
    except CurrencyMismatchError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/campaigns", response_model=AnalyticsCampaignsResponse)
def analytics_campaigns(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    days: int = Query(default=30, ge=1, le=365),
    platform: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    sort_by: str = Query(default="cost"),
    sort_dir: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: AnalyticsService = Depends(get_analytics_service),
) -> AnalyticsCampaignsResponse:
    try:
        return service.get_campaign_analytics(
            start_date=start_date,
            end_date=end_date,
            days=days,
            platform=platform,
            status=status_filter,
            search=search,
            sort_by=sort_by,
            sort_dir=sort_dir,
            page=page,
            page_size=page_size,
        )
    except CurrencyMismatchError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/trends", response_model=TrendsResponse)
def analytics_trends(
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
