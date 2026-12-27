from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.adaptive.engine import AdaptiveEngine
from app.repositories.mastery import MasteryRepository
from app.schemas.adaptive import LearningPath
from app.services.diagnostics import DiagnosticService


class AdaptiveService:
    def __init__(self, database: AsyncSession) -> None:
        self.diagnostics = DiagnosticService(database)
        self.mastery = MasteryRepository(database)

    async def learning_path(
        self,
        session_id: str,
    ) -> LearningPath:
        await self.diagnostics.results(session_id)

        session = await self.diagnostics.get_session(session_id)

        answers = await self.diagnostics.repository.get_answers(session_id)

        engine = AdaptiveEngine(session.topic_id)

        original = engine.generate(session_id, answers)

        mastered = await self.mastery.mastered(session_id)

        if not mastered.issubset(engine.knowledge.concepts):
            raise ValueError("Invalid persisted mastery evidence.")

        if not mastered:
            return original

        remaining = [step for step in original.steps if step.concept_id not in mastered]

        ordered = [
            step.model_copy(update={"position": position})
            for position, step in enumerate(remaining, start=1)
        ]

        eligible = set(engine.knowledge.available_concepts(mastered))

        next_concept = next(
            (step.concept_id for step in ordered if step.concept_id in eligible),
            None,
        )

        if ordered and next_concept is None:
            raise ValueError("No eligible remaining concept.")

        verification_count = sum(step.action == "verify" for step in ordered)

        return LearningPath(
            session_id=original.session_id,
            topic_id=original.topic_id,
            diagnostic_score=original.diagnostic_score,
            total_concepts=len(ordered),
            remediation_concepts=len(ordered) - verification_count,
            verification_concepts=verification_count,
            estimated_minutes=sum(step.estimated_minutes for step in ordered),
            next_concept_id=next_concept,
            steps=ordered,
        )
