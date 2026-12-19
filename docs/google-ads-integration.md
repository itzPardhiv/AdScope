# Google Ads API Integration

AdScope includes a server-side provider abstraction (`backend/app/integrations/base.py`, `backend/app/integrations/google_ads.py`).

## Required Environment Variables (Server-Side Only)

- `GOOGLE_ADS_DEVELOPER_TOKEN` — approved Google Ads API developer token
- `GOOGLE_ADS_CLIENT_ID` — Google Cloud OAuth 2.0 client ID
- `GOOGLE_ADS_CLIENT_SECRET` — Google Cloud OAuth 2.0 client secret
- `GOOGLE_ADS_REFRESH_TOKEN` — refresh token obtained after OAuth consent

## Current Status

When credentials are absent, `GET /api/v1/integrations` truthfully reports `status: "not_connected"` and lists the exact missing environment variables. OAuth start and manual sync endpoints return HTTP `503` rather than fabricating responses.

## Security Rules

- Never store or expose developer tokens, client secrets, or refresh tokens in `src/` or browser storage.
- Never commit `.env` files to Git.
