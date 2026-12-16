import asyncio
from types import SimpleNamespace

import httpx
import pytest

from app.intelligence import tutor as tutor_module
from app.intelligence.generation import (
    InferenceUnavailable,
    InvalidGeneration,
    StructuredInferenceClient,
)
from app.intelligence.tutor import GroundedTutor
from app.schemas.intelligence import GenerationMetadata
from app.schemas.teaching import TeachingPlan
from app.schemas.tutor import LearnerContext


@pytest.fixture
def context():
    return LearnerContext(
        session_id="reliability-test",
        topic_id="linux-fundamentals",
        concept_id="linux.os",
        title="Operating System Basics",
        diagnostic_score=0.0,
        average_confidence=0.2,
        answered_questions=3,
        correct_answers=0,
        action="relearn",
        priority="critical",
        learning_position=1,
        estimated_minutes=15,
        prerequisites=[],
        misconceptions=[],
        reasons=["Foundational knowledge gap."],
        objectives=["Understand operating systems."],
        corrections=["Operating systems manage resources."],
        lesson={
            "explanation": ("Operating systems manage hardware resources."),
            "key_points": [
                "The kernel manages system resources.",
                "Applications use operating system services.",
                "The operating system manages memory.",
            ],
            "example": "A text editor requests filesystem services.",
            "practice_question": "Why do applications need an OS?",
            "hint": "Consider shared hardware resources.",
        },
    )


class FakeInference:
    def __init__(self, outcomes):
        self.outcomes = list(outcomes)
        self.calls = 0
        self.prompts = []

    async def generate(self, prompt, schema):
        self.calls += 1
        self.prompts.append(prompt)

        outcome = self.outcomes.pop(0)

        if isinstance(outcome, Exception):
            raise outcome

        return outcome, GenerationMetadata(
            model="qwen3.5:4b",
            latency_ms=10,
            done_reason="stop",
        )


def invalid_plan(context):
    plan = GroundedTutor.default_plan(context)
    return plan.model_copy(update={"fact_order": [0, 0, 2]})


@pytest.mark.asyncio
async def test_invalid_plan_recovers_on_retry(context):
    inference = FakeInference(
        [
            invalid_plan(context),
            GroundedTutor.default_plan(context),
        ]
    )

    result = await GroundedTutor(inference).teach(context)

    assert inference.calls == 2
    assert "Previous plan was invalid" in inference.prompts[1]
    assert result.source == "local_ai"
    assert result.fallback_reason is None
    assert result.generation is not None
    assert result.mastery_verified is False


@pytest.mark.asyncio
async def test_two_invalid_plans_use_curated_fallback(context):
    inference = FakeInference(
        [
            invalid_plan(context),
            invalid_plan(context),
        ]
    )

    result = await GroundedTutor(inference).teach(context)

    assert inference.calls == 2
    assert result.source == "curated"
    assert result.fallback_reason == "invalid_plan"
    assert result.generation is None
    assert result.content == context.lesson


@pytest.mark.asyncio
async def test_unavailable_inference_is_not_retried(context):
    inference = FakeInference(
        [
            InferenceUnavailable("Offline"),
        ]
    )

    result = await GroundedTutor(inference).teach(context)

    assert inference.calls == 1
    assert result.source == "curated"
    assert result.fallback_reason == "inference_unavailable"


@pytest.mark.asyncio
async def test_invalid_generation_uses_curated_fallback(context):
    inference = FakeInference(
        [
            InvalidGeneration("Malformed response"),
        ]
    )

    result = await GroundedTutor(inference).teach(context)

    assert inference.calls == 1
    assert result.source == "curated"
    assert result.fallback_reason == "invalid_generation"


@pytest.mark.asyncio
async def test_disabled_ai_never_calls_inference(context):
    inference = FakeInference([])

    result = await GroundedTutor(inference).teach(context, use_ai=False)

    assert inference.calls == 0
    assert result.source == "curated"
    assert result.fallback_reason == "ai_disabled"


@pytest.mark.asyncio
async def test_shared_deadline_across_retries(context, monkeypatch):
    class SlowInference(FakeInference):
        async def generate(self, prompt, schema):
            self.calls += 1

            if self.calls == 1:
                await asyncio.sleep(0.02)
                return invalid_plan(context), None

            await asyncio.sleep(1)
            raise AssertionError("Deadline was not enforced")

    monkeypatch.setattr(
        tutor_module,
        "get_settings",
        lambda: SimpleNamespace(ollama_timeout=0.1),
    )

    inference = SlowInference([])

    result = await GroundedTutor(inference).teach(context)

    assert inference.calls == 2
    assert result.source == "curated"
    assert result.fallback_reason == "inference_unavailable"
    assert result.generation is None


@pytest.mark.asyncio
async def test_transport_wall_clock_deadline():
    async def slow_response(request):
        await asyncio.sleep(1)
        return httpx.Response(200, json={})

    client = StructuredInferenceClient(transport=httpx.MockTransport(slow_response))

    client.timeout = 0.05

    with pytest.raises(InferenceUnavailable):
        await client.generate(
            "Generate a teaching plan.",
            TeachingPlan,
        )
