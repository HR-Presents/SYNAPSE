from fastapi import APIRouter

from app.api.v1.learning import DatabaseSession
from app.schemas.teaching import TutorRequest, TutorResponse
from app.services.tutor import TutorService

router = APIRouter(tags=["AI Tutor"])


@router.post(
    "/tutor/explain",
    response_model=TutorResponse,
    responses={
        404: {"description": "Session or curriculum concept not found"},
        409: {"description": "Diagnostic assessment incomplete"},
    },
)
async def explain(
    request: TutorRequest,
    database: DatabaseSession,
) -> TutorResponse:
    service = TutorService(database)

    return await service.explain(request)
