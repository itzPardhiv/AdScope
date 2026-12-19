"""Detect duplicate metric rows inside an uploaded CSV and against existing DB rows."""

from datetime import date
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.imports.schemas import NormalizedPreviewRow, RowValidationError
from app.models.campaign import DailyCampaignMetric


def detect_duplicates(
    *,
    db: Session,
    rows: list[NormalizedPreviewRow],
    data_source: str = "CSV_IMPORT",
) -> tuple[list[NormalizedPreviewRow], list[RowValidationError], int]:
    """Mark duplicate rows (both in-file and already stored in DB)."""
    existing_keys: set[tuple[str, date]] = set(
        db.execute(
            select(DailyCampaignMetric.campaign_id, DailyCampaignMetric.metric_date).where(
                DailyCampaignMetric.data_source == data_source
            )
        ).all()
    )

    seen_in_file: set[tuple[str, date]] = set()
    dup_errors: list[RowValidationError] = []
    dup_count = 0

    for row in rows:
        if row.status != "valid" or not row.campaign_id or not row.date:
            continue

        key = (row.campaign_id, row.date)
        if key in seen_in_file:
            row.status = "duplicate"
            msg = f"Duplicate row inside CSV for campaign '{row.campaign_id}' on {row.date}."
            row.errors.append(msg)
            dup_errors.append(
                RowValidationError(
                    row_number=row.row_number,
                    column_name="date",
                    error_type="duplicate_in_file",
                    error_message=msg,
                    suggested_fix="Remove the repeated row from the CSV or leave Skip Duplicates enabled.",
                )
            )
            dup_count += 1
            continue

        if key in existing_keys:
            row.status = "duplicate"
            msg = f"Record already exists in database for campaign '{row.campaign_id}' on {row.date} ({data_source})."
            row.errors.append(msg)
            dup_errors.append(
                RowValidationError(
                    row_number=row.row_number,
                    column_name="date",
                    error_type="duplicate_in_database",
                    error_message=msg,
                    suggested_fix="Skip duplicate records or update the target date.",
                )
            )
            dup_count += 1
            continue

        seen_in_file.add(key)

    return rows, dup_errors, dup_count
