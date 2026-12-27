from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["healthy"]
    service: str
    version: str
    developer: str
    environment: str


class IntelligenceHealthResponse(BaseModel):
    status: Literal["available", "degraded", "unavailable"]
    provider: str
    model: str
    model_available: bool
    available_models: list[str]
