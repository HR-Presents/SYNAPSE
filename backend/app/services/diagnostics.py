from fastapi import HTTPException
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.diagnostics.scoring import DiagnosticEngine
from app.models.session import LearningSession
from app.repositories.diagnostics import DiagnosticRepository
from app.schemas.diagnostics import (
    DiagnosticAnswer,
    DiagnosticAssessment,
    DiagnosticReceipt,
    DiagnosticResult,
)


class DiagnosticService:
    def __init__(self, database: AsyncSession) -> None:
        self.database = database
        self.repository = DiagnosticRepository(database)

    async def get_session(
        self,
        session_id: str,
    ) -> LearningSession:
        session = await self.database.get(
            LearningSession,
            session_id,
        )

        if session is None:
            raise HTTPException(
                status_code=404,
                detail="Learning session not found.",
            )

        return session

    async def start(
        self,
        session_id: str,
    ) -> DiagnosticAssessment:
        await self.database.execute(
            update(LearningSession)
            .where(
                LearningSession.id == session_id,
                LearningSession.status == "created",
            )
            .values(status="diagnosing")
        )

        session = await self.get_session(session_id)

        if session.status != "diagnosing":
            raise HTTPException(
                status_code=409,
                detail="Diagnostic assessment cannot be started.",
            )

        engine = DiagnosticEngine(session.topic_id)

        assessment = engine.start(session_id)

        await self.database.commit()

        return assessment

    async def submit(
        self,
        answer: DiagnosticAnswer,
    ) -> DiagnosticReceipt:
        # Acquire the SQLite write transaction before reading
        # assessment state to serialize concurrent submissions.
        await self.database.execute(
            update(LearningSession)
            .where(LearningSession.id == answer.session_id)
            .values(status=LearningSession.status)
        )

        session = await self.get_session(answer.session_id)

        if session.status != "diagnosing":
            raise HTTPException(
                status_code=409,
                detail="Diagnostic assessment is not active.",
            )

        engine = DiagnosticEngine(session.topic_id)

        try:
            engine.evaluate(answer)
        except ValueError as exc:
            raise HTTPException(
                status_code=400,
                detail=str(exc),
            ) from exc

        try:
            await self.repository.add_answer(answer)
        except IntegrityError as exc:
            await self.database.rollback()

            raise HTTPException(
                status_code=409,
                detail="Question has already been answered.",
            ) from exc

        answers = await self.repository.get_answers(answer.session_id)

        result = engine.results(
            answer.session_id,
            answers,
        )

        if result.completed:
            session.status = "learning"

        receipt = DiagnosticReceipt(
            session_id=answer.session_id,
            question_id=answer.question_id,
            accepted=True,
            answered=result.answered,
            total_questions=result.total_questions,
            completed=result.completed,
        )

        await self.database.commit()

        return receipt

    async def results(
        self,
        session_id: str,
    ) -> DiagnosticResult:
        session = await self.get_session(session_id)

        if session.status not in {"learning", "completed"}:
            raise HTTPException(
                status_code=409,
                detail="Diagnostic assessment is not complete.",
            )

        answers = await self.repository.get_answers(session_id)

        engine = DiagnosticEngine(session.topic_id)

        result = engine.results(session_id, answers)

        if not result.completed:
            raise HTTPException(
                status_code=409,
                detail="Diagnostic evidence is incomplete.",
            )

        return result
