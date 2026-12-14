import httpx

from app.core.config import get_settings
from app.schemas.health import IntelligenceHealthResponse


class OllamaClient:
    async def health(self) -> IntelligenceHealthResponse:
        settings = get_settings()

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{settings.ollama_url}/api/tags")
                response.raise_for_status()

                models = [item["name"] for item in response.json().get("models", [])]

                available = settings.ollama_model in models

                return IntelligenceHealthResponse(
                    status="available" if available else "degraded",
                    provider="ollama",
                    model=settings.ollama_model,
                    model_available=available,
                    available_models=models,
                )

        except (httpx.HTTPError, ValueError, KeyError, TypeError):
            return IntelligenceHealthResponse(
                status="unavailable",
                provider="ollama",
                model=settings.ollama_model,
                model_available=False,
                available_models=[],
            )
