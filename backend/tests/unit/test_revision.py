from datetime import UTC, datetime, timedelta

import pytest

from app.schemas.progress import AttemptSummary
from app.services.revision import revision_schedule

NOW = datetime(2026, 12, 22, 12, tzinfo=UTC)


def attempt(
    score=1.0,
    status="passed",
    at=NOW,
    concept="linux.os",
    identifier="attempt-1",
):
    return AttemptSummary(
        attempt_id=identifier,
        concept_id=concept,
        status=status,
        score=score,
        completed_at=at,
    )


def test_empty_history():
    assert revision_schedule([]) == []


def test_failed_attempt_requires_immediate_review():
    result = revision_schedule([attempt(0.4, "failed")])[0]
    assert result.interval_days == 0
    assert result.due_at == NOW


def test_partial_pass():
    result = revision_schedule([attempt(0.8)])[0]
    assert result.interval_days == 1
    assert result.due_at == NOW + timedelta(days=1)


def test_perfect_pass():
    result = revision_schedule([attempt()])[0]
    assert result.interval_days == 3


def test_active_attempt_is_excluded():
    assert revision_schedule([attempt(None, "active", None)]) == []


def test_missing_timestamp_is_excluded():
    assert revision_schedule([attempt(at=None)]) == []


def test_naive_timestamp_rejected():
    with pytest.raises(ValueError):
        revision_schedule([attempt(at=NOW.replace(tzinfo=None))])


def test_successful_scheduled_recall_extends_interval():
    result = revision_schedule(
        [
            attempt(),
            attempt(
                at=NOW + timedelta(days=3),
                identifier="attempt-2",
            ),
        ]
    )[0]

    assert result.interval_days == 6
    assert result.due_at == NOW + timedelta(days=9)


def test_early_practice_does_not_postpone_revision():
    result = revision_schedule(
        [
            attempt(),
            attempt(
                at=NOW + timedelta(hours=1),
                identifier="attempt-2",
            ),
        ]
    )[0]

    assert result.interval_days == 3
    assert result.due_at == NOW + timedelta(days=3)


def test_failure_resets_interval():
    result = revision_schedule(
        [
            attempt(),
            attempt(
                0.4,
                "failed",
                NOW + timedelta(days=3),
                identifier="attempt-2",
            ),
        ]
    )[0]

    assert result.interval_days == 0


def test_concepts_are_scheduled_independently():
    results = revision_schedule(
        [
            attempt(),
            attempt(
                0.4,
                "failed",
                concept="linux.filesystem",
                identifier="attempt-2",
            ),
        ]
    )

    assert len(results) == 2
    assert results[0].concept_id == "linux.filesystem"
    assert results[1].concept_id == "linux.os"


def test_interval_is_capped():
    history = []
    at = NOW

    for index in range(10):
        history.append(attempt(at=at, identifier=str(index)))
        at += timedelta(days=31)

    assert revision_schedule(history)[0].interval_days == 30


def test_history_order_does_not_change_schedule():
    history = [
        attempt(),
        attempt(
            at=NOW + timedelta(days=3),
            identifier="attempt-2",
        ),
    ]

    assert revision_schedule(history) == revision_schedule(list(reversed(history)))
