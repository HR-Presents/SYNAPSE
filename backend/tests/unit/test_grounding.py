from decimal import Decimal

import pytest

from app.intelligence.context import LearnerContextBuilder
from app.intelligence.grounding import (
    GroundingViolation,
    numerical_literals,
    validate_grounding,
)
from app.intelligence.tutor import personalized_prompt
from app.schemas.diagnostics import DiagnosticAnswer


def make_context():
    builder = LearnerContextBuilder("linux-fundamentals")

    answers = [
        DiagnosticAnswer(
            session_id="grounding-test",
            question_id=q.id,
            selected_index=q.correct_index,
            confidence=0.3,
        )
        for q in builder.diagnostics.questions.values()
    ]

    return builder.build(
        "grounding-test",
        "linux.permissions",
        answers,
    )


def test_numerical_literals():
    assert numerical_literals("Values 4, 2 and 1.") == {
        Decimal("4"),
        Decimal("2"),
        Decimal("1"),
    }


def test_decimal_equivalence():
    assert numerical_literals("4.0") == numerical_literals("4")


def test_no_numbers():
    assert numerical_literals("A shell interprets commands.") == set()


def test_curated_explanation_accepted():
    context = make_context()
    validate_grounding(context, context.lesson.explanation)


def test_unsupported_number_rejected():
    context = make_context()

    with pytest.raises(GroundingViolation):
        validate_grounding(
            context,
            context.lesson.explanation + " The value is 987654321.",
        )


def test_supported_numbers_accepted():
    validate_grounding(
        make_context(),
        "Read, write and execute have values 4, 2 and 1.",
    )


def test_prerequisite_content_isolated():
    context = make_context()
    prompt = personalized_prompt(context)

    assert '"weak_prerequisites"' not in prompt
    assert "Prerequisite reviews are presented separately" in prompt
    assert context.session_id not in prompt
