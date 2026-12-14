from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.engines.mastery.engine import PreparedAttempt
from app.models.mastery import MasteryAttempt
from app.schemas.mastery import MasteryResult, MasterySubmit


class MasteryRepository:
    def __init__(self, database: AsyncSession) -> None:
        self.database = database

    async def get(
        self,
        attempt_id: str,
    ) -> MasteryAttempt | None:
        return await self.database.get(
            MasteryAttempt,
            attempt_id,
        )

    async def active(
        self,
        session_id: str,
        concept_id: str,
    ) -> MasteryAttempt | None:
        statement = select(MasteryAttempt).where(
            MasteryAttempt.session_id == session_id,
            MasteryAttempt.concept_id == concept_id,
            MasteryAttempt.status == "active",
        )

        result = await self.database.execute(statement)
        return result.scalar_one_or_none()

    async def mastered(
        self,
        session_id: str,
    ) -> set[str]:
        statement = (
            select(MasteryAttempt.concept_id)
            .where(
                MasteryAttempt.session_id == session_id,
                MasteryAttempt.status == "passed",
            )
            .distinct()
        )

        result = await self.database.execute(statement)
        return set(result.scalars().all())

    async def history(
        self,
        session_id: str,
    ) -> list[MasteryAttempt]:
        statement = (
            select(MasteryAttempt)
            .where(MasteryAttempt.session_id == session_id)
            .order_by(
                MasteryAttempt.created_at,
                MasteryAttempt.id,
            )
        )

        result = await self.database.execute(statement)
        return list(result.scalars().all())

    async def create(
        self,
        attempt: PreparedAttempt,
    ) -> MasteryAttempt:
        record = MasteryAttempt(
            id=attempt.attempt_id,
            session_id=attempt.session_id,
            concept_id=attempt.concept_id,
            bank_version=attempt.bank_version,
            status="active",
            option_orders=attempt.option_orders(),
        )

        self.database.add(record)
        await self.database.flush()

        return record

    async def complete(
        self,
        record: MasteryAttempt,
        submission: MasterySubmit,
        result: MasteryResult,
    ) -> None:
        if record.status != "active":
            raise ValueError("Attempt is already completed.")

        if (
            record.id != submission.attempt_id
            or record.id != result.attempt_id
            or record.session_id != submission.session_id
            or record.session_id != result.session_id
            or record.concept_id != result.concept_id
            or record.bank_version != result.bank_version
        ):
            raise ValueError("Assessment evidence mismatch.")

        record.submission = submission.model_dump(mode="json")

        record.result = result.model_dump(mode="json")

        record.status = "passed" if result.mastery_verified else "failed"

        record.completed_at = datetime.now(UTC).replace(tzinfo=None)

        await self.database.flush()
