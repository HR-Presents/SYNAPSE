import asyncio
import time
from typing import TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from app.core.config import get_settings
from app.schemas.intelligence import GenerationMetadata

T = TypeVar("T", bound=BaseModel)


class GenerationError(RuntimeError):
    pass


class InferenceUnavailable(GenerationError):
    pass


class InvalidGeneration(GenerationError):
    pass


class StructuredInferenceClient:
    def __init__(
        self,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        settings = get_settings()

        self.base_url = settings.ollama_url.rstrip("/")
        self.model = settings.ollama_model
        self.timeout = settings.ollama_timeout
        self.transport = transport

    async def generate(
        self,
        prompt: str,
        schema: type[T],
        *,
        study_mode: bool = False,
    ) -> tuple[T, GenerationMetadata]:
        if not prompt.strip():
            raise ValueError("Generation prompt cannot be empty.")

        prompt_limit = 18000 if study_mode else 12000
        if len(prompt) > prompt_limit:
            raise ValueError("Generation prompt exceeds size limit.")

        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "think": False,
            "format": schema.model_json_schema(),
            "keep_alive": "5m",
            "options": {
                "temperature": 0.2 if study_mode else 0,
                "presence_penalty": 0,
                "top_k": 20,
                "top_p": 0.9,
                "num_ctx": 8192 if study_mode else 4096,
                "num_predict": 1536 if study_mode else 768,
            },
        }

        started = time.perf_counter()

        try:
            async with asyncio.timeout(self.timeout):
                async with httpx.AsyncClient(
                    timeout=self.timeout,
                    transport=self.transport,
                    follow_redirects=False,
                    trust_env=False,
                ) as client:
                    response = await client.post(
                        f"{self.base_url}/api/generate",
                        json=payload,
                    )

                    response.raise_for_status()

        except (httpx.HTTPError, TimeoutError) as error:
            raise InferenceUnavailable(
                "Local inference service unavailable."
            ) from error

        elapsed = round((time.perf_counter() - started) * 1000)

        try:
            result = response.json()

            if not isinstance(result, dict):
                raise InvalidGeneration("Invalid inference response.")

            if result.get("done") is not True:
                raise InvalidGeneration("Incomplete inference response.")

            if result.get("done_reason") != "stop":
                raise InvalidGeneration("Generation did not finish normally.")

            if result.get("model") != self.model:
                raise InvalidGeneration("Unexpected inference model.")

            raw = result.get("response")

            if not isinstance(raw, str) or not raw.strip():
                raise InvalidGeneration("Empty inference output.")

            if len(raw) > 20000:
                raise InvalidGeneration("Inference output exceeds size limit.")

            content = schema.model_validate_json(
                raw,
                strict=True,
            )

            metadata = GenerationMetadata(
                model=self.model,
                latency_ms=elapsed,
                prompt_tokens=result.get("prompt_eval_count", 0),
                generated_tokens=result.get("eval_count", 0),
                done_reason="stop",
            )

        except (ValueError, TypeError, ValidationError) as error:
            raise InvalidGeneration(
                "Structured inference validation failed."
            ) from error

        return content, metadata
