from uuid import UUID

import pytest
from pydantic import ValidationError

from app.curriculum.concepts import CURRICULA
from app.engines.mastery.engine import (
    MasteryEngine,
    MasteryError,
)
from app.schemas.mastery import MasteryAnswer, MasterySubmit

CONCEPTS = [
    (topic, concept.id) for topic, concepts in CURRICULA.items() for concept in concepts
]


def prepare():
    engine = MasteryEngine("linux-fundamentals")
    attempt = engine.prepare(
        "test-session",
        "linux.os",
        set(),
    )
    return engine, attempt


def submission(attempt, correct_count=5):
    answers = []

    for index, item in enumerate(attempt.questions):
        correct_index = item.option_order.index(item.question.correct_index)

        selected = correct_index if index < correct_count else (correct_index + 1) % 4

        answers.append(
            MasteryAnswer(
                question_id=item.question.id,
                selected_index=selected,
            )
        )

    return MasterySubmit(
        session_id=attempt.session_id,
        attempt_id=attempt.attempt_id,
        answers=answers,
    )


@pytest.mark.parametrize("topic,concept", CONCEPTS)
def test_all_concepts(topic, concept):
    engine = MasteryEngine(topic)

    mastered = set(engine.knowledge.prerequisites(concept))

    attempt = engine.prepare(
        "session",
        concept,
        mastered,
    )

    result = engine.evaluate(
        attempt,
        submission(attempt),
        mastered,
    )

    assert result.score == 1.0
    assert result.mastery_verified
    assert result.status == "mastered"
    assert len(result.feedback) == 5


@pytest.mark.parametrize("correct_count", range(6))
def test_all_score_boundaries(correct_count):
    engine, attempt = prepare()

    result = engine.evaluate(
        attempt,
        submission(attempt, correct_count),
        set(),
    )

    assert result.correct == correct_count
    assert result.score == correct_count / 5
    assert result.passed == (correct_count >= 4)
    assert result.mastery_verified == result.passed

    assert result.status == ("mastered" if correct_count >= 4 else "review_required")


def test_public_assessment():
    _, attempt = prepare()

    public = attempt.public().model_dump()

    assert UUID(public["attempt_id"]).version == 4
    assert public["total_questions"] == 5
    assert public["passing_score"] == 0.8

    for question in public["questions"]:
        assert set(question) == {
            "id",
            "concept_id",
            "prompt",
            "options",
        }


def test_option_mapping():
    _, attempt = prepare()

    for item in attempt.questions:
        assert sorted(item.option_order) == [0, 1, 2, 3]

        public = item.public()

        for displayed, original in enumerate(item.option_order):
            assert public.options[displayed] == item.question.options[original]


def test_unique_attempt_ids():
    engine, attempt = prepare()

    second = engine.prepare(
        attempt.session_id,
        attempt.concept_id,
        set(),
    )

    assert attempt.attempt_id != second.attempt_id


def test_restoration_preserves_assessment():
    engine, attempt = prepare()

    restored = engine.restore(
        attempt.attempt_id,
        attempt.session_id,
        attempt.concept_id,
        attempt.bank_version,
        attempt.option_orders(),
    )

    assert restored == attempt
    assert restored.public() == attempt.public()

    assert engine.evaluate(
        restored,
        submission(attempt),
        set(),
    ).mastery_verified


def test_invalid_bank_version():
    engine, attempt = prepare()

    with pytest.raises(MasteryError, match="version"):
        engine.restore(
            attempt.attempt_id,
            attempt.session_id,
            attempt.concept_id,
            "invalid",
            attempt.option_orders(),
        )


@pytest.mark.parametrize(
    "order",
    [
        [0, 0, 1, 2],
        [0, 1, 2],
        [0, 1, 2, 4],
        [False, 1, 2, 3],
    ],
)
def test_invalid_permutation(order):
    engine, attempt = prepare()

    orders = attempt.option_orders()
    orders[attempt.questions[0].question.id] = order

    with pytest.raises(MasteryError, match="permutation"):
        engine.restore(
            attempt.attempt_id,
            attempt.session_id,
            attempt.concept_id,
            attempt.bank_version,
            orders,
        )


def test_missing_question_mapping():
    engine, attempt = prepare()

    orders = attempt.option_orders()
    orders.pop(attempt.questions[0].question.id)

    with pytest.raises(MasteryError, match="question set"):
        engine.restore(
            attempt.attempt_id,
            attempt.session_id,
            attempt.concept_id,
            attempt.bank_version,
            orders,
        )


