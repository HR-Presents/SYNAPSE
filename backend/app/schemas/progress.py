from typing import Literal

from pydantic import Field

from app.schemas.learning import APIModel


class AttemptSummary(APIModel):
    attempt_id: str
    concept_id: str
    status: Literal["active", "passed", "failed"]
    score: float | None = Field(default=None, ge=0, le=1)


class LearnerProgress(APIModel):
    session_id: str
    topic_id: str
    status: Literal["created", "diagnosing", "learning", "completed"]

    diagnostic_completed: bool
    diagnostic_answered: int = Field(ge=0)
    diagnostic_total: int = Field(ge=0)
    diagnostic_score: float | None = Field(default=None, ge=0, le=1)
    answered_question_ids: list[str]

    total_concepts: int = Field(ge=1)
    mastered_count: int = Field(ge=0)
    remaining_count: int = Field(ge=0)
    mastery_percentage: float = Field(ge=0, le=100)

    mastered_concepts: list[str]
    available_concepts: list[str]
    locked_concepts: list[str]

    next_concept_id: str | None = None
    estimated_remaining_minutes: int | None = Field(default=None, ge=0)

    next_action: Literal[
        "start_diagnostics",
        "continue_diagnostics",
        "learn_concept",
        "resume_mastery",
        "review_concept",
        "completed",
    ]

    active_attempt_id: str | None = None
    total_attempts: int = Field(ge=0)
    passed_attempts: int = Field(ge=0)
    failed_attempts: int = Field(ge=0)
    attempts: list[AttemptSummary]
