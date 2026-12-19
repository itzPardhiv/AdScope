import uuid
from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, Index, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin


def _new_uuid() -> str:
    return str(uuid.uuid4())


class DataImport(Base, TimestampMixin):
    __tablename__ = "data_imports"
    __table_args__ = (Index("ix_data_imports_status", "status"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="uploaded")
    rows_total: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    rows_valid: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    rows_error: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    duplicate_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    imported_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    column_mapping: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    file_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    data_source: Mapped[str] = mapped_column(String(30), nullable=False, default="CSV_IMPORT")
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    errors: Mapped[list["ImportErrorRecord"]] = relationship(
        back_populates="data_import",
        cascade="all, delete-orphan",
    )


class ImportErrorRecord(Base, TimestampMixin):
    __tablename__ = "import_errors"
    __table_args__ = (
        Index("ix_import_errors_import_id", "import_id"),
        Index("ix_import_errors_type", "error_type"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    import_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("data_imports.id", ondelete="CASCADE"),
        nullable=False,
    )
    row_number: Mapped[int] = mapped_column(Integer, nullable=False)
    field_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    error_type: Mapped[str] = mapped_column(String(60), nullable=False, default="validation_error")
    error_message: Mapped[str] = mapped_column(Text, nullable=False)
    suggested_fix: Mapped[str | None] = mapped_column(Text, nullable=True)
    raw_row: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    data_import: Mapped["DataImport"] = relationship(back_populates="errors")


class Insight(Base, TimestampMixin):
    __tablename__ = "insights"
    __table_args__ = (
        Index("ix_insights_severity_status", "severity", "status"),
        Index("ix_insights_campaign_id", "campaign_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    campaign_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=True,
    )
    severity: Mapped[str] = mapped_column(String(20), nullable=False, default="info")
    category: Mapped[str] = mapped_column(String(40), nullable=False, default="efficiency")
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    evidence: Mapped[str] = mapped_column(Text, nullable=False)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="open")
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    data_source: Mapped[str] = mapped_column(String(30), nullable=False, default="MANUAL")

    campaign: Mapped["Campaign | None"] = relationship(back_populates="insights")


class Report(Base, TimestampMixin):
    __tablename__ = "reports"
    __table_args__ = (Index("ix_reports_status", "status"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    report_type: Mapped[str] = mapped_column(String(60), nullable=False)
    schedule: Mapped[str] = mapped_column(String(60), nullable=False, default="one_time")
    output_format: Mapped[str] = mapped_column(String(16), nullable=False, default="CSV")
    date_range_preset: Mapped[str] = mapped_column(String(16), nullable=False, default="30d")
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="ready")
    filters_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    data_source: Mapped[str] = mapped_column(String(30), nullable=False, default="MANUAL")


class Integration(Base, TimestampMixin):
    __tablename__ = "integrations"
    __table_args__ = (
        Index("ix_integrations_platform_status", "platform", "status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    platform: Mapped[str] = mapped_column(String(80), nullable=False, unique=True)
    category: Mapped[str] = mapped_column(String(40), nullable=False, default="ad_network")
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="disconnected")
    account_label: Mapped[str | None] = mapped_column(String(120), nullable=True)
    sync_frequency: Mapped[str] = mapped_column(String(40), nullable=False, default="hourly")
    last_sync_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    records_synced: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    sync_runs: Mapped[list["SyncHistory"]] = relationship(
        back_populates="integration",
        cascade="all, delete-orphan",
    )


class SyncHistory(Base, TimestampMixin):
    __tablename__ = "sync_history"
    __table_args__ = (
        Index("ix_sync_history_integration_started", "integration_id", "started_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    integration_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("integrations.id", ondelete="CASCADE"),
        nullable=False,
    )
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    records_processed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="succeeded")
    message: Mapped[str] = mapped_column(Text, nullable=False, default="")

    integration: Mapped["Integration"] = relationship(back_populates="sync_runs")
