from typing import Literal

from pydantic import Field

from app.schemas.learning import APIModel

LearningAction = Literal[
    "relearn",
    "correct_misconception",
    "reinforce",
    "verify",
]

LearningPriority = Literal[
    "critical",
    "high",
    "medium",
    "low",
]


class LearningStep(APIModel):
    position: int = Field(ge=1)
    concept_id: str
    title: str
    description: str
    action: LearningAction
    priority: LearningPriority
    priority_score: float = Field(ge=0.0, le=100.0)
    diagnostic_score: float = Field(ge=0.0, le=1.0)
    average_confidence: float = Field(ge=0.0, le=1.0)
    prerequisites: list[str]
    depends_on: list[str]
    reasons: list[str]
    objectives: list[str]
    misconception_codes: list[str]
    estimated_minutes: int = Field(ge=1)
    verification_required: bool = True


class LearningPath(APIModel):
    session_id: str
    topic_id: str
    strategy: Literal["evidence_driven_prerequisite_aware"] = (
        "evidence_driven_prerequisite_aware"
    )
    diagnostic_score: float = Field(ge=0.0, le=1.0)
    total_concepts: int = Field(ge=0)
    remediation_concepts: int = Field(ge=0)
    verification_concepts: int = Field(ge=0)
    estimated_minutes: int = Field(ge=0)
    next_concept_id: str | None = None
    steps: list[LearningStep]
