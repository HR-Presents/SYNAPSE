from dataclasses import dataclass
from pathlib import Path

from app.curriculum.concepts import get_concepts
from app.schemas.learning import Question


@dataclass(frozen=True, slots=True)
class DiagnosticQuestion:
    id: str
    concept_id: str
    prompt: str
    options: tuple[str, ...]
    correct_index: int
    explanation: str

    def public(self) -> Question:
        return Question(
            id=self.id,
            concept_id=self.concept_id,
            prompt=self.prompt,
            options=list(self.options),
        )


RAW_QUESTIONS = (
    Path(__file__).with_name("question_bank.txt").read_text(encoding="utf-8")
)


def build_question_bank() -> tuple[DiagnosticQuestion, ...]:
    questions = []
    counters: dict[str, int] = {}

    for line in RAW_QUESTIONS.strip().splitlines():
        fields = line.split("|")

        if len(fields) != 8:
            raise ValueError("Invalid question definition.")

        concept, prompt, a, b, c, d, answer, explanation = fields

        counters[concept] = counters.get(concept, 0) + 1

        questions.append(
            DiagnosticQuestion(
                id=f"{concept}.q{counters[concept]}",
                concept_id=concept,
                prompt=prompt,
                options=(a, b, c, d),
                correct_index=int(answer),
                explanation=explanation,
            )
        )

    return tuple(questions)


QUESTION_BANK = build_question_bank()


def get_questions(
    topic_id: str,
) -> tuple[DiagnosticQuestion, ...]:
    concept_ids = {concept.id for concept in get_concepts(topic_id)}

    return tuple(
        question for question in QUESTION_BANK if question.concept_id in concept_ids
    )
