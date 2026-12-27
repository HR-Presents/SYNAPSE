from fastapi import HTTPException
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.mastery.engine import (
    MasteryEngine,
    MasteryError,
    PreparedAttempt,
)
from app.models.mastery import MasteryAttempt
from app.models.session import LearningSession
from app.repositories.mastery import MasteryRepository
from app.schemas.mastery import (
    MasteryAssessment,
    MasteryResult,
    MasteryStart,
    MasterySubmit,
)
from app.services.diagnostics import DiagnosticService


class MasteryService:
    def __init__(self, database: AsyncSession) -> None:
        self.database = database
        self.repository = MasteryRepository(database)
        self.diagnostics = DiagnosticService(database)

    async def lock_session(
        self,
        session_id: str,
    ) -> LearningSession:
        await self.database.execute(
            update(LearningSession)
            .where(LearningSession.id == session_id)
            .values(status=LearningSession.status)
        )

        session = await self.diagnostics.get_session(session_id)

        if session.status not in {"learning", "completed"}:
            raise HTTPException(
                status_code=409,
                detail="Complete diagnostics before mastery.",
            )

        await self.diagnostics.results(session_id)

        return session

    @staticmethod
    def restore(
        engine: MasteryEngine,
        record: MasteryAttempt,
    ) -> PreparedAttempt:
        return engine.restore(
            attempt_id=record.id,
            session_id=record.session_id,
            concept_id=record.concept_id,
            bank_version=record.bank_version,
            option_orders=record.option_orders,
        )

    async def start(
        self,
        request: MasteryStart,
        *,
        retention: bool = False,
    ) -> MasteryAssessment:
        try:
            session = await self.lock_session(request.session_id)

            engine = MasteryEngine(session.topic_id)

            if request.concept_id not in engine.knowledge.concepts:
                raise HTTPException(
                    status_code=404,
                    detail="Concept not found in curriculum.",
                )

            mastered = await self.repository.mastered(request.session_id)

            if retention:
                engine.require_retention_eligible(
                    request.concept_id,
                    mastered,
                )
            else:
                engine.require_eligible(
                    request.concept_id,
                    mastered,
                )

            existing = await self.repository.active(
                request.session_id,
                request.concept_id,
            )

            if existing is not None:
                assessment = self.restore(
                    engine,
                    existing,
                ).public()
            else:
                history = await self.repository.history(
                    request.session_id,
                )

                seen_questions = {
                    question_id
                    for previous in history
                    if previous.concept_id == request.concept_id
                    for question_id in previous.option_orders
                }

                attempt = engine.prepare(
                    request.session_id,
                    request.concept_id,
                    mastered,
                    seen_questions=seen_questions,
                    retention=retention,
                )

                await self.repository.create(attempt)
                assessment = attempt.public()

            await self.database.commit()
            return assessment

        except MasteryError as error:
            await self.database.rollback()

            raise HTTPException(
                status_code=409,
                detail=str(error),
            ) from error

        except Exception:
            await self.database.rollback()
            raise

    async def submit(
        self,
        request: MasterySubmit,
    ) -> MasteryResult:
        try:
            session = await self.lock_session(request.session_id)

            record = await self.repository.get(request.attempt_id)

            if record is None or record.session_id != request.session_id:
                raise HTTPException(
                    status_code=404,
                    detail="Assessment attempt not found.",
                )

            if record.status != "active":
                raise HTTPException(
                    status_code=409,
                    detail="Assessment attempt already completed.",
                )

            engine = MasteryEngine(session.topic_id)

            mastered = await self.repository.mastered(request.session_id)

            attempt = self.restore(engine, record)

            result = engine.evaluate(
                attempt,
                request,
                mastered,
                retention=record.concept_id in mastered,
            )

            await self.repository.complete(
                record,
                request,
                result,
            )

            verified = await self.repository.mastered(request.session_id)

            if verified == set(engine.knowledge.concepts):
                session.status = "completed"

            await self.database.commit()

            return result

        except MasteryError as error:
            await self.database.rollback()

            raise HTTPException(
                status_code=400,
                detail=str(error),
            ) from error

        except Exception:
            await self.database.rollback()
            raise

    async def result(
        self,
        session_id: str,
        attempt_id: str,
    ) -> MasteryResult:
        await self.diagnostics.get_session(session_id)

        record = await self.repository.get(attempt_id)

        if record is None or record.session_id != session_id:
            raise HTTPException(
                status_code=404,
                detail="Assessment attempt not found.",
            )

        if record.status == "active" or record.result is None:
            raise HTTPException(
                status_code=409,
                detail="Assessment attempt is incomplete.",
            )

        return MasteryResult.model_validate(record.result)
