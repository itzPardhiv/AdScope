from datetime import date as DateType, datetime
from decimal import Decimal
from typing import Any, Literal
from pydantic import BaseModel, Field


DuplicateStrategy = Literal["skip", "error"]


class MappingSuggestion(BaseModel):
    canonical_field: str
    required: bool
    suggested_header: str | None = None
    ambiguous_headers: list[str] = Field(default_factory=list)


class ImportUploadResponse(BaseModel):
    id: str
    filename: str
    file_size_bytes: int
    status: str
    headers: list[str]
    total_rows: int
    mapping_suggestions: list[MappingSuggestion]
    suggested_mapping: dict[str, str]
    ambiguous_fields: list[str]
    sample_rows: list[dict[str, str]]
    created_at: datetime


class ImportValidateRequest(BaseModel):
    mapping: dict[str, str]
    duplicate_strategy: DuplicateStrategy = "skip"


class RowValidationError(BaseModel):
    row_number: int
    column_name: str | None = None
    error_type: str
    error_message: str
    suggested_fix: str | None = None
    raw_row: dict[str, Any] | None = None


class NormalizedPreviewRow(BaseModel):
    row_number: int
    status: Literal["valid", "invalid", "duplicate"]
    date: DateType | None = None
    campaign_id: str | None = None
    campaign_name: str | None = None
    platform: str | None = None
    impressions: int | None = None
    clicks: int | None = None
    cost: Decimal | None = None
    conversions: Decimal | None = None
    conversion_value: Decimal | None = None
    currency: str | None = None
    errors: list[str] = Field(default_factory=list)


class ImportPreviewResponse(BaseModel):
    id: str
    filename: str
    status: str
    duplicate_strategy: DuplicateStrategy
    total_rows: int
    valid_rows: int
    invalid_rows: int
    duplicate_rows: int
    mapping: dict[str, str]
    preview_rows: list[NormalizedPreviewRow]
    errors_sample: list[RowValidationError]
    can_confirm: bool


class ImportConfirmRequest(BaseModel):
    mapping: dict[str, str] | None = None
    duplicate_strategy: DuplicateStrategy = "skip"
    confirmed: bool = True


class ImportConfirmResponse(BaseModel):
    id: str
    filename: str
    status: str
    total_rows: int
    valid_rows: int
    invalid_rows: int
    duplicate_rows: int
    imported_rows: int
    skipped_rows: int
    already_confirmed: bool = False
    completed_at: datetime | None = None
    message: str


class ImportJobRead(BaseModel):
    id: str
    filename: str
    source: str
    status: str
    total_rows: int
    valid_rows: int
    invalid_rows: int
    duplicate_rows: int
    imported_rows: int
    column_mapping: dict[str, str] | None = None
    created_at: datetime
    completed_at: datetime | None = None


class ImportListResponse(BaseModel):
    items: list[ImportJobRead]
    total: int


class ImportErrorsResponse(BaseModel):
    import_id: str
    total: int
    items: list[RowValidationError]
