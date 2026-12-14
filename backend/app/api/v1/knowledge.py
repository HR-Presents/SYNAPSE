from fastapi import APIRouter, HTTPException

from app.api.v1.learning import DatabaseSession
from app.engines.knowledge.graph import KnowledgeEngine
from app.repositories.sessions import SessionRepository
from app.schemas.learning import KnowledgeGraph

router = APIRouter(tags=["Knowledge"])


@router.get(
    "/knowledge-graph/{session_id}",
    response_model=KnowledgeGraph,
)
async def knowledge_graph(
    session_id: str,
    database: DatabaseSession,
) -> KnowledgeGraph:
    session = await SessionRepository(database).get(
        session_id,
    )

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Learning session not found.",
        )

    engine = KnowledgeEngine.for_topic(
        session.topic_id,
    )

    return engine.snapshot()
