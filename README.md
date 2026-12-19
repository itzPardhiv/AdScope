# AdScope
### Advertising Intelligence. Without the Noise.

**A full-stack advertising campaign analytics and intelligence platform built with React, TypeScript, Python, FastAPI, and SQLAlchemy.**

AdScope helps marketing teams understand campaign performance through centralized analytics, campaign comparisons, CSV-based data ingestion, rule-based anomaly detection, and exportable performance reports.

It is designed to turn raw advertising performance data into structured, interpretable insights—without hiding the underlying calculations.

---

## Project Overview

Advertising campaigns generate large amounts of performance data across platforms. Understanding that data requires more than displaying metrics: it requires reliable ingestion, consistent calculations, meaningful comparisons, and ways to identify unusual performance changes.

AdScope brings these capabilities together in one analytics workspace.

The platform provides:

- Campaign performance monitoring.
- KPI calculations and trend analysis.
- Multi-campaign comparison.
- CSV ingestion, column mapping, and validation.
- Rule-based anomaly detection.
- PDF and CSV report generation.
- Google Ads integration architecture.
- RESTful APIs backed by a relational database.

**Project type:** Full-stack SaaS analytics application  
**Status:** Feature-complete portfolio release; deployment and infrastructure verification remain outstanding.  
**Architecture:** Single-workspace application  
**Data:** Clearly identified synthetic DEMO data and user-imported campaign data.

---

## Core Capabilities

### 1. Advertising Performance Analytics

Analyze campaign performance through calculated advertising KPIs, historical trends, and campaign-level breakdowns.

Metrics include:

- Impressions
- Clicks
- Click-through rate (CTR)
- Advertising cost
- Cost per click (CPC)
- Cost per thousand impressions (CPM)
- Conversions
- Conversion rate
- Cost per acquisition (CPA)
- Conversion value
- Return on ad spend (ROAS)

The analytics engine uses decimal-based financial calculations, handles zero denominators and missing values, and prevents invalid comparisons across different currencies.

### 2. Campaign Comparison

Compare between two and five campaigns using a consistent set of performance metrics.

Features include:

- Side-by-side campaign comparisons.
- Metric-level differences.
- Percentage changes.
- Objective-specific performance leaders.
- Multiple performance dimensions.

AdScope deliberately avoids declaring one campaign the universal winner. The strongest campaign depends on the advertising objective and the metric being evaluated.

### 3. CSV Data Import Pipeline

Import campaign performance data through a structured ingestion workflow.

**Import lifecycle:**

1. Upload a CSV file.
2. Map source columns to AdScope's canonical schema.
3. Preview the mapped data.
4. Validate records.
5. Review row-level errors.
6. Confirm and persist valid data.
7. Inspect imported performance in analytics.

The pipeline includes:

- Alternative column-header recognition.
- Manual column mapping.
- Data type and date validation.
- Duplicate detection.
- Invalid metric detection.
- File size and row limits.
- Import provenance.
- Error reporting and downloadable error CSVs.
- Transaction-aware persistence.

### 4. Rule-Based Anomaly Detection

Identify unusual campaign performance changes using explainable statistical rules.

Implemented detection rules:

| Rule | Purpose |
|---|---|
| Spend spike | Detect unusually high advertising spend |
| CTR drop | Identify declining click-through rates |
| CPC spike | Detect increasing cost per click |
| Conversion drop | Identify declining conversions |
| CPA spike | Detect increasing acquisition costs |
| Spend without conversions | Highlight spending without recorded conversions |
| Impression fluctuation | Identify unusual impression changes |
| Conversion value swing | Detect significant conversion-value changes |

The detection engine compares a rolling 21-day baseline with a 7-day observation window.

Each insight includes supporting evidence and an investigation suggestion. The system distinguishes correlation from causation rather than presenting anomalies as proven explanations.

Insight statuses include:

- Open
- Acknowledged
- Dismissed
- Resolved

