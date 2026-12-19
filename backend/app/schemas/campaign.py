from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


CampaignStatus = Literal["active", "paused", "learning", "ended", "archived"]


class CampaignBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    platform: str = Field(min_length=2, max_length=60)
    campaign_type: str = Field(min_length=2, max_length=60)
    status: CampaignStatus = "active"
    objective: str = Field(default="conversions", min_length=2, max_length=100)
    budget: Decimal = Field(ge=Decimal("0"))
    currency: str = Field(default="USD", min_length=3, max_length=3)
    start_date: date
    end_date: date | None = None
    data_source: str = Field(default="MANUAL", min_length=2, max_length=30)

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, v: str) -> str:
        return v.upper()


class CampaignCreate(CampaignBase):
    pass


class CampaignUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    platform: str | None = Field(default=None, min_length=2, max_length=60)
    campaign_type: str | None = Field(default=None, min_length=2, max_length=60)
    status: CampaignStatus | None = None
    objective: str | None = Field(default=None, min_length=2, max_length=100)
    budget: Decimal | None = Field(default=None, ge=Decimal("0"))
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    start_date: date | None = None
    end_date: date | None = None
    is_archived: bool | None = None

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, v: str | None) -> str | None:
        return v.upper() if v is not None else None


class CampaignRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    platform: str
    campaign_type: str
    status: str
    objective: str
    budget: Decimal
    currency: str
    start_date: date
    end_date: date | None
    data_source: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class CampaignListResponse(BaseModel):
    items: list[CampaignRead]
    total: int
    page: int
    page_size: int
    pages: int
