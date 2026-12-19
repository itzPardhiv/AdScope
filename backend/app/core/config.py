from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "AdScope API"
    app_version: str = "0.3.0"
    api_v1_prefix: str = "/api/v1"
    environment: str = "development"
    debug: bool = False

    # PostgreSQL default for Docker/production; override with sqlite:///./adscope_dev.db for local dev without Postgres
    database_url: str = "postgresql+psycopg://adscope:adscope_dev_password@localhost:5432/adscope"

    cors_origins: str = "http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:3000"

    default_currency: str = "USD"
    demo_mode: bool = True

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
