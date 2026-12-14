from sqlalchemy.ext.asyncio import AsyncSession

from app.models.session import LearningSession


class SessionRepository:
    def __init__(self, database: AsyncSession) -> None:
        self.database = database

    async def create(
        self,
        topic_id: str,
    ) -> LearningSession:
        session = LearningSession(topic_id=topic_id)

        self.database.add(session)

        await self.database.commit()
        await self.database.refresh(session)

        return session

    async def get(
        self,
        session_id: str,
    ) -> LearningSession | None:
        return await self.database.get(
            LearningSession,
            session_id,
        )
