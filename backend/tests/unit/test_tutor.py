from unittest.mock import AsyncMock

import pytest

from app.intelligence.context import LearnerContextBuilder
from app.intelligence.generation import (
    InferenceUnavailable,
    InvalidGeneration,
)
from app.intelligence.tutor import (
    GroundedTutor,
    InvalidTeachingPlan,
)
from app.schemas.diagnostics import DiagnosticAnswer
from app.schemas.intelligence import GenerationMetadata
from app.schemas.teaching import TeachingPlan


def make_context(
    overrides=None,
    confidence=0.95,
    topic="linux-fundamentals",
    concept="linux.permissions",
):
    builder = LearnerContextBuilder(topic)
    overrides = overrides or {}

    answers = [
        DiagnosticAnswer(
            session_id="tutor-test",
            question_id=question.id,
            selected_index=overrides.get(
                question.id,
                question.correct_index,
            ),
            confidence=confidence,
        )
        for question in builder.diagnostics.questions.values()
    ]

    return builder.build(
        "tutor-test",
        concept,
        answers,
    )


def make_inference(plan=None, error=None):
    inference = AsyncMock()

    if error is not None:
        inference.generate.side_effect = error

    else:
        inference.generate.return_value = (
            plan,
            GenerationMetadata(
                model="qwen3.5:4b",
                latency_ms=100,
                done_reason="stop",
            ),
        )

    return inference


@pytest.mark.parametrize(
    ("overrides", "confidence", "approach"),
    [
        ({}, 0.95, "independent_practice"),
        ({}, 0.25, "guided_reinforcement"),
        (
            {"linux.permissions.q2": 2},
            0.95,
            "misconception_first",
        ),
        (
            {
                "linux.permissions.q2": 2,
                "linux.permissions.q3": 0,
            },
            0.95,
            "foundation_first",
        ),
    ],
)
async def test_personalized_offline_approaches(
    overrides,
    confidence,
    approach,
):
    context = make_context(
        overrides,
        confidence,
    )

    inference = make_inference()
    tutor = GroundedTutor(inference)

    response = await tutor.teach(
        context,
        use_ai=False,
    )

    assert response.approach == approach
    assert response.source == "curated"
    assert response.fallback_reason == "ai_disabled"
    assert response.content == context.lesson

    inference.generate.assert_not_awaited()


async def test_valid_ai_plan():
    context = make_context()

    plan = TeachingPlan(
        approach="independent_practice",
        fact_order=[2, 0, 1],
        correction_order=[],
    )

    inference = make_inference(plan)
    tutor = GroundedTutor(inference)

    response = await tutor.teach(context)

    assert response.source == "local_ai"
    assert response.fallback_reason is None
    assert response.generation is not None

    assert response.content.key_points == [
        context.lesson.key_points[2],
        context.lesson.key_points[0],
        context.lesson.key_points[1],
    ]

    inference.generate.assert_awaited_once()


@pytest.mark.parametrize(
    ("error", "reason"),
    [
        (
            InferenceUnavailable("Offline"),
            "inference_unavailable",
        ),
        (
            InvalidGeneration("Invalid JSON"),
            "invalid_generation",
        ),
    ],
)
async def test_inference_fallback(error, reason):
    context = make_context()
    tutor = GroundedTutor(make_inference(error=error))

    response = await tutor.teach(context)

    assert response.source == "curated"
    assert response.fallback_reason == reason
    assert response.generation is None
    assert response.content == context.lesson


@pytest.mark.parametrize(
    "order",
    [
        [0, 0, 1],
        [0, 1, 3],
        [-1, 0, 1],
    ],
)
async def test_invalid_fact_order_fallback(order):
    context = make_context()

    plan = TeachingPlan(
        approach="independent_practice",
        fact_order=order,
        correction_order=[],
    )

    tutor = GroundedTutor(make_inference(plan))

    response = await tutor.teach(context)

    assert response.source == "curated"
    assert response.fallback_reason == "invalid_plan"
    assert response.content == context.lesson


async def test_invalid_approach_fallback():
    context = make_context()

    plan = TeachingPlan(
        approach="foundation_first",
        fact_order=[0, 1, 2],
        correction_order=[],
    )

    tutor = GroundedTutor(make_inference(plan))

    response = await tutor.teach(context)

    assert response.approach == "independent_practice"
    assert response.fallback_reason == "invalid_plan"


async def test_invalid_correction_selection():
    context = make_context({"linux.permissions.q2": 2})

    plan = TeachingPlan(
        approach="misconception_first",
        fact_order=[0, 1, 2],
        correction_order=[],
    )

    tutor = GroundedTutor(make_inference(plan))

    response = await tutor.teach(context)

    assert response.fallback_reason == "invalid_plan"
    assert response.corrections == context.corrections


