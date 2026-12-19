# Anomaly Detection Methodology

AdScope uses a deterministic, rule-based statistical detector (`backend/app/services/anomaly_service.py`). It compares a **recent 7-day window** against a **21-day rolling baseline** (requiring at least 7 baseline days and 3 recent days so insufficient history never produces fabricated alerts).

| Rule | Metric | Default Threshold | Severity |
| --- | --- | --- | --- |
| `spend_spike` | Daily average cost | `>= +30%` | Warning (`>= +60%` Critical) |
| `ctr_drop` | CTR (%) | `<= -20%` | Warning |
| `cpc_spike` | CPC | `>= +25%` | Warning |
| `conversion_drop` | Daily average conversions | `<= -25%` | Warning (`<= -45%` Critical) |
| `cpa_spike` | CPA | `>= +25%` | Warning (`>= +50%` Critical) |
| `spend_no_conversions` | Cost with 0 conversions | `>= 250.00` | Critical |
| `impression_fluctuation` | Daily average impressions | `abs >= 35%` | Info |
| `conversion_value_swing` | Daily average conversion value | `abs >= 30%` | Positive / Warning |

Missing days are **never** treated as zeros, and evidence explicitly notes that statistical correlation does not prove causation.
