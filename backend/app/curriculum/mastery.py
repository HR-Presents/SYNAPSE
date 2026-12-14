from dataclasses import dataclass
from pathlib import Path

from app.curriculum.concepts import CURRICULA, get_concepts
from app.curriculum.questions import QUESTION_BANK
from app.schemas.learning import Question

QUESTIONS_PER_CONCEPT = 5
MASTERY_BANK_VERSION = "1.0.0"


@dataclass(frozen=True, slots=True)
class MasteryQuestion:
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


def normalize(value: str) -> str:
    return " ".join(value.casefold().split())


def load_mastery_bank(source: str) -> tuple[MasteryQuestion, ...]:
    expected = {concept.id for concepts in CURRICULA.values() for concept in concepts}

    diagnostic_prompts = {normalize(question.prompt) for question in QUESTION_BANK}

    seen_prompts = set(diagnostic_prompts)
    counters: dict[str, int] = {}
    questions = []

    for line in source.strip().splitlines():
        if not line.strip():
            continue

        fields = [field.strip() for field in line.split("|")]

        if len(fields) != 8 or not all(fields):
            raise ValueError("Invalid mastery question definition.")

        concept, prompt, a, b, c, d, answer, explanation = fields

        if concept not in expected:
            raise ValueError(f"Unknown mastery concept: {concept}")

        normalized_prompt = normalize(prompt)

        if normalized_prompt in seen_prompts:
            raise ValueError("Duplicate assessment prompt.")

        seen_prompts.add(normalized_prompt)

        options = (a, b, c, d)

        if len({normalize(option) for option in options}) != 4:
            raise ValueError("Duplicate mastery options.")

        if answer not in {"0", "1", "2", "3"}:
            raise ValueError("Invalid mastery answer index.")

        counters[concept] = counters.get(concept, 0) + 1

        questions.append(
            MasteryQuestion(
                id=f"{concept}.m{counters[concept]}",
                concept_id=concept,
                prompt=prompt,
                options=options,
                correct_index=int(answer),
                explanation=explanation,
            )
        )

    if set(counters) != expected:
        raise ValueError("Incomplete mastery curriculum.")

    if any(count != QUESTIONS_PER_CONCEPT for count in counters.values()):
        raise ValueError("Invalid mastery question count.")

    return tuple(questions)


MASTERY_QUESTION_BANK = load_mastery_bank(
    Path(__file__).with_name("mastery_bank.txt").read_text(encoding="utf-8")
)


def get_mastery_questions(
    topic_id: str,
    concept_id: str,
) -> tuple[MasteryQuestion, ...]:
    concepts = {concept.id for concept in get_concepts(topic_id)}

    if concept_id not in concepts:
        raise ValueError("Concept does not belong to curriculum.")

    return tuple(
        question
        for question in MASTERY_QUESTION_BANK
        if question.concept_id == concept_id
    )
