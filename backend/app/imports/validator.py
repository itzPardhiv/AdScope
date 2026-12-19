"""Row-level CSV data validation against AdScope's canonical metric schema."""

from datetime import date, datetime
from decimal import Decimal, InvalidOperation
import re

from app.imports.column_mapper import REQUIRED_FIELDS
from app.imports.schemas import NormalizedPreviewRow, RowValidationError

VALID_CURRENCIES = {"USD", "EUR", "GBP", "CAD", "AUD", "JPY", "INR", "CHF", "SEK", "SGD"}
DATE_FORMATS = ("%Y-%m-%d", "%Y/%m/%d", "%d-%m-%Y", "%m/%d/%Y")


def _parse_date(raw: str) -> date | None:
    text = raw.strip()
    if not text:
        return None
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    return None


def _clean_number(raw: str) -> str:
    return re.sub(r"[$,\s]", "", raw.strip())


def _parse_int(raw: str) -> int | None:
    cleaned = _clean_number(raw)
    if not cleaned:
        return None
    try:
        dec = Decimal(cleaned)
    except InvalidOperation:
        return None
    if dec != int(dec):
        return None
    return int(dec)


def _parse_decimal(raw: str) -> Decimal | None:
    cleaned = _clean_number(raw)
    if not cleaned:
        return None
    try:
        return Decimal(cleaned).quantize(Decimal("0.01"))
    except InvalidOperation:
        return None


