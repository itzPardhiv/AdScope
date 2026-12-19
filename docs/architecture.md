# AdScope Architecture

AdScope separates presentation, API transport, domain services, analytics math, and persistence into independent layers.

```mermaid
flowchart LR
  UI["React + TypeScript + TanStack Query"] -->|/api/v1| API["FastAPI v1 Routers"]
  API --> SVC["Services (Campaign, Analytics, Anomaly, Import)"]
  SVC --> MATH["Decimal Metrics Engine"]
  SVC --> REPO["SQLAlchemy 2.0 Repositories"]
  REPO --> DB[("PostgreSQL 16 / SQLite dev")]
  API --> REP["Report Generator (CSV & ReportLab PDF)"]
  API --> INT["Google Ads Provider Abstraction"]
```

## Key Principles

- **Atomic persistence, computed KPIs**: `daily_campaign_metrics` stores only raw counts and amounts (`impressions`, `clicks`, `cost`, `conversions`, `conversion_value`). Derived ratios (`CTR`, `CPC`, `CPM`, `CVR`, `CPA`, `ROAS`) are computed on read in `Decimal` precision.
- **Explicit data provenance**: Every record carries `data_source` (`DEMO`, `CSV_IMPORT`, `MANUAL`, or provider name) and CSV rows link to `import_id`.
- **Zero-trust CSV ingestion**: Uploads are size-capped, sanitized, sniffed, mapped with ambiguity warnings, validated without mutating metrics, and revalidated transactionally on confirmation.
- **Truthful integrations**: External providers never report `connected` without real server-side credentials and OAuth authorization.
