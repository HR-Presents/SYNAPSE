from typing import Literal

from pydantic import Field

from app.schemas.learning import APIModel

EvidenceClassification = Literal[
    "knowledge_gap",
    "possible_misconception",
    "suspected_misconception",
    "fragile_understanding",
    "correct_understanding",
    "strong_diagnostic_evidence",
    "uncertain_error",
]


class AnswerEvidence(APIModel):
    question_id: str
    concept_id: str
    selected_answer: str
    correct_answer: str
    correct: bool
    confidence: float = Field(ge=0.0, le=1.0)
    classification: EvidenceClassification
    misconception_code: str | None = None
    correction: str


class MisconceptionFinding(APIModel):
    code: str
    label: str
    concept_ids: list[str]
    evidence_count: int
    high_confidence_count: int
    average_confidence: float = Field(ge=0.0, le=1.0)
    strength: Literal["limited", "moderate", "strong"]
    question_ids: list[str]
    corrections: list[str]


class ConceptInsight(APIModel):
    concept_id: str
    answered: int
    correct: int
    score: float = Field(ge=0.0, le=1.0)
    knowledge_gaps: int
    suspected_misconceptions: int
    fragile_understanding: int
    weak_prerequisites: list[str]


class MisconceptionReport(APIModel):
    session_id: str
    topic_id: str
    total_answers: int
    findings: list[MisconceptionFinding]
    concepts: list[ConceptInsight]
    evidence: list[AnswerEvidence]
