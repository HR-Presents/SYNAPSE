from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.intelligence.context import LearnerContextBuilder
from app.intelligence.tutor import GroundedTutor
from app.schemas.teaching import TutorRequest, TutorResponse
from app.services.diagnostics import DiagnosticService


class TutorService:
    def __init__(
        self,
        database: AsyncSession,
        tutor: GroundedTutor | None = None,
    ) -> None:
        self.diagnostics = DiagnosticService(database)
        self.tutor = tutor if tutor is not None else GroundedTutor()

    async def explain(
        self,
        request: TutorRequest,
    ) -> TutorResponse:
        session = await self.diagnostics.get_session(request.session_id)

        builder = LearnerContextBuilder(session.topic_id)

        if request.concept_id not in builder.knowledge.concepts:
            raise HTTPException(
                status_code=404,
                detail="Concept not found in this curriculum.",
            )

        await self.diagnostics.results(request.session_id)

        answers = await self.diagnostics.repository.get_answers(request.session_id)

        context = builder.build(
            request.session_id,
            request.concept_id,
            answers,
        )

        # Context contains detached schema data; release the read transaction.
        await self.diagnostics.database.rollback()

        return await self.tutor.teach(
            context,
            use_ai=request.use_ai,
        )
