from types import SimpleNamespace

import pytest
from test_ai_reliability import FakeInference
from test_ai_reliability import context as context  # noqa: F401

from app.intelligence import tutor as module
from app.intelligence.tutor import GroundedTutor, PersonalizedPlan


@pytest.mark.asyncio
@pytest.mark.parametrize("valid", [True, False])
async def test_personalized_content(context, monkeypatch, valid):  # noqa: F811
    monkeypatch.setattr(
        module,
        "get_settings",
        lambda: SimpleNamespace(
            ollama_timeout=1,
            personalized_tutor_enabled=True,
        ),
    )
    explanation = (
        "An operating system manages resources for applications. "
        "The kernel coordinates memory and devices so programs can use them. "
        "Start by distinguishing the kernel from the "
        "applications that request its services. "
        "Review the supplied example before attempting "
        "the practice question independently."
        if valid
        else "You have mastered this topic. " * 10
    )
    plan = PersonalizedPlan(
        **GroundedTutor.default_plan(context).model_dump(), explanation=explanation
    )
    inference = FakeInference([plan, plan])
    result = await GroundedTutor(inference).teach(context)
    assert result.content.key_points == context.lesson.key_points
    assert result.content.example == context.lesson.example
    assert result.content.practice_question == context.lesson.practice_question
    assert result.content.hint == context.lesson.hint
    assert result.mastery_verified is False
    assert result.source == ("local_ai" if valid else "curated")
    assert result.content.explanation == (
        explanation if valid else context.lesson.explanation
    )
    assert inference.calls == (1 if valid else 2)


@pytest.mark.parametrize(
    "claim",
    [
        "This learner has mastered the concept.",
        "You have demonstrated strong mastery.",
        "The teaching plan prioritizes the facts.",
        "Fact-order remains unchanged.",
        "The student scored perfectly.",
        "You already fully understand this concept.",
        "No further verification is needed.",
        "The diagnostic score is perfect.",
    ],
)
def test_reject_report_language(context, claim):  # noqa: F811
    explanation = claim + " " + ("An operating system manages hardware resources. " * 7)
    plan = PersonalizedPlan(
        **GroundedTutor.default_plan(context).model_dump(),
        explanation=explanation,
    )
    with pytest.raises(module.InvalidTeachingPlan):
        module.validate_explanation(plan)


@pytest.mark.asyncio
async def test_quality_retry_recovers(context, monkeypatch):  # noqa: F811
    monkeypatch.setattr(
        module,
        "get_settings",
        lambda: SimpleNamespace(ollama_timeout=1, personalized_tutor_enabled=True),
    )
    base = GroundedTutor.default_plan(context).model_dump()
    good = PersonalizedPlan(
        **base,
        explanation=(
            "An operating system manages hardware resources. "
            "The kernel manages system resources, including memory. "
            "Applications use operating system services rather than "
            "managing every shared resource themselves. "
            "Think about how a text editor requests filesystem services "
            "when working with files. "
            "This allows multiple applications to share hardware "
            "resources through common operating system services."
        ),
    )
    bad = good.model_copy(
        update={
            "explanation": "The learner has mastered the concept. " + good.explanation
        }
    )
    inference = FakeInference([bad, good])
    result = await GroundedTutor(inference).teach(context)
    assert inference.calls == 2
    assert result.source == "local_ai"
    assert result.content.explanation == good.explanation
    assert result.mastery_verified is False
