"""Canonical field definitions and smart column mapping with ambiguity detection."""

import re
from app.imports.schemas import MappingSuggestion

CANONICAL_FIELDS: list[tuple[str, bool]] = [
    ("date", True),
    ("campaign_id", True),
    ("campaign_name", False),
    ("platform", False),
    ("impressions", True),
    ("clicks", True),
    ("cost", True),
    ("conversions", True),
    ("conversion_value", True),
    ("currency", False),
    ("campaign_status", False),
]

REQUIRED_FIELDS: set[str] = {f for f, req in CANONICAL_FIELDS if req}

HEADER_ALIASES: dict[str, set[str]] = {
    "date": {"date", "day", "metric_date", "report_date", "reporting_date", "dt"},
    "campaign_id": {"campaign_id", "camp_id", "cid", "ad_campaign_id"},
    "campaign_name": {"campaign_name", "campaign", "utm_campaign", "name"},
    "platform": {"platform", "network", "channel", "ad_platform", "source_platform"},
    "impressions": {"impressions", "impr", "views", "imp", "ad_impressions"},
    "clicks": {"clicks", "link_clicks", "ad_clicks", "clk"},
    "cost": {"cost", "spend", "ad_spend", "cost_usd", "amount_spent", "media_spend"},
    "conversions": {"conversions", "conv", "orders", "purchases", "results", "conversions_count"},
    "conversion_value": {
        "conversion_value",
        "conversions_value",
        "revenue",
        "net_revenue",
        "value",
        "purchase_value",
        "conv_value",
    },
    "currency": {"currency", "currency_code", "iso_currency", "curr"},
    "campaign_status": {"campaign_status", "status", "state"},
}


def _normalize_header(header: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", header.strip().lower()).strip("_")


def suggest_column_mappings(headers: list[str]) -> tuple[list[MappingSuggestion], dict[str, str], list[str]]:
    """Suggest mappings without silently resolving ambiguous header matches."""
    normalized = {h: _normalize_header(h) for h in headers}
    suggestions: list[MappingSuggestion] = []
    suggested_map: dict[str, str] = {}
    ambiguous_fields: list[str] = []

    for field, required in CANONICAL_FIELDS:
        aliases = HEADER_ALIASES.get(field, {field})
        exact_matches = [h for h, norm in normalized.items() if norm == field]
        alias_matches = [h for h, norm in normalized.items() if norm in aliases]

        chosen: str | None = None
        ambiguous: list[str] = []

        if len(exact_matches) == 1:
            chosen = exact_matches[0]
        elif len(alias_matches) == 1:
            chosen = alias_matches[0]
        elif len(alias_matches) > 1:
            # Do not silently map ambiguous columns!
            ambiguous = alias_matches
            ambiguous_fields.append(field)

        if chosen:
            suggested_map[field] = chosen

        suggestions.append(
            MappingSuggestion(
                canonical_field=field,
                required=required,
                suggested_header=chosen,
                ambiguous_headers=ambiguous,
            )
        )

    return suggestions, suggested_map, ambiguous_fields
