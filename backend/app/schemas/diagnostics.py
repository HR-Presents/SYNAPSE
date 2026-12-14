from pydantic import Field

from app.schemas.learning import APIModel, Question


class DiagnosticStart(APIModel):
    session_id: str = Field(min_length=1, max_length=100)


class DiagnosticAnswer(APIModel):
    session_id: str = Field(min_length=1, max_length=100)
    question_id: str = Field(min_length=1, max_length=100)
    selected_index: int = Field(ge=0, le=3, strict=True)
    confidence: float = Field(ge=0.0, le=1.0)


class DiagnosticAssessment(APIModel):
    session_id: str
    questions: list[Question]
    total_questions: int


class ConceptAssessment(APIModel):
    concept_id: str
    answered: int
    correct: int
    total: int
    score: float = Field(ge=0.0, le=1.0)
    average_confidence: float = Field(ge=0.0, le=1.0)


class DiagnosticResult(APIModel):
    session_id: str
    answered: int
    correct: int
    total_questions: int
    completed: bool
    score: float = Field(ge=0.0, le=1.0)
    concepts: list[ConceptAssessment]


class DiagnosticReceipt(APIModel):
    session_id: str
    question_id: str
    accepted: bool
    answered: int
    total_questions: int
    completed: bool
