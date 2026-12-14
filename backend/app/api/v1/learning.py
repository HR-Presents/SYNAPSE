from datetime import UTC
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.curriculum.catalog import get_topic, list_topics
from app.database.connection import get_database_session
from app.models.session import LearningSession
from app.repositories.sessions import SessionRepository
from app.schemas.learning import Session, SessionCreate, Topic

router = APIRouter(tags=["Learning"])

DatabaseSession = Annotated[
    AsyncSession,
    Depends(get_database_session),
]


def serialize_session(record: LearningSession) -> Session:
    return Session(
        id=record.id,
        topic_id=record.topic_id,
        status=record.status,
        created_at=record.created_at.replace(tzinfo=UTC),
    )


@router.get("/topics", response_model=list[Topic])
async def topics() -> list[Topic]:
    return list_topics()


@router.post(
    "/sessions",
    response_model=Session,
    status_code=201,
)
async def create_session(
    payload: SessionCreate,
    database: DatabaseSession,
) -> Session:
    if get_topic(payload.topic_id) is None:
        raise HTTPException(
            status_code=404,
            detail="Learning topic not found.",
        )

    record = await SessionRepository(database).create(
        payload.topic_id,
    )

    return serialize_session(record)


@router.get(
    "/sessions/{session_id}",
    response_model=Session,
)
async def read_session(
    session_id: str,
    database: DatabaseSession,
) -> Session:
    record = await SessionRepository(database).get(
        session_id,
    )

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Learning session not found.",
        )

    return serialize_session(record)
