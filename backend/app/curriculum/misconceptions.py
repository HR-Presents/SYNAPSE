from dataclasses import dataclass
from pathlib import Path

from app.curriculum.questions import QUESTION_BANK


@dataclass(frozen=True, slots=True)
class MisconceptionDefinition:
    question_id: str
    selected_index: int
    code: str
    label: str
    correction: str


def load_taxonomy() -> dict[tuple[str, int], MisconceptionDefinition]:
    path = Path(__file__).with_name("misconception_bank.txt")

    questions = {question.id: question for question in QUESTION_BANK}

    taxonomy = {}
    labels: dict[str, str] = {}

    for line in path.read_text(encoding="utf-8").strip().splitlines():
        fields = line.split("|")

        if len(fields) != 5:
            raise ValueError("Invalid misconception definition.")

        question_id, index, code, label, correction = fields

        selected_index = int(index)
        question = questions.get(question_id)

        if question is None:
            raise ValueError(f"Unknown question: {question_id}")

        if not 0 <= selected_index < len(question.options):
            raise ValueError("Invalid distractor index.")

        if selected_index == question.correct_index:
            raise ValueError("Cannot map a correct answer.")

        key = (question_id, selected_index)

        if key in taxonomy:
            raise ValueError("Duplicate misconception mapping.")

        if code in labels and labels[code] != label:
            raise ValueError("Inconsistent misconception label.")

        labels[code] = label

        taxonomy[key] = MisconceptionDefinition(
            question_id=question_id,
            selected_index=selected_index,
            code=code,
            label=label,
            correction=correction,
        )

    return taxonomy


MISCONCEPTION_TAXONOMY = load_taxonomy()
