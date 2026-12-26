from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configurações tipadas carregadas a partir das variáveis de ambiente (.env)."""

    PROJECT_NAME: str = "Jaleco Digital API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"

    ENVIRONMENT: str = "development"
    DATABASE_URL: str
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    RESET_PASSWORD_TOKEN_EXPIRE_MINUTES: int = 15
    GOOGLE_CLIENT_ID: str = ""
    SENTRY_DSN: str = ""
    ENABLE_DOCS: bool = True
    ALLOWED_ORIGINS: str = ""

    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:8081",
        "http://localhost:19006",
        "http://127.0.0.1:8081",
        "http://127.0.0.1:19006",
    ]

    def get_cors_origins(self) -> list[str]:
        """Retorna origens permitidas combinando ALLOWED_ORIGINS (CSV) e CORS_ORIGINS."""
        if self.ENVIRONMENT == "development":
            return ["*"]
        if self.ALLOWED_ORIGINS.strip():
            return [
                origin.strip()
                for origin in self.ALLOWED_ORIGINS.split(",")
                if origin.strip()
            ]
        return self.CORS_ORIGINS

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Retorna instância cacheada das configurações da aplicação."""
    return Settings()


settings = get_settings()