def validate_rows(
    *,
    rows: list[dict[str, str]],
    headers: list[str],
    mapping: dict[str, str],
    existing_campaign_ids: set[str],
    default_currency: str = "USD",
) -> tuple[list[NormalizedPreviewRow], list[RowValidationError]]:
    """Validate every row without mutating the database."""
    errors: list[RowValidationError] = []
    normalized_rows: list[NormalizedPreviewRow] = []

    # Check required mapping completeness first
    missing_req = [
        f for f in sorted(REQUIRED_FIELDS) if not mapping.get(f) or mapping.get(f) not in headers
    ]
    if missing_req:
        for field in missing_req:
            errors.append(
                RowValidationError(
                    row_number=0,
                    column_name=field,
                    error_type="missing_required_mapping",
                    error_message=f"Required field '{field}' is not mapped to any CSV column.",
                    suggested_fix=f"Select a CSV column for '{field}' in Step 2 (Column Mapping).",
                )
            )
        return [], errors

    for idx, raw_row in enumerate(rows, start=2):  # 1-based Excel row (row 1 = header)
        row_errors: list[RowValidationError] = []

        def get_val(field: str) -> str:
            col = mapping.get(field)
            return raw_row.get(col, "").strip() if col else ""

        # Date
        raw_date = get_val("date")
        parsed_date = _parse_date(raw_date)
        if not raw_date:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("date"),
                    error_type="missing_value",
                    error_message="Date is required and cannot be empty.",
                    suggested_fix="Use ISO format YYYY-MM-DD (e.g., 2026-12-18).",
                    raw_row=raw_row,
                )
            )
        elif parsed_date is None:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("date"),
                    error_type="invalid_date",
                    error_message=f"Invalid date format '{raw_date}'.",
                    suggested_fix="Convert date to YYYY-MM-DD (e.g., 2026-12-18).",
                    raw_row=raw_row,
                )
            )

        # Campaign ID (never auto-creates campaigns!)
        campaign_id = get_val("campaign_id")
        if not campaign_id:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("campaign_id"),
                    error_type="missing_value",
                    error_message="campaign_id is required.",
                    suggested_fix="Provide an existing AdScope campaign ID (e.g., demo-cmp-01).",
                    raw_row=raw_row,
                )
            )
        elif campaign_id not in existing_campaign_ids:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("campaign_id"),
                    error_type="invalid_campaign_id",
                    error_message=f"Campaign ID '{campaign_id}' does not exist in AdScope.",
                    suggested_fix="Create the campaign first or use a valid existing campaign ID.",
                    raw_row=raw_row,
                )
            )

        # Impressions
        raw_imp = get_val("impressions")
        impressions = _parse_int(raw_imp)
        if impressions is None:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("impressions"),
                    error_type="invalid_number",
                    error_message=f"Impressions '{raw_imp}' must be a whole integer.",
                    suggested_fix="Remove decimals or text characters.",
                    raw_row=raw_row,
                )
            )
        elif impressions < 0:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("impressions"),
                    error_type="negative_value",
                    error_message="Impressions cannot be negative.",
                    suggested_fix="Use 0 or a positive integer.",
                    raw_row=raw_row,
                )
            )

        # Clicks
        raw_clicks = get_val("clicks")
        clicks = _parse_int(raw_clicks)
        if clicks is None:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("clicks"),
                    error_type="invalid_number",
                    error_message=f"Clicks '{raw_clicks}' must be a whole integer.",
                    suggested_fix="Remove decimals or text characters.",
                    raw_row=raw_row,
                )
            )
        elif clicks < 0:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("clicks"),
                    error_type="negative_value",
                    error_message="Clicks cannot be negative.",
                    suggested_fix="Use 0 or a positive integer.",
                    raw_row=raw_row,
                )
            )
        elif impressions is not None and impressions >= 0 and clicks > impressions:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("clicks"),
                    error_type="clicks_exceed_impressions",
                    error_message=f"Clicks ({clicks}) cannot exceed impressions ({impressions}).",
                    suggested_fix="Verify columns are not swapped or correct the click count.",
                    raw_row=raw_row,
                )
            )

        # Cost
        raw_cost = get_val("cost")
        cost = _parse_decimal(raw_cost)
        if cost is None:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("cost"),
                    error_type="invalid_number",
                    error_message=f"Cost '{raw_cost}' is not a valid decimal number.",
                    suggested_fix="Use numeric values like 1250.50.",
                    raw_row=raw_row,
                )
            )
        elif cost < 0:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("cost"),
                    error_type="negative_value",
                    error_message="Cost cannot be negative.",
                    suggested_fix="Use 0.00 or a positive spend value.",
                    raw_row=raw_row,
                )
            )

        # Conversions
        raw_conv = get_val("conversions")
        conversions = _parse_decimal(raw_conv)
        if conversions is None:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("conversions"),
                    error_type="invalid_number",
                    error_message=f"Conversions '{raw_conv}' is not a valid number.",
                    suggested_fix="Use a non-negative number like 12 or 12.5.",
                    raw_row=raw_row,
                )
            )
        elif conversions < 0:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("conversions"),
                    error_type="negative_value",
                    error_message="Conversions cannot be negative.",
                    suggested_fix="Use 0 or a positive number.",
                    raw_row=raw_row,
                )
            )

        # Conversion Value
        raw_val = get_val("conversion_value")
        conv_value = _parse_decimal(raw_val)
        if conv_value is None:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("conversion_value"),
                    error_type="invalid_number",
                    error_message=f"Conversion value '{raw_val}' is not a valid decimal number.",
                    suggested_fix="Use numeric values like 3490.00.",
                    raw_row=raw_row,
                )
            )
        elif conv_value < 0:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("conversion_value"),
                    error_type="negative_value",
                    error_message="Conversion value cannot be negative.",
                    suggested_fix="Use 0.00 or a positive revenue value.",
                    raw_row=raw_row,
                )
            )

        # Currency
        raw_currency = get_val("currency") or default_currency
        currency = raw_currency.upper()
        if len(currency) != 3 or currency not in VALID_CURRENCIES:
            row_errors.append(
                RowValidationError(
                    row_number=idx,
                    column_name=mapping.get("currency"),
                    error_type="invalid_currency",
                    error_message=f"Currency '{raw_currency}' is not a supported ISO-4217 code.",
                    suggested_fix=f"Use a valid code such as {', '.join(sorted(list(VALID_CURRENCIES)[:5]))}.",
                    raw_row=raw_row,
                )
            )

        errors.extend(row_errors)
        normalized_rows.append(
            NormalizedPreviewRow(
                row_number=idx,
                status="invalid" if row_errors else "valid",
                date=parsed_date,
                campaign_id=campaign_id or None,
                campaign_name=get_val("campaign_name") or None,
                platform=get_val("platform") or None,
                impressions=impressions,
                clicks=clicks,
                cost=cost,
                conversions=conversions,
                conversion_value=conv_value,
                currency=currency if len(currency) == 3 else None,
                errors=[e.error_message for e in row_errors],
            )
        )

    return normalized_rows, errors
