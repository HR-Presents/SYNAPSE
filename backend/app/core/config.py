from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "SYNAPSE"
    app_version: str = "0.1.0"
    developer: str = "HR-Presents"
    environment: str = "development"

    api_prefix: str = "/api/v1"

    database_url: str = "sqlite+aiosqlite:///./data/synapse.db"

    ollama_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "qwen3.5:4b"
    ollama_timeout: float = 60.0
    personalized_tutor_enabled: bool = False

    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    model_config = SettingsConfigDict(
        env_prefix="SYNAPSE_",
        env_file=".env",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