### 5. Reporting and Export

Generate downloadable performance reports from backend analytics calculations.

Supported formats:

- PDF reports generated with ReportLab.
- CSV exports with spreadsheet formula-injection safeguards.

Reports are generated using the same underlying metric calculations as the analytics API.

### 6. Google Ads Integration Architecture

AdScope includes a provider abstraction and Google Ads OAuth integration foundation.

Implemented capabilities include:

- OAuth 2.0 state validation.
- Server-side credential handling.
- Integration status management.
- Explicit handling of missing credentials.
- A truthful `not_connected` state when authorization is unavailable.

**Integration status:** The application has not yet been verified against a live authorized Google Ads account. Developer token and OAuth credentials are still required.

---

## Technical Architecture

AdScope follows a modular full-stack architecture, separating the presentation layer, API layer, business logic, analytics engines, and persistence layer.

```mermaid
flowchart TD
    A[React + TypeScript Frontend]
    B[FastAPI REST API]
    C[Application Services]
    D[Analytics & Anomaly Engines]
    E[CSV Import Pipeline]
    F[Report Generation]
    G[SQLAlchemy ORM]
    H[(Relational Database)]
    I[Google Ads Provider Layer]

    A --> B
    B --> C
    C --> D
    C --> E
    C --> F
    C --> I
    C --> G
    G --> H
```

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Data fetching | TanStack Query |
| Visualization | Recharts |
| Backend | Python 3.11, FastAPI |
| API schemas | Pydantic v2 |
| ORM | SQLAlchemy 2.0 |
| Database migrations | Alembic |
| Data processing | Pandas, NumPy |
| Reporting | ReportLab |
| Testing | Pytest, HTTPX |
| Infrastructure | Docker, Docker Compose |
| CI | GitHub Actions |

---

## Engineering Highlights

This project emphasizes engineering decisions beyond simply implementing dashboard components.

- **Financial precision:** Decimal-based calculations for advertising cost and revenue metrics.
- **Data integrity:** Validation, duplicate detection, import provenance, and transaction-aware persistence.
- **Explainability:** Rule-based anomaly detection with explicit baselines and supporting evidence.
- **Currency correctness:** Mixed-currency comparisons are rejected rather than silently combined.
- **API architecture:** Versioned REST endpoints and modular service boundaries.
- **Security hygiene:** Upload restrictions, filename sanitization, CSV formula-injection protection, and OAuth state validation.
- **Idempotency:** Repeatable demo seeding and protected import confirmation workflows.
- **Testability:** Backend tests covering APIs, metrics, imports, models, and release modules.

---

## Verification Results

The following results were recorded during the final release verification pass.

| Verification | Result |
|---|---|
| Backend automated tests | 31 passed |
| Frontend TypeScript check | Passed |
| Frontend production build | Passed |
| End-to-end user journeys | 8/8 passed |
| Live API health check | Passed |
| Database connectivity in tested environment | Passed (SQLite local) |
| CSV import workflow | Passed |
| Invalid CSV validation | Passed |
| Campaign comparison | Passed |
| Anomaly detection and status persistence | Passed |
| PDF and CSV report downloads | Passed |
| Google Ads connection-state handling | Passed (`not_connected`) |

### Demonstrated test data

The verified DEMO environment contains:

- 12 campaigns.
- 95 days of seeded campaign metrics.
- 1,140 seeded daily metric records.
- A 30-day dashboard summary.
- 9 anomalies detected in the seeded DEMO data.

Example recorded dashboard results:

| Metric | Value |
|---|---:|
| Advertising cost | $471,132.80 |
| ROAS | 3.66x |
| Campaigns | 12 |
| Trend points | 30 |

These figures are synthetic demonstration data, not live advertising account results.

---

## API Overview

The backend exposes versioned REST APIs under `/api/v1`.

