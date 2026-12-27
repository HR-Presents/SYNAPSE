from fastapi import APIRouter

from app.api.v1.learning import DatabaseSession
from app.schemas.adaptive import LearningPath
from app.services.adaptive import AdaptiveService

router = APIRouter(tags=["Adaptive Learning"])


@router.get(
    "/learning-path/{session_id}",
    response_model=LearningPath,
    responses={
        404: {"description": "Learning session not found"},
        409: {"description": "Diagnostic assessment incomplete"},
    },
)
async def get_learning_path(
    session_id: str,
    database: DatabaseSession,
) -> LearningPath:
    service = AdaptiveService(database)

    return await service.learning_path(session_id)
