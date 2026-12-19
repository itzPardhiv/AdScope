from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.campaign import Campaign
from app.schemas.campaign import CampaignCreate, CampaignUpdate


class CampaignRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(
        self,
        *,
        search: str | None = None,
        platform: str | None = None,
        status: str | None = None,
        campaign_type: str | None = None,
        include_archived: bool = False,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Campaign], int]:
        stmt = select(Campaign)
        if not include_archived:
            stmt = stmt.where(Campaign.is_archived.is_(False))
        if platform:
            stmt = stmt.where(Campaign.platform == platform)
        if status:
            stmt = stmt.where(Campaign.status == status)
        if campaign_type:
            stmt = stmt.where(Campaign.campaign_type == campaign_type)
        if search:
            like = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Campaign.name.ilike(like),
                    Campaign.platform.ilike(like),
                    Campaign.objective.ilike(like),
                )
            )

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = int(self.db.execute(count_stmt).scalar_one())

        rows = (
            self.db.execute(
                stmt.order_by(Campaign.created_at.desc(), Campaign.name.asc())
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
            .scalars()
            .all()
        )
        return list(rows), total

    def get_by_id(self, campaign_id: str) -> Campaign | None:
        return self.db.get(Campaign, campaign_id)

    def create(self, payload: CampaignCreate) -> Campaign:
        campaign = Campaign(**payload.model_dump())
        self.db.add(campaign)
        self.db.commit()
        self.db.refresh(campaign)
        return campaign

    def update(self, campaign: Campaign, payload: CampaignUpdate) -> Campaign:
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(campaign, field, value)
        self.db.add(campaign)
        self.db.commit()
        self.db.refresh(campaign)
        return campaign

    def archive(self, campaign: Campaign) -> Campaign:
        campaign.is_archived = True
        campaign.status = "archived"
        self.db.add(campaign)
        self.db.commit()
        self.db.refresh(campaign)
        return campaign
