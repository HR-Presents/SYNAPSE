from fastapi import APIRouter

from app.api.v1.adaptive import router as adaptive_router
from app.api.v1.curriculum import router as curriculum_router
from app.api.v1.diagnostics import router as diagnostics_router
from app.api.v1.health import router as health_router
from app.api.v1.knowledge import router as knowledge_router
from app.api.v1.learning import router as learning_router
from app.api.v1.mastery import router as mastery_router
from app.api.v1.misconceptions import router as misconceptions_router
from app.api.v1.progress import router as progress_router
from app.api.v1.studio import router as studio_router
from app.api.v1.tutor import router as tutor_router

api_router = APIRouter()

api_router.include_router(health_router)
api_router.include_router(learning_router)
api_router.include_router(knowledge_router)
api_router.include_router(diagnostics_router)
api_router.include_router(misconceptions_router)
api_router.include_router(adaptive_router)
api_router.include_router(tutor_router)
api_router.include_router(mastery_router)

api_router.include_router(progress_router)

api_router.include_router(curriculum_router)

api_router.include_router(studio_router)
