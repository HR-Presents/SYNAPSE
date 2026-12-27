from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.misconceptions.engine import MisconceptionEngine
from app.schemas.misconceptions import MisconceptionReport
from app.services.diagnostics import DiagnosticService


class MisconceptionService:
    def __init__(self, database: AsyncSession) -> None:
        self.diagnostics = DiagnosticService(database)

    async def report(
        self,
        session_id: str,
    ) -> MisconceptionReport:
        await self.diagnostics.results(session_id)

        session = await self.diagnostics.get_session(session_id)

        answers = await self.diagnostics.repository.get_answers(session_id)

        engine = MisconceptionEngine(session.topic_id)

        return engine.analyze(session_id, answers)
