from fastapi import APIRouter

from app.core.config import get_settings
from app.intelligence.client import OllamaClient
from app.schemas.health import (
    HealthResponse,
    IntelligenceHealthResponse,
)

router = APIRouter(tags=["System"])


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    settings = get_settings()

    return HealthResponse(
        status="healthy",
        service=settings.app_name,
        version=settings.app_version,
        developer=settings.developer,
        environment=settings.environment,
    )


@router.get(
    "/health/intelligence",
    response_model=IntelligenceHealthResponse,
)
async def intelligence_health() -> IntelligenceHealthResponse:
    return await OllamaClient().health()