async def test_ai_correction_order():
    context = make_context(
        {
            "linux.permissions.q2": 2,
            "linux.permissions.q3": 0,
        }
    )

    assert len(context.corrections) == 2

    plan = TeachingPlan(
        approach="foundation_first",
        fact_order=[0, 1, 2],
        correction_order=[1, 0],
    )

    tutor = GroundedTutor(make_inference(plan))

    response = await tutor.teach(context)

    assert response.source == "local_ai"
    assert response.corrections == list(reversed(context.corrections))


async def test_curated_facts_preserved():
    context = make_context()

    plan = TeachingPlan(
        approach="independent_practice",
        fact_order=[1, 2, 0],
        correction_order=[],
    )

    response = await GroundedTutor(make_inference(plan)).teach(context)

    assert set(response.content.key_points) == set(context.lesson.key_points)

    assert response.content.explanation == context.lesson.explanation

    assert response.content.example == context.lesson.example

    assert response.content.practice_question == context.lesson.practice_question

    assert response.content.hint == context.lesson.hint


async def test_mastery_boundary():
    context = make_context()

    response = await GroundedTutor().teach(
        context,
        use_ai=False,
    )

    assert response.diagnostic_score == 1.0
    assert response.mastery_verified is False
    assert response.verification_required is True


async def test_prerequisite_review():
    context = make_context({"linux.os.q1": 1})

    response = await GroundedTutor().teach(
        context,
        use_ai=False,
    )

    assert "Operating System Basics" in response.prerequisite_reviews


async def test_response_isolation():
    context = make_context()
    tutor = GroundedTutor()

    first = await tutor.teach(
        context,
        use_ai=False,
    )

    first.content.key_points.clear()

    second = await tutor.teach(
        context,
        use_ai=False,
    )

    assert len(second.content.key_points) == 3
    assert len(context.lesson.key_points) == 3


async def test_offline_determinism():
    context = make_context()
    tutor = GroundedTutor()

    first = await tutor.teach(
        context,
        use_ai=False,
    )

    second = await tutor.teach(
        context,
        use_ai=False,
    )

    assert first == second


def test_prompt_excludes_session_identifier():
    context = make_context()

    prompt = GroundedTutor.build_prompt(context)

    assert context.session_id not in prompt
    assert context.title in prompt


def test_prompt_contains_curated_facts():
    context = make_context()

    prompt = GroundedTutor.build_prompt(context)

    for fact in context.lesson.key_points:
        assert fact in prompt


def test_plan_validation():
    context = make_context()

    plan = TeachingPlan(
        approach="independent_practice",
        fact_order=[0, 0, 1],
        correction_order=[],
    )

    with pytest.raises(InvalidTeachingPlan):
        GroundedTutor.validate_plan(
            context,
            plan,
        )


async def test_networking_tutor():
    context = make_context(
        topic="networking-fundamentals",
        concept="net.dns",
    )

    response = await GroundedTutor().teach(
        context,
        use_ai=False,
    )

    assert response.concept_id == "net.dns"
    assert response.content == context.lesson


async def test_unexpected_programming_error_propagates():
    context = make_context()

    tutor = GroundedTutor(make_inference(error=RuntimeError("Unexpected bug")))

    with pytest.raises(RuntimeError):
        await tutor.teach(context)


def test_prompt_contains_valid_response_example():
    context = make_context(
        {
            "net.dns.q2": 1,
            "net.dns.q3": 2,
        },
        topic="networking-fundamentals",
        concept="net.dns",
    )

    prompt = GroundedTutor.build_prompt(context)

    assert '"required_fact_indices": [0, 1, 2]' in prompt
    assert '"required_correction_indices": [0, 1]' in prompt
    assert '"valid_response_example"' in prompt
    assert '"approach": "foundation_first"' in prompt
    assert context.session_id not in prompt


def test_prompt_handles_empty_corrections():
    context = make_context()

    prompt = GroundedTutor.build_prompt(context)

    assert '"required_correction_indices": []' in prompt
    assert '"correction_order": []' in prompt


async def test_rejected_plan_logging(caplog):
    context = make_context()

    plan = TeachingPlan(
        approach="independent_practice",
        fact_order=[0, 0, 1],
        correction_order=[],
    )

    tutor = GroundedTutor(make_inference(plan))

    with caplog.at_level("WARNING"):
        response = await tutor.teach(context)

    assert response.source == "curated"
    assert response.fallback_reason == "invalid_plan"
    assert "Invalid fact selection." in caplog.text
    assert context.concept_id in caplog.text
    assert context.session_id not in caplog.text


async def test_dns_correction_integrity():
    context = make_context(
        {
            "net.dns.q2": 1,
            "net.dns.q3": 2,
        },
        topic="networking-fundamentals",
        concept="net.dns",
    )

    plan = GroundedTutor.default_plan(context)

    GroundedTutor.validate_plan(context, plan)

    response = await GroundedTutor(make_inference(plan)).teach(context)

    assert response.source == "local_ai"
    assert response.corrections == context.corrections
    assert response.content == context.lesson
    assert response.mastery_verified is False
