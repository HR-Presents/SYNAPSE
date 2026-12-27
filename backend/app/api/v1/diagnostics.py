from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_database_session
from app.schemas.diagnostics import (
    DiagnosticAnswer,
    DiagnosticAssessment,
    DiagnosticReceipt,
    DiagnosticResult,
    DiagnosticStart,
)
from app.services.diagnostics import DiagnosticService

router = APIRouter(tags=["Diagnostics"])

DatabaseSession = Annotated[
    AsyncSession,
    Depends(get_database_session),
]


@router.post(
    "/diagnostics/start",
    response_model=DiagnosticAssessment,
)
async def start_diagnostics(
    request: DiagnosticStart,
    database: DatabaseSession,
) -> DiagnosticAssessment:
    return await DiagnosticService(database).start(request.session_id)


@router.post(
    "/diagnostics/answer",
    response_model=DiagnosticReceipt,
)
async def submit_diagnostic_answer(
    request: DiagnosticAnswer,
    database: DatabaseSession,
) -> DiagnosticReceipt:
    return await DiagnosticService(database).submit(request)


@router.get(
    "/diagnostics/{session_id}/results",
    response_model=DiagnosticResult,
)
async def get_diagnostic_results(
    session_id: str,
    database: DatabaseSession,
) -> DiagnosticResult:
    return await DiagnosticService(database).results(session_id)
