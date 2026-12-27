from dataclasses import FrozenInstanceError
from pathlib import Path

import pytest

from app.curriculum.concepts import CURRICULA
from app.curriculum.lessons import (
    LESSONS,
    get_lesson,
    load_lessons,
)
from app.schemas.intelligence import TutorContent

CONCEPT_IDS = sorted(
    concept.id for concepts in CURRICULA.values() for concept in concepts
)

SOURCE = (
    Path(__file__).resolve().parents[2] / "app" / "curriculum" / "lesson_bank.txt"
).read_text(encoding="utf-8")


def test_complete_curriculum():
    assert len(LESSONS) == len(CONCEPT_IDS)
    assert set(LESSONS) == set(CONCEPT_IDS)


@pytest.mark.parametrize("concept_id", CONCEPT_IDS)
def test_valid_lesson(concept_id):
    lesson = get_lesson(concept_id)

    assert lesson.concept_id == concept_id
    assert len(lesson.facts) == 3
    assert len(set(lesson.facts)) == 3

    content = lesson.content()

    assert isinstance(content, TutorContent)
    assert content.explanation.strip()
    assert content.example.strip()
    assert content.practice_question.endswith("?")
    assert content.hint.strip()


def test_unknown_concept():
    with pytest.raises(KeyError):
        get_lesson("unknown.concept")


def test_immutable_lesson():
    lesson = get_lesson("linux.os")

    with pytest.raises(FrozenInstanceError):
        lesson.explanation = "Modified."


def test_independent_content():
    lesson = get_lesson("linux.permissions")

    first = lesson.content()
    first.key_points.clear()

    second = lesson.content()

    assert len(second.key_points) == 3


def test_duplicate_lesson():
    first = SOURCE.splitlines()[0]

    with pytest.raises(ValueError, match="Duplicate"):
        load_lessons(SOURCE + "\n" + first)


def test_missing_lesson():
    source = "\n".join(SOURCE.splitlines()[1:])

    with pytest.raises(ValueError, match="Missing"):
        load_lessons(source)


def test_unknown_lesson():
    source = SOURCE.replace(
        "linux.os|",
        "unknown.concept|",
        1,
    )

    with pytest.raises(ValueError, match="Unknown"):
        load_lessons(source)


def test_malformed_lesson():
    with pytest.raises(ValueError, match="Invalid"):
        load_lessons(SOURCE + "\ninvalid")


def test_empty_field():
    lines = SOURCE.splitlines()
    fields = lines[0].split("|")
    fields[2] = ""

    lines[0] = "|".join(fields)

    with pytest.raises(ValueError, match="Invalid"):
        load_lessons("\n".join(lines))


def test_directory_permissions_accuracy():
    lesson = get_lesson("linux.permissions")

    assert any(
        "read permits listing entries" in fact and "execute permits traversal" in fact
        for fact in lesson.facts
    )


def test_dns_documentation_addresses():
    lesson = get_lesson("net.dns")

    assert "192.0.2.10" in lesson.example
    assert "2001:db8::10" in lesson.example


def test_transport_delivery_accuracy():
    lesson = get_lesson("net.transport")

    assert any("without built-in delivery" in fact for fact in lesson.facts)

    assert any("performance depends" in fact for fact in lesson.facts)


def test_deterministic_loading():
    assert load_lessons(SOURCE) == dict(LESSONS)
