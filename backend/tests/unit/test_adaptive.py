import pytest

from app.engines.adaptive.engine import AdaptiveEngine
from app.schemas.diagnostics import DiagnosticAnswer

LINUX = "linux-fundamentals"
NETWORK = "networking-fundamentals"
SESSION = "adaptive-test-session"


def build_answers(
    engine,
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
        for question in engine.diagnostics.questions.values()
    ]


def get_step(path, concept_id):
    return next(step for step in path.steps if step.concept_id == concept_id)


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_complete_curriculum_path(topic):
    engine = AdaptiveEngine(topic)

    path = engine.generate(
        SESSION,
        build_answers(engine),
    )

    assert path.total_concepts == 8
    assert len(path.steps) == 8
    assert len({step.concept_id for step in path.steps}) == 8
    assert path.session_id == SESSION
    assert path.topic_id == topic


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_prerequisite_order(topic):
    engine = AdaptiveEngine(topic)

    overrides = {
        question.id: (question.correct_index + 1) % 4
        for question in engine.diagnostics.questions.values()
    }

    path = engine.generate(
        SESSION,
        build_answers(engine, overrides),
    )

    positions = {step.concept_id: step.position for step in path.steps}

    for step in path.steps:
        for prerequisite in step.prerequisites:
            assert positions[prerequisite] < step.position


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_perfect_assessment_requires_verification(topic):
    engine = AdaptiveEngine(topic)

    path = engine.generate(
        SESSION,
        build_answers(engine),
    )

    assert path.diagnostic_score == 1.0
    assert path.remediation_concepts == 0
    assert path.verification_concepts == 8

    assert all(
        step.action == "verify" and step.verification_required for step in path.steps
    )


def test_failed_assessment_requires_relearning():
    engine = AdaptiveEngine(LINUX)

    overrides = {
        question.id: (question.correct_index + 1) % 4
        for question in engine.diagnostics.questions.values()
    }

    path = engine.generate(
        SESSION,
        build_answers(engine, overrides),
    )

    assert path.diagnostic_score == 0.0
    assert path.remediation_concepts == 8

    assert all(step.action == "relearn" for step in path.steps)


def test_linux_permission_misconception():
    engine = AdaptiveEngine(LINUX)

    path = engine.generate(
        SESSION,
        build_answers(
            engine,
            overrides={
                "linux.permissions.q2": 2,
            },
        ),
    )

    step = get_step(path, "linux.permissions")

    assert step.action == "correct_misconception"
    assert "permission_bit_confusion" in step.misconception_codes
    assert step.priority_score > 0


def test_networking_ip_misconception():
    engine = AdaptiveEngine(NETWORK)

    path = engine.generate(
        SESSION,
        build_answers(
            engine,
            overrides={
                "net.ip.q1": 2,
            },
        ),
    )

    step = get_step(path, "net.ip")

    assert step.action == "correct_misconception"
    assert "ip_version_confusion" in step.misconception_codes


def test_low_confidence_requires_reinforcement():
    engine = AdaptiveEngine(LINUX)

    path = engine.generate(
        SESSION,
        build_answers(
            engine,
            confidence_overrides={
                "linux.os.q1": 0.1,
            },
        ),
    )

    step = get_step(path, "linux.os")

    assert step.diagnostic_score == 1.0
    assert step.action == "reinforce"
    assert step.priority_score > 0


def test_incomplete_assessment_rejected():
    engine = AdaptiveEngine(LINUX)

    with pytest.raises(ValueError, match="Complete diagnostic"):
        engine.generate(
            SESSION,
            build_answers(engine)[:3],
        )


def test_empty_assessment_rejected():
    engine = AdaptiveEngine(LINUX)

    with pytest.raises(ValueError, match="Complete diagnostic"):
        engine.generate(SESSION, [])


def test_duplicate_evidence_rejected():
    engine = AdaptiveEngine(LINUX)

    answers = build_answers(engine)

    with pytest.raises(ValueError, match="Duplicate answer"):
        engine.generate(
            SESSION,
            answers + [answers[0]],
        )


def test_deterministic_path():
    engine = AdaptiveEngine(LINUX)

    answers = build_answers(engine)

    first = engine.generate(SESSION, answers)
    second = engine.generate(SESSION, answers)

    assert first == second


def test_answer_order_does_not_change_path():
    engine = AdaptiveEngine(LINUX)

    answers = build_answers(engine)

    first = engine.generate(SESSION, answers)

    second = engine.generate(
        SESSION,
        list(reversed(answers)),
    )

    assert first == second


def test_learning_path_positions():
    engine = AdaptiveEngine(LINUX)

    path = engine.generate(
        SESSION,
        build_answers(engine),
    )

    assert [step.position for step in path.steps] == list(range(1, 9))


def test_next_concept():
    engine = AdaptiveEngine(LINUX)

    path = engine.generate(
        SESSION,
        build_answers(engine),
    )

    assert path.next_concept_id == "linux.os"


def test_estimated_duration():
    engine = AdaptiveEngine(LINUX)

    path = engine.generate(
        SESSION,
        build_answers(engine),
    )

    assert path.estimated_minutes == sum(step.estimated_minutes for step in path.steps)

    assert path.estimated_minutes == 40


def test_corrective_objectives():
    engine = AdaptiveEngine(LINUX)

    path = engine.generate(
        SESSION,
        build_answers(
            engine,
            overrides={
                "linux.permissions.q2": 2,
            },
        ),
    )

    step = get_step(path, "linux.permissions")

    assert any("execute" in objective.lower() for objective in step.objectives)

    assert step.verification_required


def test_eligible_concept_priority():
    engine = AdaptiveEngine(LINUX)

    path = engine.generate(
        SESSION,
        build_answers(
            engine,
            overrides={
                "linux.users.q1": 1,
            },
        ),
    )

    assert path.steps[0].concept_id == "linux.os"
    assert path.steps[1].concept_id == "linux.users"


@pytest.mark.parametrize(
    ("score", "expected"),
    [
        (0, "low"),
        (24.99, "low"),
        (25, "medium"),
        (49.99, "medium"),
        (50, "high"),
        (74.99, "high"),
        (75, "critical"),
        (100, "critical"),
    ],
)
def test_priority_thresholds(score, expected):
    assert AdaptiveEngine.priority_level(score) == expected


def test_invalid_curriculum():
    with pytest.raises(KeyError):
        AdaptiveEngine("invalid-curriculum")
