from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class MasteryAttempt(Base):
    __tablename__ = "mastery_attempts"

    __table_args__ = (
        CheckConstraint(
            "status IN ('active', 'passed', 'failed')",
            name="ck_mastery_attempt_status",
        ),
        CheckConstraint(
            "(status = 'active' AND completed_at IS NULL) "
            "OR (status IN ('passed', 'failed') "
            "AND completed_at IS NOT NULL)",
            name="ck_mastery_attempt_completion",
        ),
        Index(
            "uq_mastery_active_attempt",
            "session_id",
            "concept_id",
            unique=True,
            sqlite_where=text("status = 'active'"),
        ),
        Index(
            "ix_mastery_session_status",
            "session_id",
            "status",
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
    )

    session_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey(
            "learning_sessions.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    concept_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    bank_version: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default="active",
    )

    option_orders: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
    )

    submission: Mapped[dict | None] = mapped_column(
        JSON(none_as_null=True),
        nullable=True,
    )

    result: Mapped[dict | None] = mapped_column(
        JSON(none_as_null=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        default=lambda: datetime.now(UTC).replace(tzinfo=None),
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime,
        nullable=True,
    )
