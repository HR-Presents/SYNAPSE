from typing import Literal

from pydantic import Field

from app.schemas.adaptive import LearningAction
from app.schemas.intelligence import GenerationMetadata, TutorContent
from app.schemas.learning import APIModel

TeachingApproach = Literal[
    "foundation_first",
    "misconception_first",
    "guided_reinforcement",
    "independent_practice",
]


class TeachingPlan(APIModel):
    approach: TeachingApproach

    fact_order: list[int] = Field(
        min_length=3,
        max_length=3,
    )

    correction_order: list[int] = Field(
        max_length=24,
    )


class TutorRequest(APIModel):
    session_id: str = Field(
        min_length=1,
        max_length=100,
    )

    concept_id: str = Field(
        min_length=1,
        max_length=100,
    )

    use_ai: bool = True


class TutorResponse(APIModel):
    session_id: str
    topic_id: str
    concept_id: str
    title: str

    source: Literal["local_ai", "curated"]
    approach: TeachingApproach
    action: LearningAction

    diagnostic_score: float = Field(ge=0, le=1)
    average_confidence: float = Field(ge=0, le=1)

    introduction: str
    content: TutorContent

    corrections: list[str]
    objectives: list[str]
    prerequisite_reviews: list[str]

    fallback_reason: (
        Literal[
            "ai_disabled",
            "inference_unavailable",
            "invalid_generation",
            "invalid_plan",
        ]
        | None
    ) = None

    generation: GenerationMetadata | None = None

    mastery_verified: Literal[False] = False
    verification_required: Literal[True] = True
