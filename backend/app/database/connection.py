from collections.abc import AsyncIterator
from pathlib import Path

from fastapi import Request
from sqlalchemy import event
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import get_settings
from app.database.base import Base
from app.models import diagnostic as diagnostic_models  # noqa: F401
from app.models import mastery as mastery_models  # noqa: F401
from app.models import session as session_models  # noqa: F401


class Database:
    def __init__(self, url: str) -> None:
        parsed = make_url(url)

        if parsed.get_backend_name() == "sqlite":
            database = parsed.database

            if database and database != ":memory:":
                path = Path(database)

                if not path.is_absolute():
                    root = Path(__file__).resolve().parents[2]
                    path = root / path

                path.parent.mkdir(
                    parents=True,
                    exist_ok=True,
                )

                parsed = parsed.set(database=str(path))

        self.engine = create_async_engine(parsed)

        if parsed.get_backend_name() == "sqlite":
            event.listen(
                self.engine.sync_engine,
                "connect",
                self._configure_sqlite,
            )

        self.sessions = async_sessionmaker(
            self.engine,
            expire_on_commit=False,
        )

    @staticmethod
    def _configure_sqlite(
        dbapi_connection,
        connection_record,
    ) -> None:
        cursor = dbapi_connection.cursor()

        try:
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA busy_timeout=5000")
        finally:
            cursor.close()

    async def initialize(self) -> None:
        async with self.engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    async def close(self) -> None:
        await self.engine.dispose()


async def get_database_session(
    request: Request,
) -> AsyncIterator[AsyncSession]:
    async with request.app.state.database.sessions() as session:
        yield session


def create_database() -> Database:
    return Database(get_settings().database_url)
