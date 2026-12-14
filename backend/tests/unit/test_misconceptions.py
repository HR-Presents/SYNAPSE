import pytest

from app.curriculum.misconceptions import MISCONCEPTION_TAXONOMY
from app.curriculum.questions import QUESTION_BANK
from app.engines.misconceptions.engine import MisconceptionEngine
from app.schemas.diagnostics import DiagnosticAnswer

SESSION = "test-session"
LINUX = "linux-fundamentals"
NETWORK = "networking-fundamentals"


def answer(question_id, index, confidence=0.9):
    return DiagnosticAnswer(
        session_id=SESSION,
        question_id=question_id,
        selected_index=index,
        confidence=confidence,
    )


def complete_answers(engine, overrides=None):
    overrides = overrides or {}

    return [
        answer(
            question.id,
            overrides.get(
                question.id,
                question.correct_index,
            ),
        )
        for question in engine.diagnostics.questions.values()
    ]


def test_taxonomy_size():
    assert len(MISCONCEPTION_TAXONOMY) == 46


def test_taxonomy_integrity():
    questions = {question.id: question for question in QUESTION_BANK}

    for question_id, index in MISCONCEPTION_TAXONOMY:
        question = questions[question_id]

        assert 0 <= index < len(question.options)
        assert index != question.correct_index


@pytest.mark.parametrize(
    "confidence,expected",
    [
        (0.0, "fragile_understanding"),
        (0.39, "fragile_understanding"),
        (0.4, "correct_understanding"),
        (0.69, "correct_understanding"),
        (0.7, "strong_diagnostic_evidence"),
        (1.0, "strong_diagnostic_evidence"),
    ],
)
def test_correct_confidence_classification(confidence, expected):
    engine = MisconceptionEngine(LINUX)

    evidence = engine.classify(answer("linux.os.q1", 0, confidence))

    assert evidence.correct
    assert evidence.classification == expected
    assert evidence.misconception_code is None


@pytest.mark.parametrize(
    "confidence,expected",
    [
        (0.1, "knowledge_gap"),
        (0.4, "possible_misconception"),
        (0.69, "possible_misconception"),
        (0.7, "suspected_misconception"),
        (1.0, "suspected_misconception"),
    ],
)
def test_mapped_error_classification(confidence, expected):
    engine = MisconceptionEngine(LINUX)

    evidence = engine.classify(answer("linux.permissions.q2", 2, confidence))

    assert not evidence.correct
    assert evidence.classification == expected
    assert evidence.misconception_code == ("permission_bit_confusion")


def test_unmapped_error_not_invented():
    engine = MisconceptionEngine(LINUX)

    evidence = engine.classify(answer("linux.os.q1", 1, 0.95))

    assert evidence.classification == "uncertain_error"
    assert evidence.misconception_code is None


def test_unmapped_low_confidence_error():
    engine = MisconceptionEngine(LINUX)

    evidence = engine.classify(answer("linux.os.q1", 1, 0.1))

    assert evidence.classification == "knowledge_gap"


def test_permission_correction():
    engine = MisconceptionEngine(LINUX)

    evidence = engine.classify(answer("linux.permissions.q2", 2))

    assert evidence.selected_answer == "4"
    assert evidence.correct_answer == "1"
    assert "execute" in evidence.correction


@pytest.mark.parametrize("topic", [LINUX, NETWORK])
def test_perfect_assessment(topic):
    engine = MisconceptionEngine(topic)

    report = engine.analyze(SESSION, complete_answers(engine))

    assert report.total_answers == 24
    assert report.findings == []
    assert len(report.concepts) == 8

    assert all(concept.score == 1.0 for concept in report.concepts)


def test_repeated_permission_misconception():
    engine = MisconceptionEngine(LINUX)

    report = engine.analyze(
        SESSION,
        complete_answers(
            engine,
            {
                "linux.permissions.q2": 2,
                "linux.permissions.q3": 0,
            },
        ),
    )

    finding = report.findings[0]

    assert finding.code == "permission_bit_confusion"
    assert finding.evidence_count == 2
    assert finding.high_confidence_count == 2
    assert finding.strength == "strong"


def test_single_high_confidence_finding():
    engine = MisconceptionEngine(NETWORK)

    report = engine.analyze(
        SESSION,
        complete_answers(
            engine,
            {"net.ip.q1": 2},
        ),
    )

    assert report.findings[0].code == "ip_version_confusion"
    assert report.findings[0].strength == "moderate"


def test_single_low_confidence_finding():
    engine = MisconceptionEngine(LINUX)

    answers = complete_answers(
        engine,
        {"linux.permissions.q2": 2},
    )

    for item in answers:
        if item.question_id == "linux.permissions.q2":
            item.confidence = 0.2

    report = engine.analyze(SESSION, answers)

    assert report.findings[0].strength == "limited"


def test_cross_concept_misconception():
    engine = MisconceptionEngine(LINUX)

    report = engine.analyze(
        SESSION,
        complete_answers(
            engine,
            {
                "linux.users.q1": 1,
                "linux.processes.q1": 0,
            },
        ),
    )

    finding = report.findings[0]

    assert finding.code == "identity_process_confusion"
    assert finding.strength == "strong"
    assert finding.concept_ids == [
        "linux.processes",
        "linux.users",
    ]


def test_weak_prerequisite_detection():
    engine = MisconceptionEngine(LINUX)

    report = engine.analyze(
        SESSION,
        complete_answers(
            engine,
            {
                "linux.os.q1": 1,
                "linux.os.q2": 0,
                "linux.os.q3": 0,
            },
        ),
    )

    insights = {item.concept_id: item for item in report.concepts}

    assert insights["linux.os"].score == 0.0

    assert "linux.os" in (insights["linux.administration"].weak_prerequisites)


def test_incomplete_evidence_rejected():
    engine = MisconceptionEngine(LINUX)

    with pytest.raises(ValueError, match="Complete"):
        engine.analyze(SESSION, [])


def test_duplicate_evidence_rejected():
    engine = MisconceptionEngine(LINUX)

    answers = complete_answers(engine)

    with pytest.raises(ValueError, match="Duplicate"):
        engine.analyze(SESSION, answers + [answers[0]])


def test_cross_session_evidence_rejected():
    engine = MisconceptionEngine(LINUX)

    answers = complete_answers(engine)

    with pytest.raises(ValueError, match="Session mismatch"):
        engine.analyze("another-session", answers)


def test_cross_curriculum_evidence_rejected():
    engine = MisconceptionEngine(LINUX)

    with pytest.raises(ValueError, match="Unknown"):
        engine.classify(answer("net.ip.q1", 2))


def test_report_is_deterministic():
    engine = MisconceptionEngine(NETWORK)

    answers = complete_answers(
        engine,
        {
            "net.ip.q1": 2,
            "net.ip.q2": 1,
            "net.dns.q2": 1,
        },
    )

    first = engine.analyze(SESSION, answers)

    second = engine.analyze(SESSION, list(reversed(answers)))

    assert first == second
