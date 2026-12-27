from fastapi import APIRouter

from app.api.v1.learning import DatabaseSession
from app.schemas.mastery import (
    MasteryAssessment,
    MasteryResult,
    MasteryStart,
    MasterySubmit,
)
from app.services.mastery import MasteryService

router = APIRouter(tags=["Mastery Intelligence"])


@router.post(
    "/mastery/start",
    response_model=MasteryAssessment,
    responses={
        404: {
            "description": "Session or concept not found",
        },
        409: {
            "description": "Concept is not eligible for assessment",
        },
    },
)
async def start_mastery(
    request: MasteryStart,
    database: DatabaseSession,
) -> MasteryAssessment:
    return await MasteryService(database).start(request)


@router.post(
    "/mastery/submit",
    response_model=MasteryResult,
    responses={
        400: {
            "description": "Invalid assessment submission",
        },
        404: {
            "description": "Session or attempt not found",
        },
        409: {
            "description": "Assessment is not active",
        },
    },
)
async def submit_mastery(
    request: MasterySubmit,
    database: DatabaseSession,
) -> MasteryResult:
    return await MasteryService(database).submit(request)


@router.get(
    "/mastery/{session_id}/attempts/{attempt_id}",
    response_model=MasteryResult,
    responses={
        404: {
            "description": "Session or attempt not found",
        },
        409: {
            "description": "Assessment attempt is incomplete",
        },
    },
)
async def get_mastery_result(
    session_id: str,
    attempt_id: str,
    database: DatabaseSession,
) -> MasteryResult:
    return await MasteryService(database).result(
        session_id,
        attempt_id,
    )


@router.post(
    "/mastery/retention/start",
    response_model=MasteryAssessment,
    responses={
        404: {
            "description": "Session or concept not found",
        },
        409: {
            "description": "Previously verified mastery required",
        },
    },
)
async def start_retention(
    request: MasteryStart,
    database: DatabaseSession,
) -> MasteryAssessment:
    return await MasteryService(database).start(
        request,
        retention=True,
    )
