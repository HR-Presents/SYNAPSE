from fastapi import APIRouter

from app.api.v1.learning import DatabaseSession
from app.schemas.progress import LearnerProgress
from app.services.progress import ProgressService

router = APIRouter(tags=["Learner Progress"])


@router.get(
    "/progress/{session_id}",
    response_model=LearnerProgress,
    responses={
        404: {"description": "Learning session not found"},
    },
)
async def get_progress(
    session_id: str,
    database: DatabaseSession,
) -> LearnerProgress:
    return await ProgressService(database).progress(session_id)