| Resource | Purpose |
|---|---|
| `/health` | Application and database health |
| `/dashboard` | Dashboard summaries and trends |
| `/campaigns` | Campaign retrieval and management |
| `/analytics` | Advertising performance analytics |
| `/compare` | Campaign comparisons |
| `/imports` | CSV ingestion and validation |
| `/insights` | Anomaly detection and insight management |
| `/reports` | Report creation and downloads |
| `/integrations` | External integration management |

Interactive API documentation is available through FastAPI's Swagger UI at `/docs` when the backend is running.

---

## Local Development

### Prerequisites

- Python 3.11 or compatible project-supported version.
- Node.js and npm.
- Git.
- Docker Desktop for the intended PostgreSQL environment.

### 1. Clone the repository

```bash
git clone https://github.com/itzPardhiv/AdScope.git
cd AdScope
```

### 2. Configure environment variables

Copy the example environment file:

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

Configure the required database and application settings in `.env`.

Never commit actual credentials or secrets.

### 3. Start the database and application

The repository includes Docker Compose configuration for the intended containerized environment.

```bash
docker compose up --build
```

Apply database migrations and seed demo data using the project's configured backend commands.

### 4. Start the backend and frontend locally (without Docker)

**Backend (PowerShell):**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DATABASE_URL = "sqlite:///./adscope_dev.db"
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.database.seed
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Frontend (new terminal, project root):**

```bash
npm install
npm run dev
```

### 5. Run backend tests

```bash
cd backend
pytest -v
```

### 6. Build the frontend

From the project root:

```bash
npm run build
```

**Note:** Docker/PostgreSQL execution has not yet been verified on the development host. Verify the container startup on a Docker-enabled host before production deployment.

---

## Project Structure

```text
AdScope/
├── backend/
│   ├── app/
│   │   ├── analytics/
│   │   ├── api/
│   │   │   └── v1/
│   │   ├── core/
│   │   ├── database/
│   │   ├── imports/
│   │   ├── integrations/
│   │   ├── models/
│   │   ├── reports/
│   │   ├── schemas/
│   │   └── services/
│   ├── samples/
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
├── docs/
│   ├── architecture.md
│   ├── anomaly-detection.md
│   ├── google-ads-integration.md
│   ├── project-audit.md
│   ├── project-completion.md
│   └── security.md
├── src/
│   ├── components/
│   ├── design-system/
│   ├── lib/
│   ├── pages/
│   └── types/
├── .github/
│   └── workflows/
│       └── ci.yml
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Dockerfile.frontend
├── LICENSE
└── README.md
```

---

## Known Limitations

AdScope is a portfolio-oriented single-workspace application. Its current scope and verification boundaries are intentional and documented.

| Area | Current status |
|---|---|
| Multi-user authentication | Not implemented |
| Role-based access control | Not implemented |
| Live Google Ads authorization | Pending credentials and verification |
| PostgreSQL 16 runtime | Not verified in the development environment |
| Automated frontend component tests | Not implemented |
| Browser screenshot QA | Blocked during the recorded verification pass |

Backend verification was performed against SQLite on the development host. PostgreSQL 16 is the intended database environment, but Docker-based integration verification remains outstanding.

These limitations are documented rather than represented as completed capabilities.

---

## Documentation

Further engineering details are available in the `docs/` directory:

- [Architecture](docs/architecture.md)
- [Anomaly Detection](docs/anomaly-detection.md)
- [Google Ads Integration](docs/google-ads-integration.md)
- [Security](docs/security.md)
- [Project Audit](docs/project-audit.md)
- [Project Completion](docs/project-completion.md)

---

## Roadmap

- [ ] Verify PostgreSQL 16 through Docker Compose.
- [ ] Complete browser-based visual QA and capture screenshots.
- [ ] Add frontend component and interaction tests.
- [ ] Configure and verify a live Google Ads account integration.
- [ ] Prepare a hosted demonstration environment.
- [ ] Evaluate authentication and multi-user workspace support.

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

**AdScope — Advertising Intelligence. Without the Noise.**
