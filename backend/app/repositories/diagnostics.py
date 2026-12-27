from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.diagnostic import DiagnosticResponse
from app.schemas.diagnostics import DiagnosticAnswer


class DiagnosticRepository:
    def __init__(self, database: AsyncSession) -> None:
        self.database = database

    async def get_answers(
        self,
        session_id: str,
    ) -> list[DiagnosticAnswer]:
        statement = (
            select(DiagnosticResponse)
            .where(DiagnosticResponse.session_id == session_id)
            .order_by(DiagnosticResponse.question_id)
        )

        result = await self.database.scalars(statement)

        return [
            DiagnosticAnswer(
                session_id=row.session_id,
                question_id=row.question_id,
                selected_index=row.selected_index,
                confidence=row.confidence,
            )
            for row in result.all()
        ]

    async def add_answer(
        self,
        answer: DiagnosticAnswer,
    ) -> None:
        record = DiagnosticResponse(
            session_id=answer.session_id,
            question_id=answer.question_id,
            selected_index=answer.selected_index,
            confidence=answer.confidence,
        )

        self.database.add(record)

        await self.database.flush()
