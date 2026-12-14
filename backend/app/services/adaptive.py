from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.adaptive.engine import AdaptiveEngine
from app.schemas.adaptive import LearningPath
from app.services.diagnostics import DiagnosticService


class AdaptiveService:
    def __init__(self, database: AsyncSession) -> None:
        self.diagnostics = DiagnosticService(database)

    async def learning_path(
        self,
        session_id: str,
    ) -> LearningPath:
        await self.diagnostics.results(session_id)

        session = await self.diagnostics.get_session(session_id)

        answers = await self.diagnostics.repository.get_answers(session_id)

        engine = AdaptiveEngine(session.topic_id)

        return engine.generate(session_id, answers)
