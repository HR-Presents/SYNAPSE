from typing import Literal

from pydantic import Field

from app.schemas.learning import APIModel


class GenerationMetadata(APIModel):
    provider: Literal["ollama"] = "ollama"
    model: str
    latency_ms: int = Field(ge=0)
    prompt_tokens: int = Field(default=0, ge=0)
    generated_tokens: int = Field(default=0, ge=0)
    done_reason: str


class TutorContent(APIModel):
    explanation: str = Field(min_length=20, max_length=2500)
    key_points: list[str] = Field(min_length=2, max_length=5)
    example: str = Field(min_length=10, max_length=1500)
    practice_question: str = Field(min_length=10, max_length=500)
    hint: str = Field(min_length=5, max_length=500)
