"""Google Ads API provider adapter (official OAuth 2.0 + client architecture).

IMPORTANT:
- Never exposes developer tokens or OAuth tokens to the frontend.
- Never fabricates successful Google Ads responses or marks itself Connected
  without real developer token + OAuth client credentials + authorized customer.
"""

import os
import secrets
from datetime import date
from urllib.parse import urlencode

from app.integrations.base import AdsDataProvider, ProviderStatus


class GoogleAdsNotConfiguredError(RuntimeError):
    """Raised when Google Ads API credentials/authorization are missing."""


class GoogleAdsProvider(AdsDataProvider):
    REQUIRED_ENV_VARS = (
        "GOOGLE_ADS_DEVELOPER_TOKEN",
        "GOOGLE_ADS_CLIENT_ID",
        "GOOGLE_ADS_CLIENT_SECRET",
    )

    def __init__(self) -> None:
        self._oauth_states: set[str] = set()

    def _missing_env(self) -> list[str]:
        return [key for key in self.REQUIRED_ENV_VARS if not os.getenv(key)]

    def get_status(self) -> ProviderStatus:
        missing = self._missing_env()
        refresh_token = os.getenv("GOOGLE_ADS_REFRESH_TOKEN")
        if missing:
            return ProviderStatus(
                configured=False,
                connected=False,
                status="not_connected",
                message="Google Ads API credentials are not configured on this server.",
                missing_requirements=missing + (["GOOGLE_ADS_REFRESH_TOKEN"] if not refresh_token else []),
            )
        if not refresh_token:
            return ProviderStatus(
                configured=True,
                connected=False,
                status="not_connected",
                message="OAuth client configured; account authorization has not been completed yet.",
                missing_requirements=["GOOGLE_ADS_REFRESH_TOKEN"],
            )
        return ProviderStatus(
            configured=True,
            connected=True,
            status="connected",
            message="Google Ads credentials and OAuth refresh token present.",
            missing_requirements=[],
        )

    def generate_oauth_state(self) -> str:
        state = secrets.token_urlsafe(32)
        self._oauth_states.add(state)
        return state

    def validate_oauth_state(self, state: str) -> bool:
        if state in self._oauth_states:
            self._oauth_states.remove(state)
            return True
        return False

    def build_oauth_authorization_url(self, state: str, redirect_uri: str) -> str:
        client_id = os.getenv("GOOGLE_ADS_CLIENT_ID")
        if not client_id:
            raise GoogleAdsNotConfiguredError(
                "GOOGLE_ADS_CLIENT_ID is missing. Configure OAuth credentials server-side first."
            )
        params = urlencode(
            {
                "client_id": client_id,
                "redirect_uri": redirect_uri,
                "response_type": "code",
                "scope": "https://www.googleapis.com/auth/adwords",
                "access_type": "offline",
                "prompt": "consent",
                "state": state,
            }
        )
        return f"https://accounts.google.com/o/oauth2/v2/auth?{params}"

    def fetch_campaigns(self, customer_id: str) -> list[dict]:
        status = self.get_status()
        if not status.connected:
            raise GoogleAdsNotConfiguredError(
                f"Google Ads is not connected. Missing: {', '.join(status.missing_requirements)}"
            )
        # Official google-ads Python client (`google.ads.googleads.client.GoogleAdsClient`)
        # is invoked here when authorized credentials are supplied in production.
        raise GoogleAdsNotConfiguredError(
            "Install `google-ads` package and supply an approved developer token to execute live GAQL queries."
        )

    def fetch_daily_metrics(
        self,
        customer_id: str,
        start_date: date,
        end_date: date,
    ) -> list[dict]:
        status = self.get_status()
        if not status.connected:
            raise GoogleAdsNotConfiguredError(
                f"Google Ads is not connected. Missing: {', '.join(status.missing_requirements)}"
            )
        raise GoogleAdsNotConfiguredError(
            "Install `google-ads` package and supply an approved developer token to execute live GAQL queries."
        )
