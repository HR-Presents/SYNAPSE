import pytest

from app.curriculum.lessons import get_lesson
from app.intelligence.context import LearnerContextBuilder
from app.schemas.diagnostics import DiagnosticAnswer

LINUX = "linux-fundamentals"
NETWORK = "networking-fundamentals"
SESSION = "test-session"


def build_answers(
    builder,
    overrides=None,
    confidence_overrides=None,
):
    overrides = overrides or {}
    confidence_overrides = confidence_overrides or {}

    return [
        DiagnosticAnswer(
            session_id=SESSION,
            question_id=question.id,
            selected_index=overrides.get(
                question.id,
                question.correct_index,
            ),
            confidence=confidence_overrides.get(
                question.id,
                0.95,
            ),
        )
        for question in builder.diagnostics.questions.values()
    ]


@pytest.mark.parametrize(
    ("topic", "concept"),
    [
        (LINUX, "linux.permissions"),
        (NETWORK, "net.dns"),
    ],
)
def test_perfect_learner_context(topic, concept):
    builder = LearnerContextBuilder(topic)

    context = builder.build(
        SESSION,
        concept,
        build_answers(builder),
    )

    assert context.concept_id == concept
    assert context.topic_id == topic
    assert context.diagnostic_score == 1.0
    assert context.correct_answers == 3
    assert context.answered_questions == 3
    assert context.action == "verify"
    assert context.misconceptions == []
    assert context.mastery_verified is False


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_all_curriculum_contexts(topic):
    builder = LearnerContextBuilder(topic)
    answers = build_answers(builder)

    for concept_id in builder.knowledge.concepts:
        context = builder.build(
            SESSION,
            concept_id,
            answers,
        )

        assert context.lesson == get_lesson(concept_id).content()


def test_permission_misconception():
    builder = LearnerContextBuilder(LINUX)

    answers = build_answers(
        builder,
        overrides={"linux.permissions.q2": 2},
    )

    context = builder.build(
        SESSION,
        "linux.permissions",
        answers,
    )

    assert context.correct_answers == 2
    assert context.action == "correct_misconception"
    assert context.corrections

    assert any(
        item.code == "permission_bit_confusion" for item in context.misconceptions
    )


def test_networking_misconception():
    builder = LearnerContextBuilder(NETWORK)

    answers = build_answers(
        builder,
        overrides={"net.dns.q2": 1},
    )

    context = builder.build(
        SESSION,
        "net.dns",
        answers,
    )

    assert any(item.code == "dns_record_confusion" for item in context.misconceptions)


def test_weak_prerequisite():
    builder = LearnerContextBuilder(LINUX)

    answers = build_answers(
        builder,
        overrides={"linux.os.q1": 1},
    )

    context = builder.build(
        SESSION,
        "linux.permissions",
        answers,
    )

    prerequisite = next(
        item for item in context.prerequisites if item.concept_id == "linux.os"
    )

    assert prerequisite.requires_attention
    assert prerequisite.diagnostic_score < 1.0


def test_low_confidence():
    builder = LearnerContextBuilder(LINUX)

    answers = build_answers(
        builder,
        confidence_overrides={
            "linux.permissions.q1": 0.1,
        },
    )

    context = builder.build(
        SESSION,
        "linux.permissions",
        answers,
    )

    assert context.diagnostic_score == 1.0
    assert context.action == "reinforce"


def test_no_prerequisites():
    builder = LearnerContextBuilder(LINUX)

    context = builder.build(
        SESSION,
        "linux.os",
        build_answers(builder),
    )

    assert context.prerequisites == []


def test_unknown_concept():
    builder = LearnerContextBuilder(LINUX)

    with pytest.raises(ValueError, match="curriculum"):
        builder.build(
            SESSION,
            "unknown.concept",
            build_answers(builder),
        )


def test_cross_curriculum_concept():
    builder = LearnerContextBuilder(LINUX)

    with pytest.raises(ValueError, match="curriculum"):
        builder.build(
            SESSION,
            "net.dns",
            build_answers(builder),
        )


def test_incomplete_evidence():
    builder = LearnerContextBuilder(LINUX)

    with pytest.raises(ValueError, match="Complete"):
        builder.build(
            SESSION,
            "linux.os",
            build_answers(builder)[:-1],
        )


def test_empty_evidence():
    builder = LearnerContextBuilder(LINUX)

    with pytest.raises(ValueError, match="Complete"):
        builder.build(
            SESSION,
            "linux.os",
            [],
        )


def test_duplicate_evidence():
    builder = LearnerContextBuilder(LINUX)
    answers = build_answers(builder)

    with pytest.raises(ValueError, match="Duplicate"):
        builder.build(
            SESSION,
            "linux.os",
            answers + [answers[0]],
        )


def test_cross_session_evidence():
    builder = LearnerContextBuilder(LINUX)

    with pytest.raises(ValueError, match="Session"):
        builder.build(
            "different-session",
            "linux.os",
            build_answers(builder),
        )


def test_deterministic_context():
    builder = LearnerContextBuilder(LINUX)
    answers = build_answers(builder)

    first = builder.build(
        SESSION,
        "linux.permissions",
        answers,
    )

    second = builder.build(
        SESSION,
        "linux.permissions",
        list(reversed(answers)),
    )

    assert first == second


def test_unrelated_misconception_excluded():
    builder = LearnerContextBuilder(LINUX)

    answers = build_answers(
        builder,
        overrides={"linux.permissions.q2": 2},
    )

    context = builder.build(
        SESSION,
        "linux.os",
        answers,
    )

    assert context.misconceptions == []
    assert context.corrections == []


def test_curated_content_not_modified():
    builder = LearnerContextBuilder(LINUX)
    answers = build_answers(builder)

    context = builder.build(
        SESSION,
        "linux.permissions",
        answers,
    )

    context.lesson.key_points.clear()

    second = builder.build(
        SESSION,
        "linux.permissions",
        answers,
    )

    assert len(second.lesson.key_points) == 3


def test_context_isolation():
    builder = LearnerContextBuilder(LINUX)

    strong = builder.build(
        SESSION,
        "linux.permissions",
        build_answers(builder),
    )

    weak = builder.build(
        SESSION,
        "linux.permissions",
        build_answers(
            builder,
            overrides={
                "linux.permissions.q2": 2,
                "linux.permissions.q3": 0,
            },
        ),
    )

    assert strong.diagnostic_score > weak.diagnostic_score
    assert strong.action != weak.action
    assert strong.lesson == weak.lesson
