import math
from app.models.campaign import Campaign
from app.repositories.campaign_repo import CampaignRepository
from app.schemas.campaign import CampaignCreate, CampaignListResponse, CampaignRead, CampaignUpdate


class CampaignNotFoundError(Exception):
    pass


class CampaignService:
    def __init__(self, repo: CampaignRepository) -> None:
        self.repo = repo

    def list_campaigns(
        self,
        *,
        search: str | None = None,
        platform: str | None = None,
        status: str | None = None,
        campaign_type: str | None = None,
        include_archived: bool = False,
        page: int = 1,
        page_size: int = 20,
    ) -> CampaignListResponse:
        items, total = self.repo.list(
            search=search,
            platform=platform,
            status=status,
            campaign_type=campaign_type,
            include_archived=include_archived,
            page=page,
            page_size=page_size,
        )
        pages = max(1, math.ceil(total / page_size)) if total else 1
        return CampaignListResponse(
            items=[CampaignRead.model_validate(c) for c in items],
            total=total,
            page=page,
            page_size=page_size,
            pages=pages,
        )

    def get_campaign(self, campaign_id: str) -> Campaign:
        campaign = self.repo.get_by_id(campaign_id)
        if not campaign:
            raise CampaignNotFoundError(f"Campaign '{campaign_id}' not found")
        return campaign

    def create_campaign(self, payload: CampaignCreate) -> Campaign:
        return self.repo.create(payload)

    def update_campaign(self, campaign_id: str, payload: CampaignUpdate) -> Campaign:
        campaign = self.get_campaign(campaign_id)
        return self.repo.update(campaign, payload)

    def archive_campaign(self, campaign_id: str) -> Campaign:
        campaign = self.get_campaign(campaign_id)
        return self.repo.archive(campaign)
