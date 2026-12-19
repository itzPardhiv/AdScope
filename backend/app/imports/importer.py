"""Transactional CSV Import orchestration service."""

from datetime import datetime, timezone
import csv
import io
import os
import uuid
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.imports.column_mapper import suggest_column_mappings
from app.imports.duplicate_detector import detect_duplicates
from app.imports.parser import (
    CSVParseError,
    neutralize_csv_cell,
    parse_csv_bytes,
    read_stored_file,
    sanitize_filename,
)
from app.imports.schemas import (
    DuplicateStrategy,
    ImportConfirmResponse,
    ImportErrorsResponse,
    ImportJobRead,
    ImportPreviewResponse,
    ImportUploadResponse,
    RowValidationError,
)
from app.imports.validator import validate_rows
from app.models.campaign import Campaign, DailyCampaignMetric
from app.models.operations import DataImport, ImportErrorRecord

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "uploads"))
CSV_DATA_SOURCE = "CSV_IMPORT"


class ImportNotFoundError(Exception):
    pass


class ImportStateError(Exception):
    pass


class ImportService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def _get_job(self, import_id: str) -> DataImport:
        job = self.db.get(DataImport, import_id)
        if not job:
            raise ImportNotFoundError(f"Import '{import_id}' not found")
        return job

    def _to_read(self, job: DataImport) -> ImportJobRead:
        return ImportJobRead(
            id=job.id,
            filename=job.filename,
            source=job.data_source,
            status=job.status,
            total_rows=job.rows_total,
            valid_rows=job.rows_valid,
            invalid_rows=job.rows_error,
            duplicate_rows=job.duplicate_rows,
            imported_rows=job.imported_rows,
            column_mapping=job.column_mapping,
            created_at=job.created_at,
            completed_at=job.completed_at,
        )

    def upload_csv(self, raw_filename: str | None, content: bytes) -> ImportUploadResponse:
        filename = sanitize_filename(raw_filename)
        parsed = parse_csv_bytes(content)

        os.makedirs(UPLOAD_DIR, exist_ok=True)
        import_id = str(uuid.uuid4())
        stored_path = os.path.join(UPLOAD_DIR, f"{import_id}_{filename}")
        with open(stored_path, "wb") as f:
            f.write(content)

        suggestions, suggested_map, ambiguous_fields = suggest_column_mappings(parsed.headers)

        job = DataImport(
            id=import_id,
            filename=filename,
            status="uploaded",
            rows_total=parsed.total_rows,
            rows_valid=0,
            rows_error=0,
            duplicate_rows=0,
            imported_rows=0,
            column_mapping=suggested_map,
            file_path=stored_path,
            file_size_bytes=len(content),
            data_source=CSV_DATA_SOURCE,
        )
        self.db.add(job)
        self.db.commit()
        self.db.refresh(job)

        return ImportUploadResponse(
            id=job.id,
            filename=job.filename,
            file_size_bytes=job.file_size_bytes,
            status=job.status,
            headers=parsed.headers,
            total_rows=parsed.total_rows,
            mapping_suggestions=suggestions,
            suggested_mapping=suggested_map,
            ambiguous_fields=ambiguous_fields,
            sample_rows=parsed.rows[:5],
            created_at=job.created_at,
        )

    def validate_import(
        self,
        *,
        import_id: str,
        mapping: dict[str, str],
        duplicate_strategy: DuplicateStrategy = "skip",
    ) -> ImportPreviewResponse:
        job = self._get_job(import_id)
        if not job.file_path:
            raise CSVParseError("No CSV file associated with this import.")

        parsed = parse_csv_bytes(read_stored_file(job.file_path))
        existing_ids = set(self.db.execute(select(Campaign.id)).scalars().all())

        norm_rows, val_errors = validate_rows(
            rows=parsed.rows,
            headers=parsed.headers,
            mapping=mapping,
            existing_campaign_ids=existing_ids,
        )
        norm_rows, dup_errors, dup_count = detect_duplicates(
            db=self.db,
            rows=norm_rows,
            data_source=CSV_DATA_SOURCE,
        )

        valid_count = sum(1 for r in norm_rows if r.status == "valid")
        invalid_count = sum(1 for r in norm_rows if r.status == "invalid")
        all_errors = [*val_errors, *dup_errors]

        # Replace persisted validation errors for this preview run (no campaign metrics written!)
        self.db.query(ImportErrorRecord).filter(ImportErrorRecord.import_id == job.id).delete()
        for err in all_errors[:500]:
            self.db.add(
                ImportErrorRecord(
                    import_id=job.id,
                    row_number=err.row_number,
                    field_name=err.column_name,
                    error_type=err.error_type,
                    error_message=err.error_message,
                    suggested_fix=err.suggested_fix,
                    raw_row=err.raw_row,
                )
            )

        job.column_mapping = mapping
        job.rows_total = parsed.total_rows
        job.rows_valid = valid_count
        job.rows_error = invalid_count
        job.duplicate_rows = dup_count
        job.status = "validated" if valid_count > 0 or (invalid_count == 0 and dup_count == 0) else "validation_failed"
        self.db.add(job)
        self.db.commit()

        can_confirm = valid_count > 0 and not (duplicate_strategy == "error" and dup_count > 0)
        return ImportPreviewResponse(
            id=job.id,
            filename=job.filename,
            status=job.status,
            duplicate_strategy=duplicate_strategy,
            total_rows=parsed.total_rows,
            valid_rows=valid_count,
            invalid_rows=invalid_count,
            duplicate_rows=dup_count,
            mapping=mapping,
            preview_rows=norm_rows[:25],
            errors_sample=all_errors[:50],
            can_confirm=can_confirm,
        )

    def get_preview(self, import_id: str) -> ImportPreviewResponse:
        job = self._get_job(import_id)
        return self.validate_import(
            import_id=job.id,
            mapping=job.column_mapping or {},
            duplicate_strategy="skip",
        )

    def confirm_import(
        self,
        *,
        import_id: str,
        mapping: dict[str, str] | None = None,
        duplicate_strategy: DuplicateStrategy = "skip",
    ) -> ImportConfirmResponse:
        job = self._get_job(import_id)

        # Idempotent guard: already completed imports return existing result without re-inserting
        if job.status in {"completed", "completed_with_warnings"}:
            return ImportConfirmResponse(
                id=job.id,
                filename=job.filename,
                status=job.status,
                total_rows=job.rows_total,
                valid_rows=job.rows_valid,
                invalid_rows=job.rows_error,
                duplicate_rows=job.duplicate_rows,
                imported_rows=job.imported_rows,
                skipped_rows=max(0, job.rows_total - job.imported_rows),
                already_confirmed=True,
                completed_at=job.completed_at,
                message="Import was already confirmed. No duplicate records were created.",
            )

        effective_mapping = mapping or job.column_mapping or {}
        if not job.file_path:
            raise CSVParseError("No CSV file associated with this import.")

        # Re-validate from scratch inside confirmation so requests cannot bypass validation
        parsed = parse_csv_bytes(read_stored_file(job.file_path))
        existing_ids = set(self.db.execute(select(Campaign.id)).scalars().all())
        norm_rows, val_errors = validate_rows(
            rows=parsed.rows,
            headers=parsed.headers,
            mapping=effective_mapping,
            existing_campaign_ids=existing_ids,
        )
        norm_rows, dup_errors, dup_count = detect_duplicates(
            db=self.db,
            rows=norm_rows,
            data_source=CSV_DATA_SOURCE,
        )

        if duplicate_strategy == "error" and dup_count > 0:
            raise ImportStateError(
                f"Import blocked: {dup_count} duplicate row(s) detected with duplicate_strategy='error'."
            )

        valid_rows = [r for r in norm_rows if r.status == "valid"]
        invalid_count = sum(1 for r in norm_rows if r.status == "invalid")
        if not valid_rows:
            raise ImportStateError("No valid rows available to import after revalidation.")

        try:
            for r in valid_rows:
                assert r.campaign_id and r.date and r.impressions is not None
                assert r.clicks is not None and r.cost is not None
                assert r.conversions is not None and r.conversion_value is not None
                self.db.add(
                    DailyCampaignMetric(
                        campaign_id=r.campaign_id,
                        metric_date=r.date,
                        impressions=r.impressions,
                        clicks=r.clicks,
                        cost=r.cost,
                        conversions=r.conversions,
                        conversion_value=r.conversion_value,
                        currency=r.currency or "USD",
                        data_source=CSV_DATA_SOURCE,
                        import_id=job.id,
                    )
                )

            self.db.query(ImportErrorRecord).filter(ImportErrorRecord.import_id == job.id).delete()
            for err in [*val_errors, *dup_errors][:500]:
                self.db.add(
                    ImportErrorRecord(
                        import_id=job.id,
                        row_number=err.row_number,
                        field_name=err.column_name,
                        error_type=err.error_type,
                        error_message=err.error_message,
                        suggested_fix=err.suggested_fix,
                        raw_row=err.raw_row,
                    )
                )

            job.column_mapping = effective_mapping
            job.rows_total = parsed.total_rows
            job.rows_valid = len(valid_rows)
            job.rows_error = invalid_count
            job.duplicate_rows = dup_count
            job.imported_rows = len(valid_rows)
            job.status = "completed" if invalid_count == 0 and dup_count == 0 else "completed_with_warnings"
            job.completed_at = datetime.now(timezone.utc)
            self.db.add(job)
            self.db.commit()
            self.db.refresh(job)
        except Exception:
            self.db.rollback()
            raise

        return ImportConfirmResponse(
            id=job.id,
            filename=job.filename,
            status=job.status,
            total_rows=job.rows_total,
            valid_rows=job.rows_valid,
            invalid_rows=job.rows_error,
            duplicate_rows=job.duplicate_rows,
            imported_rows=job.imported_rows,
            skipped_rows=max(0, job.rows_total - job.imported_rows),
            already_confirmed=False,
            completed_at=job.completed_at,
            message=f"Successfully imported {job.imported_rows} metric rows into the database.",
        )

    def list_imports(self) -> list[ImportJobRead]:
        rows = (
            self.db.execute(select(DataImport).order_by(DataImport.created_at.desc()))
            .scalars()
            .all()
        )
        return [self._to_read(j) for j in rows]

    def get_import(self, import_id: str) -> ImportJobRead:
        return self._to_read(self._get_job(import_id))

    def get_errors(self, import_id: str) -> ImportErrorsResponse:
        self._get_job(import_id)
        rows = (
            self.db.execute(
                select(ImportErrorRecord)
                .where(ImportErrorRecord.import_id == import_id)
                .order_by(ImportErrorRecord.row_number.asc())
            )
            .scalars()
            .all()
        )
        items = [
            RowValidationError(
                row_number=r.row_number,
                column_name=r.field_name,
                error_type=r.error_type,
                error_message=r.error_message,
                suggested_fix=r.suggested_fix,
                raw_row=r.raw_row,
            )
            for r in rows
        ]
        return ImportErrorsResponse(import_id=import_id, total=len(items), items=items)

    def build_errors_csv(self, import_id: str) -> tuple[str, str]:
        job = self._get_job(import_id)
        errs = self.get_errors(import_id)
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["row_number", "column_name", "error_type", "error_message", "suggested_fix"])
        for e in errs.items:
            writer.writerow(
                [
                    neutralize_csv_cell(e.row_number),
                    neutralize_csv_cell(e.column_name),
                    neutralize_csv_cell(e.error_type),
                    neutralize_csv_cell(e.error_message),
                    neutralize_csv_cell(e.suggested_fix),
                ]
            )
        return f"errors_{sanitize_filename(job.filename)}", buf.getvalue()

    @staticmethod
    def build_template_csv() -> str:
        return (
            "date,campaign_id,campaign_name,platform,impressions,clicks,cost,conversions,conversion_value,currency,campaign_status\n"
            "2026-12-20,demo-cmp-01,[DEMO] US Brand Search — Exact Match,Google Ads,24500,1420,1680.50,68,10744.00,USD,active\n"
        )
