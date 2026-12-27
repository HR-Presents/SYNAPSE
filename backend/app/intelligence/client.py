import httpx

from app.core.config import get_settings
from app.schemas.health import IntelligenceHealthResponse


class OllamaClient:
    async def health(self) -> IntelligenceHealthResponse:
        settings = get_settings()

        try:
            async with httpx.AsyncClient(
                timeout=5.0, trust_env=False, follow_redirects=False
            ) as client:
                response = await client.get(
                    f"{settings.ollama_url.rstrip('/')}/api/tags"
                )
                response.raise_for_status()

                payload = response.json()
                if not isinstance(payload, dict):
                    raise ValueError("Invalid model catalog")
                entries = payload.get("models")
                if not isinstance(entries, list):
                    raise ValueError("Invalid model list")
                models = [item["name"] for item in entries]
                if not all(isinstance(name, str) for name in models):
                    raise ValueError("Invalid model name")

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
