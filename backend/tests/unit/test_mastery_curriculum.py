from collections import Counter
from pathlib import Path

import pytest

from app.curriculum.concepts import CURRICULA
from app.curriculum.mastery import (
    MASTERY_QUESTION_BANK,
    get_mastery_questions,
    load_mastery_bank,
    normalize,
)
from app.curriculum.questions import QUESTION_BANK

SOURCE = (
    Path(__file__).resolve().parents[2] / "app" / "curriculum" / "mastery_bank.txt"
).read_text(encoding="utf-8")

CONCEPTS = [
    (topic, concept.id) for topic, concepts in CURRICULA.items() for concept in concepts
]


def test_total_questions():
    assert len(MASTERY_QUESTION_BANK) == sum(len(c) * 6 for c in CURRICULA.values()) + 8


def test_unique_question_ids():
    ids = [question.id for question in MASTERY_QUESTION_BANK]
    assert len(ids) == len(set(ids))


def test_curriculum_coverage():
    counts = Counter(question.concept_id for question in MASTERY_QUESTION_BANK)

    assert set(counts) == {c.id for cs in CURRICULA.values() for c in cs}
    assert all(
        count == (7 if concept.startswith("linux.") else 6)
        for concept, count in counts.items()
    )


def test_independent_question_identifiers():
    diagnostic_ids = {question.id for question in QUESTION_BANK}

    mastery_ids = {question.id for question in MASTERY_QUESTION_BANK}

    assert diagnostic_ids.isdisjoint(mastery_ids)


def test_independent_question_prompts():
    diagnostic_prompts = {normalize(question.prompt) for question in QUESTION_BANK}

    mastery_prompts = {normalize(question.prompt) for question in MASTERY_QUESTION_BANK}

    assert diagnostic_prompts.isdisjoint(mastery_prompts)
    assert len(mastery_prompts) == len(MASTERY_QUESTION_BANK)


@pytest.mark.parametrize("topic,concept", CONCEPTS)
def test_concept_questions(topic, concept):
    questions = get_mastery_questions(topic, concept)

    assert len(questions) == (7 if concept.startswith("linux.") else 6)

    for question in questions:
        assert question.concept_id == concept
        assert len(question.options) == 4
        assert 0 <= question.correct_index <= 3
        assert question.explanation


def test_public_questions_hide_answers():
    for question in MASTERY_QUESTION_BANK:
        public = question.public().model_dump()

        assert set(public) == {
            "id",
            "concept_id",
            "prompt",
            "options",
        }


def test_cross_curriculum_rejected():
    with pytest.raises(ValueError):
        get_mastery_questions(
            "linux-fundamentals",
            "net.dns",
        )


def test_unknown_concept_rejected():
    with pytest.raises(ValueError):
        get_mastery_questions(
            "linux-fundamentals",
            "unknown",
        )


def test_unknown_topic_rejected():
    with pytest.raises(KeyError):
        get_mastery_questions(
            "unknown",
            "linux.os",
        )


def test_duplicate_prompt_rejected():
    first = SOURCE.strip().splitlines()[0]

    with pytest.raises(ValueError):
        load_mastery_bank(SOURCE + "\n" + first)


def test_missing_question_rejected():
    lines = SOURCE.strip().splitlines()

    with pytest.raises(ValueError):
        load_mastery_bank("\n".join(lines[3:]))


@pytest.mark.parametrize(
    "index,replacement",
    [
        (0, "unknown.concept"),
        (1, ""),
        (2, ""),
        (6, "4"),
        (6, "-1"),
        (6, "invalid"),
        (7, ""),
    ],
)
def test_invalid_definition_rejected(index, replacement):
    lines = SOURCE.strip().splitlines()
    fields = lines[0].split("|")
    fields[index] = replacement
    lines[0] = "|".join(fields)

    with pytest.raises(ValueError):
        load_mastery_bank("\n".join(lines))


def test_duplicate_options_rejected():
    lines = SOURCE.strip().splitlines()
    fields = lines[0].split("|")
    fields[3] = fields[2]
    lines[0] = "|".join(fields)

    with pytest.raises(ValueError):
        load_mastery_bank("\n".join(lines))


def test_deterministic_loading():
    assert load_mastery_bank(SOURCE) == MASTERY_QUESTION_BANK


def test_legacy_questions_and_new_scenario_identifiers():
    for topic, concept in CONCEPTS:
        questions = get_mastery_questions(topic, concept)
        assert {question.id for question in questions} == {
            f"{concept}.m{index}"
            for index in range(1, 8 if concept.startswith("linux.") else 7)
        }
