import sys
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.errors import (
    http_error_handler,
    validation_error_handler,
)
from app.database.connection import Database


def create_app(
    database_url: str | None = None,
    serve_frontend: bool = False,
) -> FastAPI:
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(
        application: FastAPI,
    ) -> AsyncIterator[None]:
        database = Database(
            database_url or settings.database_url,
        )

        application.state.database = database

        try:
            await database.initialize()
            yield
        finally:
            await database.close()

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Adaptive Knowledge Intelligence System developed by HR-Presents."
        ),
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    application.add_exception_handler(
        HTTPException,
        http_error_handler,
    )

    application.add_exception_handler(
        RequestValidationError,
        validation_error_handler,
    )

    application.include_router(
        api_router,
        prefix=settings.api_prefix,
    )

    if serve_frontend:
        frontend = (
            (
                Path(sys._MEIPASS)
                if getattr(sys, "frozen", False)
                else Path(__file__).resolve().parents[2]
            )
            / "frontend"
            / "dist"
        )

        if not (frontend / "index.html").is_file():
            raise RuntimeError("Production frontend has not been built")

        application.mount(
            "/",
            StaticFiles(directory=frontend, html=True),
            name="frontend",
        )

    return application


app = create_app()
