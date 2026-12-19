"""Provider abstraction for external advertising platforms."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class ProviderStatus:
    configured: bool
    connected: bool
    status: str  # "not_connected" | "connected" | "error"
    message: str
    missing_requirements: list[str]


class AdsDataProvider(ABC):
    @abstractmethod
    def get_status(self) -> ProviderStatus:
        """Return truthful connection and authorization status."""

    @abstractmethod
    def build_oauth_authorization_url(self, state: str, redirect_uri: str) -> str:
        """Generate an OAuth 2.0 authorization URL with CSRF state parameter."""

    @abstractmethod
    def fetch_campaigns(self, customer_id: str) -> list[dict]:
        """Fetch campaigns for an authorized customer account."""

    @abstractmethod
    def fetch_daily_metrics(
        self,
        customer_id: str,
        start_date: date,
        end_date: date,
    ) -> list[dict]:
        """Fetch date-filtered performance metrics."""
