"""Centralized advertising metric calculations using Decimal precision.

Formulas:
- CTR = clicks / impressions * 100
- CPC = cost / clicks
- CPM = cost / impressions * 1000
- Conversion rate (CVR) = conversions / clicks * 100
- CPA = cost / conversions
- ROAS = conversion_value / cost
"""

from dataclasses import dataclass
from decimal import Decimal, ROUND_HALF_UP
from typing import Iterable, Sequence

TWO_DP = Decimal("0.01")
FOUR_DP = Decimal("0.0001")
HUNDRED = Decimal("100")
THOUSAND = Decimal("1000")
ZERO = Decimal("0")


class CurrencyMismatchError(ValueError):
    """Raised when aggregating financial rows across mixed currencies without conversion."""


def _to_decimal(value: Decimal | int | float | None) -> Decimal:
    if value is None:
        return ZERO
    if isinstance(value, Decimal):
        return value
    return Decimal(str(value))


def _round(value: Decimal, places: Decimal = TWO_DP) -> Decimal:
    return value.quantize(places, rounding=ROUND_HALF_UP)


def calc_ctr(clicks: int | None, impressions: int | None) -> Decimal:
    """Click-through rate percentage: clicks / impressions * 100."""
    c = _to_decimal(clicks)
    i = _to_decimal(impressions)
    if i <= ZERO:
        return ZERO.quantize(TWO_DP)
    return _round((c / i) * HUNDRED, TWO_DP)


def calc_cpc(cost: Decimal | int | float | None, clicks: int | None) -> Decimal:
    """Cost per click: cost / clicks."""
    spend = _to_decimal(cost)
    c = _to_decimal(clicks)
    if c <= ZERO:
        return ZERO.quantize(TWO_DP)
    return _round(spend / c, TWO_DP)


def calc_cpm(cost: Decimal | int | float | None, impressions: int | None) -> Decimal:
    """Cost per mille (thousand impressions): cost / impressions * 1000."""
    spend = _to_decimal(cost)
    i = _to_decimal(impressions)
    if i <= ZERO:
        return ZERO.quantize(TWO_DP)
    return _round((spend / i) * THOUSAND, TWO_DP)


def calc_conversion_rate(
    conversions: Decimal | int | float | None,
    clicks: int | None,
) -> Decimal:
    """Conversion rate percentage: conversions / clicks * 100."""
    conv = _to_decimal(conversions)
    c = _to_decimal(clicks)
    if c <= ZERO:
        return ZERO.quantize(TWO_DP)
    return _round((conv / c) * HUNDRED, TWO_DP)


def calc_cpa(
    cost: Decimal | int | float | None,
    conversions: Decimal | int | float | None,
) -> Decimal:
    """Cost per acquisition: cost / conversions."""
    spend = _to_decimal(cost)
    conv = _to_decimal(conversions)
    if conv <= ZERO:
        return ZERO.quantize(TWO_DP)
    return _round(spend / conv, TWO_DP)


def calc_roas(
    conversion_value: Decimal | int | float | None,
    cost: Decimal | int | float | None,
) -> Decimal:
    """Return on ad spend ratio: conversion_value / cost."""
    rev = _to_decimal(conversion_value)
    spend = _to_decimal(cost)
    if spend <= ZERO:
        return ZERO.quantize(TWO_DP)
    return _round(rev / spend, TWO_DP)


def calc_pct_delta(
    current: Decimal | int | float | None,
    previous: Decimal | int | float | None,
) -> Decimal | None:
    """Relative percentage change from previous to current."""
    curr = _to_decimal(current)
    prev = _to_decimal(previous)
    if prev == ZERO:
        return None if curr == ZERO else Decimal("100.00")
    return _round(((curr - prev) / prev) * HUNDRED, TWO_DP)


def assert_single_currency(currencies: Iterable[str | None]) -> str:
    """Ensure financial rows share a single ISO-4217 currency code."""
    seen = {c.upper() for c in currencies if c}
    if len(seen) > 1:
        raise CurrencyMismatchError(
            f"Cannot aggregate metrics across mixed currencies: {sorted(seen)}"
        )
    return next(iter(seen), "USD")


@dataclass(frozen=True)
class ComputedMetrics:
    impressions: int
    clicks: int
    cost: Decimal
    conversions: Decimal
    conversion_value: Decimal
    currency: str
    ctr: Decimal
    cpc: Decimal
    cpm: Decimal
    conversion_rate: Decimal
    cpa: Decimal
    roas: Decimal


def aggregate_metrics(rows: Sequence[dict]) -> ComputedMetrics:
    """Aggregate atomic daily metric dicts and compute all derived KPIs."""
    if not rows:
        z = ZERO.quantize(TWO_DP)
        return ComputedMetrics(
            impressions=0,
            clicks=0,
            cost=z,
            conversions=z,
            conversion_value=z,
            currency="USD",
            ctr=z,
            cpc=z,
            cpm=z,
            conversion_rate=z,
            cpa=z,
            roas=z,
        )

    currency = assert_single_currency(r.get("currency") for r in rows)
    impressions = sum(int(r.get("impressions") or 0) for r in rows)
    clicks = sum(int(r.get("clicks") or 0) for r in rows)
    cost = _round(sum((_to_decimal(r.get("cost")) for r in rows), ZERO), TWO_DP)
    conversions = _round(sum((_to_decimal(r.get("conversions")) for r in rows), ZERO), TWO_DP)
    conversion_value = _round(
        sum((_to_decimal(r.get("conversion_value")) for r in rows), ZERO),
        TWO_DP,
    )

    return ComputedMetrics(
        impressions=impressions,
        clicks=clicks,
        cost=cost,
        conversions=conversions,
        conversion_value=conversion_value,
        currency=currency,
        ctr=calc_ctr(clicks, impressions),
        cpc=calc_cpc(cost, clicks),
        cpm=calc_cpm(cost, impressions),
        conversion_rate=calc_conversion_rate(conversions, clicks),
        cpa=calc_cpa(cost, conversions),
        roas=calc_roas(conversion_value, cost),
    )
