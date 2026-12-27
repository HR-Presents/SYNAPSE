from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from app.schemas.progress import AttemptSummary


@dataclass(frozen=True)
class RevisionItem:
    concept_id: str
    attempt_id: str
    score: float
    completed_at: datetime
    due_at: datetime
    interval_days: int
    reason: str


def revision_schedule(
    attempts: list[AttemptSummary],
) -> list[RevisionItem]:
    grouped: dict[str, list[AttemptSummary]] = {}

    for attempt in attempts:
        if (
            attempt.status == "active"
            or attempt.completed_at is None
            or attempt.score is None
        ):
            continue

        if attempt.completed_at.tzinfo is None:
            raise ValueError("Revision requires timezone-aware timestamps")

        grouped.setdefault(attempt.concept_id, []).append(attempt)

    schedule = []

    for concept_id, history in grouped.items():
        history.sort(
            key=lambda item: (
                item.completed_at,
                item.attempt_id,
            )
        )

        interval = 0
        previous_due = None

        for attempt in history:
            completed = attempt.completed_at
            score = attempt.score

            if completed is None or score is None:
                continue

            completed = completed.astimezone(UTC)

            if attempt.status == "failed":
                interval = 0
                reason = "Unsuccessful assessment: immediate review"
            elif score < 1:
                interval = 1
                reason = "Passed with remaining errors: review tomorrow"
            elif interval == 0:
                interval = 3
                reason = "Perfect assessment: review after three days"
            elif previous_due is not None and completed >= previous_due:
                interval = min(30, max(3, interval * 2))
                reason = "Successful scheduled recall: extended interval"
            else:
                reason = "Early practice: existing interval retained"

            candidate_due = completed + timedelta(days=interval)

            if (
                attempt.status == "passed"
                and score == 1
                and previous_due is not None
                and completed < previous_due
            ):
                due = previous_due
            else:
                due = candidate_due

            previous_due = due

        latest = history[-1]

        schedule.append(
            RevisionItem(
                concept_id=concept_id,
                attempt_id=latest.attempt_id,
                score=latest.score,
                completed_at=latest.completed_at.astimezone(UTC),
                due_at=previous_due,
                interval_days=interval,
                reason=reason,
            )
        )

    return sorted(
        schedule,
        key=lambda item: (item.due_at, item.concept_id),
    )
