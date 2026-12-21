from secrets import SystemRandom

from fastapi import HTTPException
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.diagnostics.scoring import DiagnosticEngine
from app.models.diagnostic import DiagnosticOptionOrder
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
        transition = await self.database.execute(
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

        ordering = await self.database.get(
            DiagnosticOptionOrder,
            session_id,
        )

        if ordering is None and transition.rowcount == 1:
            randomizer = SystemRandom()
            orders = {}

            for question in assessment.questions:
                indices = list(range(len(question.options)))
                randomizer.shuffle(indices)
                orders[question.id] = indices

            ordering = DiagnosticOptionOrder(
                session_id=session_id,
                option_orders=orders,
            )
            self.database.add(ordering)

        if ordering is not None:
            for question in assessment.questions:
                indices = ordering.option_orders[question.id]

                if sorted(indices) != list(range(len(question.options))):
                    raise RuntimeError("Invalid diagnostic option ordering.")

                question.options = [
                    question.options[index] for index in indices
                ]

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
            if answer.question_id not in engine.questions:
                raise ValueError("Unknown diagnostic question.")

            ordering = await self.database.get(
                DiagnosticOptionOrder,
                answer.session_id,
            )

            if ordering is not None:
                indices = ordering.option_orders[answer.question_id]

                if sorted(indices) != [0, 1, 2, 3]:
                    raise RuntimeError("Invalid diagnostic option ordering.")

                answer = answer.model_copy(
                    update={
                        "selected_index": indices[answer.selected_index]
                    }
                )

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
