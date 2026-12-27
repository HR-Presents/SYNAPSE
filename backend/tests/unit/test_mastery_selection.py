from dataclasses import replace

import pytest

from app.curriculum.mastery import get_mastery_questions
from app.engines.mastery import engine as module
from app.engines.mastery.engine import MasteryEngine, MasteryError

TOPIC = "linux-fundamentals"
CONCEPT = "linux.os"


@pytest.fixture
def expanded_bank(monkeypatch):
    original = get_mastery_questions(TOPIC, CONCEPT)[:5]

    additional = tuple(
        replace(
            question,
            id=f"{CONCEPT}.test{index}",
            prompt=f"Test-only question {index}",
        )
        for index, question in enumerate(original, 1)
    )

    bank = original + additional

    monkeypatch.setattr(
        module,
        "get_mastery_questions",
        lambda topic, concept: bank,
    )

    return bank


def identities(attempt):
    return {item.question.id for item in attempt.questions}


def test_expanded_pool_keeps_five_questions(expanded_bank):
    engine = MasteryEngine(TOPIC)
    attempt = engine.prepare("session", CONCEPT, set())

    assert len(expanded_bank) == 10
    assert len(identities(attempt)) == 5


def test_retry_prefers_unseen_questions(expanded_bank):
    engine = MasteryEngine(TOPIC)
    first = engine.prepare("session", CONCEPT, set())

    second = engine.prepare(
        "session",
        CONCEPT,
        set(),
        seen_questions=identities(first),
    )

    assert identities(first).isdisjoint(identities(second))
    assert len(identities(first) | identities(second)) == 10


def test_exhausted_pool_allows_retry(expanded_bank):
    engine = MasteryEngine(TOPIC)

    attempt = engine.prepare(
        "session",
        CONCEPT,
        set(),
        seen_questions={question.id for question in expanded_bank},
    )

    assert len(identities(attempt)) == 5


def test_partial_exposure_prioritizes_remaining(expanded_bank):
    engine = MasteryEngine(TOPIC)

    seen = {question.id for question in expanded_bank[:8]}
    unseen = {question.id for question in expanded_bank[8:]}

    attempt = engine.prepare(
        "session",
        CONCEPT,
        set(),
        seen_questions=seen,
    )

    assert unseen.issubset(identities(attempt))
    assert len(identities(attempt)) == 5


def test_selected_questions_restore_exactly(expanded_bank):
    engine = MasteryEngine(TOPIC)
    attempt = engine.prepare("session", CONCEPT, set())

    restored = engine.restore(
        attempt_id=attempt.attempt_id,
        session_id=attempt.session_id,
        concept_id=attempt.concept_id,
        bank_version=attempt.bank_version,
        option_orders=attempt.option_orders(),
    )

    assert restored.public() == attempt.public()


def test_legacy_attempt_survives_expansion(monkeypatch):
    engine = MasteryEngine(TOPIC)
    original = get_mastery_questions(TOPIC, CONCEPT)
    legacy = engine.prepare("session", CONCEPT, set())

    additional = tuple(
        replace(question, id=f"{CONCEPT}.extra{index}")
        for index, question in enumerate(original, 1)
    )

    monkeypatch.setattr(
        module,
        "get_mastery_questions",
        lambda topic, concept: original + additional,
    )

    restored = engine.restore(
        attempt_id=legacy.attempt_id,
        session_id=legacy.session_id,
        concept_id=legacy.concept_id,
        bank_version=legacy.bank_version,
        option_orders=legacy.option_orders(),
    )

    assert restored.public() == legacy.public()


def test_unknown_question_rejected(expanded_bank):
    engine = MasteryEngine(TOPIC)
    attempt = engine.prepare("session", CONCEPT, set())

    orders = attempt.option_orders()
    orders.pop(next(iter(orders)))
    orders["foreign.question"] = [0, 1, 2, 3]

    with pytest.raises(MasteryError):
        engine.restore(
            attempt_id=attempt.attempt_id,
            session_id=attempt.session_id,
            concept_id=attempt.concept_id,
            bank_version=attempt.bank_version,
            option_orders=orders,
        )


def test_invalid_question_count_rejected(expanded_bank):
    engine = MasteryEngine(TOPIC)
    attempt = engine.prepare("session", CONCEPT, set())

    orders = attempt.option_orders()
    orders.pop(next(iter(orders)))

    with pytest.raises(MasteryError):
        engine.restore(
            attempt_id=attempt.attempt_id,
            session_id=attempt.session_id,
            concept_id=attempt.concept_id,
            bank_version=attempt.bank_version,
            option_orders=orders,
        )


def test_real_expanded_pool_restores_original_bank_attempt():
    engine = MasteryEngine(TOPIC)
    legacy_orders = {f"{CONCEPT}.m{i}": [0, 1, 2, 3] for i in range(1, 6)}
    restored = engine.restore(
        attempt_id="legacy-attempt",
        session_id="legacy-session",
        concept_id=CONCEPT,
        bank_version=module.MASTERY_BANK_VERSION,
        option_orders=legacy_orders,
    )
    assert restored.option_orders() == legacy_orders
    retry = engine.prepare(
        "legacy-session",
        CONCEPT,
        set(),
        seen_questions=set(legacy_orders),
    )
    assert len(identities(retry)) == 5
    assert f"{CONCEPT}.m6" in identities(retry)