def test_missing_prerequisites():
    engine = MasteryEngine("linux-fundamentals")

    missing = engine.missing_prerequisites(
        "linux.permissions",
        set(),
    )

    assert set(missing) == {
        "linux.os",
        "linux.filesystem",
        "linux.users",
    }

    with pytest.raises(MasteryError, match="prerequisites"):
        engine.prepare(
            "session",
            "linux.permissions",
            set(),
        )


def test_transitive_prerequisite_enforcement():
    engine = MasteryEngine("linux-fundamentals")

    with pytest.raises(MasteryError, match="linux.os"):
        engine.prepare(
            "session",
            "linux.permissions",
            {"linux.filesystem", "linux.users"},
        )


def test_already_mastered_rejected():
    engine, attempt = prepare()

    with pytest.raises(MasteryError, match="already mastered"):
        engine.prepare(
            attempt.session_id,
            attempt.concept_id,
            {"linux.os"},
        )


def test_unknown_mastered_concept():
    engine, _ = prepare()

    with pytest.raises(MasteryError, match="Unknown mastered"):
        engine.prepare(
            "session",
            "linux.os",
            {"unknown"},
        )


def test_cross_curriculum_rejected():
    engine, _ = prepare()

    with pytest.raises(MasteryError, match="Unknown curriculum"):
        engine.prepare(
            "session",
            "net.dns",
            set(),
        )


@pytest.mark.parametrize(
    "field,value",
    [
        ("session_id", "another-session"),
        ("attempt_id", "another-attempt"),
    ],
)
def test_identity_mismatch(field, value):
    engine, attempt = prepare()

    payload = submission(attempt).model_copy(update={field: value})

    with pytest.raises(MasteryError, match="mismatch"):
        engine.evaluate(attempt, payload, set())


def test_duplicate_answer_rejected():
    engine, attempt = prepare()

    payload = submission(attempt)
    payload.answers[1] = payload.answers[0]

    with pytest.raises(MasteryError, match="Duplicate"):
        engine.evaluate(attempt, payload, set())


def test_unknown_question_rejected():
    engine, attempt = prepare()

    payload = submission(attempt)

    payload.answers[0] = MasteryAnswer(
        question_id="unknown",
        selected_index=0,
    )

    with pytest.raises(MasteryError, match="answer set"):
        engine.evaluate(attempt, payload, set())


def test_partial_submission_rejected():
    _, attempt = prepare()

    with pytest.raises(ValidationError):
        MasterySubmit(
            session_id=attempt.session_id,
            attempt_id=attempt.attempt_id,
            answers=submission(attempt).answers[:4],
        )


@pytest.mark.parametrize("index", [-1, 4, True, "1", 1.5])
def test_invalid_selected_index(index):
    with pytest.raises(ValidationError):
        MasteryAnswer(
            question_id="question",
            selected_index=index,
        )


def test_feedback_integrity():
    engine, attempt = prepare()

    result = engine.evaluate(
        attempt,
        submission(attempt, 0),
        set(),
    )

    for item, feedback in zip(
        attempt.questions,
        result.feedback,
        strict=True,
    ):
        assert not feedback.correct

        assert (
            feedback.correct_answer
            == (item.question.options[item.question.correct_index])
        )

        assert feedback.explanation == item.question.explanation


def test_prerequisites_rechecked_at_submission():
    engine = MasteryEngine("linux-fundamentals")

    mastered = {
        "linux.os",
        "linux.filesystem",
        "linux.users",
    }

    attempt = engine.prepare(
        "session",
        "linux.permissions",
        mastered,
    )

    with pytest.raises(MasteryError, match="prerequisites"):
        engine.evaluate(
            attempt,
            submission(attempt),
            {"linux.os"},
        )


def test_client_cannot_supply_mastery_status():
    _, attempt = prepare()

    payload = submission(attempt).model_dump()
    payload["mastery_verified"] = True

    with pytest.raises(ValidationError):
        MasterySubmit.model_validate(payload)


def test_deterministic_scoring():
    engine, attempt = prepare()
    payload = submission(attempt, 4)

    first = engine.evaluate(attempt, payload, set())
    second = engine.evaluate(attempt, payload, set())

    assert first == second
