from fastapi import APIRouter

from app.api.v1.learning import DatabaseSession
from app.schemas.misconceptions import MisconceptionReport
from app.services.misconceptions import MisconceptionService

router = APIRouter(tags=["Misconceptions"])


@router.get(
    "/misconceptions/{session_id}",
    response_model=MisconceptionReport,
    responses={
        404: {"description": "Learning session not found"},
        409: {"description": "Diagnostic assessment incomplete"},
    },
)
async def get_misconceptions(
    session_id: str,
    database: DatabaseSession,
) -> MisconceptionReport:
    service = MisconceptionService(database)

    return await service.report(session_id)
