from typing import Literal

from pydantic import Field

from app.schemas.learning import APIModel, Question


class MasteryStart(APIModel):
    session_id: str = Field(min_length=1, max_length=100)
    concept_id: str = Field(min_length=1, max_length=100)


class MasteryAnswer(APIModel):
    question_id: str = Field(min_length=1, max_length=100)
    selected_index: int = Field(ge=0, le=3, strict=True)


class MasterySubmit(APIModel):
    session_id: str = Field(min_length=1, max_length=100)
    attempt_id: str = Field(min_length=1, max_length=100)
    answers: list[MasteryAnswer] = Field(
        min_length=5,
        max_length=5,
    )


class MasteryAssessment(APIModel):
    attempt_id: str
    session_id: str
    concept_id: str
    bank_version: str
    questions: list[Question]
    total_questions: int = Field(ge=1)
    passing_score: float = Field(ge=0, le=1)


class MasteryFeedback(APIModel):
    question_id: str
    correct: bool
    selected_answer: str
    correct_answer: str
    explanation: str


class MasteryResult(APIModel):
    attempt_id: str
    session_id: str
    concept_id: str
    bank_version: str
    correct: int = Field(ge=0)
    total_questions: int = Field(ge=1)
    score: float = Field(ge=0, le=1)
    passing_score: float = Field(ge=0, le=1)
    passed: bool
    mastery_verified: bool
    status: Literal["mastered", "review_required"]
    feedback: list[MasteryFeedback]
