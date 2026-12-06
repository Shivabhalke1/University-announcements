from functools import lru_cache
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "NOIR University Announcement Summarizer API"
    app_version: str = "1.0.0"
    app_env: str = "development"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/noir_announcements"

    llm_provider: str = "gemini"
    llm_api_key: str = ""
    llm_model: str = "gemini-3.5-flash-lite"
    llm_base_url: str = ""

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    admin_api_key: str = ""
    jwt_secret_key: str = "dev-insecure-jwt-secret-change-in-production"
    jwt_expire_minutes: int = 10080
    cors_origins: str = "http://localhost:3000"
    frontend_url: str = "http://localhost:3000"

    microsoft_client_id: str = ""
    microsoft_client_secret: str = ""
    microsoft_tenant_id: str = "common"
    microsoft_redirect_uri: str = "http://localhost:8000/api/v1/auth/microsoft/callback"

    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/v1/auth/google/callback"

    superadmin_email: str = ""
    superadmin_password: str = ""
    max_upload_size_mb: int = 10

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("database_url", mode="after")
    @classmethod
    def normalize_postgres_driver(cls, value: str) -> str:
        """Normalize postgres:// or postgresql:// URLs to use psycopg v3."""
        if value.startswith("postgres://"):
            return "postgresql+psycopg://" + value[len("postgres://") :]
        if value.startswith("postgresql://"):
            return "postgresql+psycopg://" + value[len("postgresql://") :]
        return value

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def has_any_llm_key(self) -> bool:
        return bool(self.llm_api_key or self.gemini_api_key or self.openai_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
