from fastapi import APIRouter, HTTPException

from app.api.v1.learning import DatabaseSession
from app.engines.knowledge.graph import KnowledgeEngine
from app.repositories.mastery import MasteryRepository
from app.repositories.sessions import SessionRepository
from app.schemas.learning import KnowledgeGraph
from app.services.diagnostics import DiagnosticService

router = APIRouter(tags=["Knowledge"])


@router.get(
    "/knowledge-graph/{session_id}",
    response_model=KnowledgeGraph,
)
async def knowledge_graph(
    session_id: str,
    database: DatabaseSession,
) -> KnowledgeGraph:
    session = await SessionRepository(database).get(session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Learning session not found.",
        )

    engine = KnowledgeEngine.for_topic(session.topic_id)

    if session.status not in {"learning", "completed"}:
        return engine.snapshot()

    result = await DiagnosticService(database).results(session_id)

    evidence = {
        concept.concept_id: concept.score
        for concept in result.concepts
        if concept.answered > 0
    }

    mastered = await MasteryRepository(database).mastered(session_id)

    return engine.snapshot(
        evidence=evidence,
        mastered=mastered,
    )
