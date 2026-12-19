from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.repositories.campaign_repo import CampaignRepository
from app.schemas.campaign import CampaignCreate, CampaignListResponse, CampaignRead, CampaignUpdate
from app.services.campaign_service import CampaignNotFoundError, CampaignService

router = APIRouter(prefix="/campaigns", tags=["Campaigns"])


def get_campaign_service(db: Session = Depends(get_db)) -> CampaignService:
    return CampaignService(CampaignRepository(db))


@router.get("", response_model=CampaignListResponse)
def list_campaigns(
    search: str | None = Query(default=None),
    platform: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    campaign_type: str | None = Query(default=None),
    include_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: CampaignService = Depends(get_campaign_service),
) -> CampaignListResponse:
    return service.list_campaigns(
        search=search,
        platform=platform,
        status=status_filter,
        campaign_type=campaign_type,
        include_archived=include_archived,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=CampaignRead, status_code=status.HTTP_201_CREATED)
def create_campaign(
    payload: CampaignCreate,
    service: CampaignService = Depends(get_campaign_service),
) -> CampaignRead:
    campaign = service.create_campaign(payload)
    return CampaignRead.model_validate(campaign)


@router.get("/{campaign_id}", response_model=CampaignRead)
def get_campaign(
    campaign_id: str,
    service: CampaignService = Depends(get_campaign_service),
) -> CampaignRead:
    try:
        campaign = service.get_campaign(campaign_id)
    except CampaignNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return CampaignRead.model_validate(campaign)


@router.patch("/{campaign_id}", response_model=CampaignRead)
def update_campaign(
    campaign_id: str,
    payload: CampaignUpdate,
    service: CampaignService = Depends(get_campaign_service),
) -> CampaignRead:
    try:
        campaign = service.update_campaign(campaign_id, payload)
    except CampaignNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return CampaignRead.model_validate(campaign)


@router.delete("/{campaign_id}", response_model=CampaignRead)
def archive_campaign(
    campaign_id: str,
    service: CampaignService = Depends(get_campaign_service),
) -> CampaignRead:
    """Soft-archive a campaign so historical daily metrics remain intact."""
    try:
        campaign = service.archive_campaign(campaign_id)
    except CampaignNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return CampaignRead.model_validate(campaign)
