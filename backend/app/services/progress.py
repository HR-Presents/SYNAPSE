from dataclasses import asdict
from datetime import UTC

from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.adaptive.engine import AdaptiveEngine
from app.engines.diagnostics.scoring import DiagnosticEngine
from app.engines.knowledge.graph import KnowledgeEngine
from app.repositories.mastery import MasteryRepository
from app.schemas.progress import AttemptSummary, LearnerProgress
from app.services.diagnostics import DiagnosticService
from app.services.revision import revision_schedule


class ProgressService:
    def __init__(self, database: AsyncSession) -> None:
        self.diagnostics = DiagnosticService(database)
        self.mastery = MasteryRepository(database)

    async def progress(self, session_id: str) -> LearnerProgress:
        session = await self.diagnostics.get_session(session_id)

        knowledge = KnowledgeEngine.for_topic(session.topic_id)
        diagnostic = DiagnosticEngine(session.topic_id)

        answers = await self.diagnostics.repository.get_answers(session_id)
        evidence = diagnostic.results(session_id, answers)

        records = await self.mastery.history(session_id)

        mastered = {
            record.concept_id for record in records if record.status == "passed"
        }

        total = len(knowledge.concepts)

        if not mastered.issubset(knowledge.concepts):
            raise ValueError("Invalid persisted mastery evidence.")

        for concept in mastered:
            if not set(knowledge.prerequisites(concept)).issubset(mastered):
                raise ValueError("Invalid mastery dependency evidence.")

        learning_order = knowledge.learning_order()

        mastered_ids = [concept for concept in learning_order if concept in mastered]

        available = knowledge.available_concepts(mastered) if evidence.completed else []

        locked = [
            concept
            for concept in learning_order
            if concept not in mastered and concept not in available
        ]

        next_concept = None
        remaining_minutes = None
        active_attempt = None

        if session.status == "created":
            next_action = "start_diagnostics"

        elif session.status == "diagnosing":
            next_action = "continue_diagnostics"

        elif session.status == "completed":
            if len(mastered) != total:
                raise ValueError("Incomplete mastery evidence.")

            next_action = "completed"
            remaining_minutes = 0

        else:
            original = AdaptiveEngine(session.topic_id).generate(
                session_id,
                answers,
            )

            remaining = [
                step for step in original.steps if step.concept_id not in mastered
            ]

            remaining_minutes = sum(step.estimated_minutes for step in remaining)

            eligible = set(available)

            active_records = [
                record
                for record in records
                if record.status == "active" and record.concept_id in eligible
            ]

            if active_records:
                active = active_records[-1]
                active_attempt = active.id
                next_concept = active.concept_id
                next_action = "resume_mastery"

            else:
                next_concept = next(
                    (
                        step.concept_id
                        for step in remaining
                        if step.concept_id in eligible
                    ),
                    None,
                )

                if next_concept is None:
                    raise ValueError("No eligible learning concept.")

                failed = any(
                    record.concept_id == next_concept and record.status == "failed"
                    for record in records
                )

                next_action = "review_concept" if failed else "learn_concept"

        attempts = [
            AttemptSummary(
                attempt_id=record.id,
                concept_id=record.concept_id,
                status=record.status,
                completed_at=(
                    record.completed_at.replace(tzinfo=UTC)
                    if record.completed_at is not None
                    else None
                ),
                score=(record.result["score"] if record.result is not None else None),
            )
            for record in records
        ]

        return LearnerProgress(
            session_id=session_id,
            topic_id=session.topic_id,
            status=session.status,
            diagnostic_completed=evidence.completed,
            diagnostic_answered=evidence.answered,
            diagnostic_total=evidence.total_questions,
            diagnostic_score=(evidence.score if evidence.completed else None),
            answered_question_ids=sorted(answer.question_id for answer in answers),
            total_concepts=total,
            mastered_count=len(mastered),
            remaining_count=total - len(mastered),
            mastery_percentage=round(
                len(mastered) / total * 100,
                2,
            ),
            mastered_concepts=mastered_ids,
            available_concepts=available,
            locked_concepts=locked,
            next_concept_id=next_concept,
            estimated_remaining_minutes=remaining_minutes,
            next_action=next_action,
            active_attempt_id=active_attempt,
            total_attempts=len(attempts),
            passed_attempts=sum(item.status == "passed" for item in attempts),
            failed_attempts=sum(item.status == "failed" for item in attempts),
            attempts=attempts,
            revision_schedule=[asdict(item) for item in revision_schedule(attempts)],
        )
