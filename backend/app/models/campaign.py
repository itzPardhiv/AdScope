import uuid
from datetime import date
from decimal import Decimal
from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin


def _new_uuid() -> str:
    return str(uuid.uuid4())


class Campaign(Base, TimestampMixin):
    __tablename__ = "campaigns"
    __table_args__ = (
        CheckConstraint("budget >= 0", name="budget_non_negative"),
        CheckConstraint("length(currency) = 3", name="currency_iso3"),
        Index("ix_campaigns_platform_status", "platform", "status"),
        Index("ix_campaigns_data_source", "data_source"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    platform: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    campaign_type: Mapped[str] = mapped_column(String(60), nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="active", index=True)
    objective: Mapped[str] = mapped_column(String(100), nullable=False, default="conversions")
    budget: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False, default=Decimal("0.00"))
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="USD")
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    data_source: Mapped[str] = mapped_column(String(30), nullable=False, default="MANUAL")
    is_archived: Mapped[bool] = mapped_column(nullable=False, default=False, index=True)

    daily_metrics: Mapped[list["DailyCampaignMetric"]] = relationship(
        back_populates="campaign",
        cascade="all, delete-orphan",
    )
    insights: Mapped[list["Insight"]] = relationship(
        back_populates="campaign",
        cascade="all, delete-orphan",
    )


class DailyCampaignMetric(Base, TimestampMixin):
    """Atomic daily advertising performance record. Derived metrics are computed on read."""

    __tablename__ = "daily_campaign_metrics"
    __table_args__ = (
        UniqueConstraint("campaign_id", "metric_date", "data_source", name="campaign_date_source"),
        CheckConstraint("impressions >= 0", name="impressions_non_negative"),
        CheckConstraint("clicks >= 0", name="clicks_non_negative"),
        CheckConstraint("clicks <= impressions", name="clicks_lte_impressions"),
        CheckConstraint("cost >= 0", name="cost_non_negative"),
        CheckConstraint("conversions >= 0", name="conversions_non_negative"),
        CheckConstraint("conversion_value >= 0", name="conversion_value_non_negative"),
        CheckConstraint("length(currency) = 3", name="currency_iso3"),
        Index("ix_daily_metrics_date", "metric_date"),
        Index("ix_daily_metrics_campaign_date", "campaign_id", "metric_date"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    campaign_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
    )
    metric_date: Mapped[date] = mapped_column(Date, nullable=False)
    impressions: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    clicks: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    cost: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False, default=Decimal("0.00"))
    conversions: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=Decimal("0.00"))
    conversion_value: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False, default=Decimal("0.00"))
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="USD")
    data_source: Mapped[str] = mapped_column(String(30), nullable=False, default="MANUAL")
    import_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("data_imports.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    campaign: Mapped["Campaign"] = relationship(back_populates="daily_metrics")
