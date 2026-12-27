from collections import Counter

import pytest
from pydantic import ValidationError

from app.curriculum.concepts import CURRICULA, get_concepts
from app.curriculum.questions import QUESTION_BANK, get_questions
from app.engines.diagnostics.scoring import DiagnosticEngine
from app.schemas.diagnostics import DiagnosticAnswer

TOPIC = "linux-fundamentals"
SESSION = "test-session"


def make_answer(question, correct=True):
    return DiagnosticAnswer(
        session_id=SESSION,
        question_id=question.id,
        selected_index=(
            question.correct_index if correct else (question.correct_index + 1) % 4
        ),
        confidence=0.8,
    )


def test_question_bank_size():
    assert len(QUESTION_BANK) == sum(len(c) * 3 for c in CURRICULA.values())


def test_unique_question_ids():
    ids = [question.id for question in QUESTION_BANK]
    assert len(ids) == len(set(ids))


@pytest.mark.parametrize(
    "topic",
    ["linux-fundamentals", "networking-fundamentals"],
)
def test_curriculum_coverage(topic):
    questions = get_questions(topic)
    counts = Counter(q.concept_id for q in questions)

    assert len(questions) == 24
    assert set(counts) == {concept.id for concept in get_concepts(topic)}
    assert all(count == 3 for count in counts.values())


def test_question_integrity():
    for question in QUESTION_BANK:
        assert len(question.options) == 4
        assert len(set(question.options)) == 4
        assert 0 <= question.correct_index <= 3
        assert question.explanation


def test_no_answer_leakage():
    assessment = DiagnosticEngine(TOPIC).start(SESSION)

    assert assessment.total_questions == 24

    for question in assessment.model_dump()["questions"]:
        assert "correct_index" not in question
        assert "explanation" not in question


def test_correct_answer():
    engine = DiagnosticEngine(TOPIC)
    question = get_questions(TOPIC)[0]

    assert engine.evaluate(make_answer(question))


def test_incorrect_answer():
    engine = DiagnosticEngine(TOPIC)
    question = get_questions(TOPIC)[0]

    assert not engine.evaluate(make_answer(question, False))


def test_empty_results():
    result = DiagnosticEngine(TOPIC).results(SESSION, [])

    assert result.answered == 0
    assert result.score == 0.0
    assert not result.completed


def test_perfect_assessment():
    answers = [make_answer(question) for question in get_questions(TOPIC)]

    result = DiagnosticEngine(TOPIC).results(SESSION, answers)

    assert result.completed
    assert result.correct == 24
    assert result.score == 1.0


def test_failed_assessment():
    answers = [make_answer(question, False) for question in get_questions(TOPIC)]

    result = DiagnosticEngine(TOPIC).results(SESSION, answers)

    assert result.completed
    assert result.correct == 0
    assert result.score == 0.0


def test_partial_assessment():
    questions = get_questions(TOPIC)

    result = DiagnosticEngine(TOPIC).results(
        SESSION,
        [
            make_answer(questions[0]),
            make_answer(questions[1], False),
        ],
    )

    assert result.answered == 2
    assert result.score == 0.5
    assert not result.completed


def test_duplicate_answer_rejected():
    answer = make_answer(get_questions(TOPIC)[0])

    with pytest.raises(ValueError, match="Duplicate"):
        DiagnosticEngine(TOPIC).results(SESSION, [answer, answer])


def test_unknown_question_rejected():
    answer = DiagnosticAnswer(
        session_id=SESSION,
        question_id="invalid",
        selected_index=0,
        confidence=0.5,
    )

    with pytest.raises(ValueError, match="Unknown"):
        DiagnosticEngine(TOPIC).evaluate(answer)


def test_session_mismatch_rejected():
    answer = make_answer(get_questions(TOPIC)[0])

    with pytest.raises(ValueError, match="Session mismatch"):
        DiagnosticEngine(TOPIC).results("another-session", [answer])


@pytest.mark.parametrize("confidence", [-0.1, 1.1])
def test_invalid_confidence_rejected(confidence):
    with pytest.raises(ValidationError):
        DiagnosticAnswer(
            session_id=SESSION,
            question_id="linux.os.q1",
            selected_index=0,
            confidence=confidence,
        )


@pytest.mark.parametrize("index", [-1, 4, True, "1"])
def test_invalid_option_rejected(index):
    with pytest.raises(ValidationError):
        DiagnosticAnswer(
            session_id=SESSION,
            question_id="linux.os.q1",
            selected_index=index,
            confidence=0.5,
        )


def test_cross_curriculum_answer_rejected():
    question = get_questions("networking-fundamentals")[0]

    with pytest.raises(ValueError, match="Unknown"):
        DiagnosticEngine(TOPIC).evaluate(make_answer(question))


def test_concept_scores():
    questions = get_questions(TOPIC)

    result = DiagnosticEngine(TOPIC).results(
        SESSION,
        [
            make_answer(questions[0]),
            make_answer(questions[1], False),
        ],
    )

    concepts = {concept.concept_id: concept for concept in result.concepts}

    assert concepts["linux.os"].score == 0.5
    assert concepts["linux.os"].answered == 2
    assert concepts["linux.os"].average_confidence == 0.8
    assert concepts["linux.shell"].answered == 0
