from typing import Literal

from pydantic import Field

from app.schemas.adaptive import LearningAction, LearningPriority
from app.schemas.intelligence import TutorContent
from app.schemas.learning import APIModel


class PrerequisiteEvidence(APIModel):
    concept_id: str
    title: str
    diagnostic_score: float = Field(ge=0, le=1)
    average_confidence: float = Field(ge=0, le=1)
    requires_attention: bool


class TutorMisconception(APIModel):
    code: str
    label: str
    strength: Literal["limited", "moderate", "strong"]
    corrections: list[str]


class LearnerContext(APIModel):
    session_id: str
    topic_id: str
    concept_id: str
    title: str

    diagnostic_score: float = Field(ge=0, le=1)
    average_confidence: float = Field(ge=0, le=1)

    answered_questions: int = Field(ge=0)
    correct_answers: int = Field(ge=0)

    action: LearningAction
    priority: LearningPriority

    learning_position: int = Field(ge=1)
    estimated_minutes: int = Field(ge=1)

    prerequisites: list[PrerequisiteEvidence]
    misconceptions: list[TutorMisconception]

    reasons: list[str]
    objectives: list[str]
    corrections: list[str]

    lesson: TutorContent

    mastery_verified: Literal[False] = False
