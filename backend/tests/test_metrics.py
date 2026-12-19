from decimal import Decimal
import pytest

from app.analytics.metrics import (
    CurrencyMismatchError,
    aggregate_metrics,
    calc_conversion_rate,
    calc_cpa,
    calc_cpc,
    calc_cpm,
    calc_ctr,
    calc_pct_delta,
    calc_roas,
)


def test_ctr_standard_and_zero_denominator() -> None:
    assert calc_ctr(250, 10000) == Decimal("2.50")
    assert calc_ctr(0, 0) == Decimal("0.00")
    assert calc_ctr(None, None) == Decimal("0.00")


def test_cpc_standard_and_zero_clicks() -> None:
    assert calc_cpc(Decimal("125.00"), 100) == Decimal("1.25")
    assert calc_cpc(Decimal("50.00"), 0) == Decimal("0.00")
    assert calc_cpc(None, 50) == Decimal("0.00")


def test_cpm_standard_and_zero_impressions() -> None:
    assert calc_cpm(Decimal("250.00"), 20000) == Decimal("12.50")
    assert calc_cpm(Decimal("250.00"), 0) == Decimal("0.00")


def test_conversion_rate_standard_and_zero_clicks() -> None:
    assert calc_conversion_rate(Decimal("15"), 300) == Decimal("5.00")
    assert calc_conversion_rate(Decimal("15"), 0) == Decimal("0.00")


def test_cpa_standard_and_zero_conversions() -> None:
    assert calc_cpa(Decimal("500.00"), Decimal("20")) == Decimal("25.00")
    assert calc_cpa(Decimal("500.00"), Decimal("0")) == Decimal("0.00")


def test_roas_standard_and_zero_cost() -> None:
    assert calc_roas(Decimal("1920.00"), Decimal("500.00")) == Decimal("3.84")
    assert calc_roas(Decimal("100.00"), Decimal("0.00")) == Decimal("0.00")


def test_pct_delta_edge_cases() -> None:
    assert calc_pct_delta(Decimal("110"), Decimal("100")) == Decimal("10.00")
    assert calc_pct_delta(Decimal("80"), Decimal("100")) == Decimal("-20.00")
    assert calc_pct_delta(Decimal("0"), Decimal("0")) is None
    assert calc_pct_delta(Decimal("50"), Decimal("0")) == Decimal("100.00")


def test_aggregate_metrics_computes_all_kpis() -> None:
    rows = [
        {
            "impressions": 10000,
            "clicks": 200,
            "cost": Decimal("300.00"),
            "conversions": Decimal("10"),
            "conversion_value": Decimal("1200.00"),
            "currency": "USD",
        },
        {
            "impressions": 10000,
            "clicks": 300,
            "cost": Decimal("200.00"),
            "conversions": Decimal("15"),
            "conversion_value": Decimal("800.00"),
            "currency": "USD",
        },
    ]
    agg = aggregate_metrics(rows)
    assert agg.impressions == 20000
    assert agg.clicks == 500
    assert agg.cost == Decimal("500.00")
    assert agg.conversions == Decimal("25.00")
    assert agg.conversion_value == Decimal("2000.00")
    assert agg.ctr == Decimal("2.50")
    assert agg.cpc == Decimal("1.00")
    assert agg.cpm == Decimal("25.00")
    assert agg.conversion_rate == Decimal("5.00")
    assert agg.cpa == Decimal("20.00")
    assert agg.roas == Decimal("4.00")


def test_aggregate_metrics_rejects_mixed_currencies() -> None:
    rows = [
        {"impressions": 100, "clicks": 10, "cost": Decimal("10"), "conversions": Decimal("1"), "conversion_value": Decimal("30"), "currency": "USD"},
        {"impressions": 100, "clicks": 10, "cost": Decimal("10"), "conversions": Decimal("1"), "conversion_value": Decimal("30"), "currency": "EUR"},
    ]
    with pytest.raises(CurrencyMismatchError):
        aggregate_metrics(rows)
