from dataclasses import dataclass
from pathlib import Path
from types import MappingProxyType

from app.curriculum.concepts import CURRICULA
from app.schemas.intelligence import TutorContent


@dataclass(frozen=True, slots=True)
class Lesson:
    concept_id: str
    explanation: str
    facts: tuple[str, ...]
    example: str
    practice_question: str
    hint: str

    def content(self) -> TutorContent:
        return TutorContent(
            explanation=self.explanation,
            key_points=list(self.facts),
            example=self.example,
            practice_question=self.practice_question,
            hint=self.hint,
        )


def load_lessons(source: str) -> dict[str, Lesson]:
    expected = {concept.id for concepts in CURRICULA.values() for concept in concepts}

    lessons: dict[str, Lesson] = {}

    for number, line in enumerate(source.splitlines(), start=1):
        if not line.strip():
            continue

        fields = [field.strip() for field in line.split("|")]

        if len(fields) != 8 or not all(fields):
            raise ValueError(f"Invalid lesson at line {number}.")

        concept_id = fields[0]

        if concept_id not in expected:
            raise ValueError(f"Unknown lesson concept: {concept_id}")

        if concept_id in lessons:
            raise ValueError(f"Duplicate lesson: {concept_id}")

        lesson = Lesson(
            concept_id=concept_id,
            explanation=fields[1],
            facts=tuple(fields[2:5]),
            example=fields[5],
            practice_question=fields[6],
            hint=fields[7],
        )

        lesson.content()

        lessons[concept_id] = lesson

    missing = expected - lessons.keys()

    if missing:
        raise ValueError(f"Missing lessons: {sorted(missing)}")

    return lessons


LESSONS = MappingProxyType(
    load_lessons(
        Path(__file__).with_name("lesson_bank.txt").read_text(encoding="utf-8")
    )
)


def get_lesson(concept_id: str) -> Lesson:
    return LESSONS[concept_id]
