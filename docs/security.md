# Security & Data Integrity Review

## Controls Implemented

- **SQL injection protection**: All database access uses SQLAlchemy 2.0 parameterized ORM statements.
- **File upload hardening**: 10 MB size cap, 50,000-row cap, null-byte binary rejection, UTF-8 decoding enforcement, and path-traversal filename sanitization (`sanitize_filename`).
- **CSV formula injection protection**: Exported CSV error reports and analytics reports prefix leading `=`, `+`, `-`, `@`, `\t`, `\r` characters with a single quote (`neutralize_csv_cell`).
- **Transactional imports & idempotency**: Validation preview never mutates `daily_campaign_metrics`. Confirmation revalidates from disk inside a transaction and rejects duplicate confirms idempotently.
- **OAuth & secrets hygiene**: Developer tokens and refresh tokens are never exposed to React; CSRF `state` tokens are generated via `secrets.token_urlsafe(32)` and invalidated on use. `.gitignore` excludes `.env`, `*.db`, and `backend/uploads/*.csv`.

## Known Limitations

- **Single-tenant mode**: Multi-user authentication and tenant isolation (RBAC / JWT / row-level security) are **not** yet implemented. Do not deploy directly for multiple independent external customers without adding auth.
- **In-memory OAuth state store**: `GoogleAdsProvider._oauth_states` is process-local; use Redis or a database table for multi-worker production deployments.
