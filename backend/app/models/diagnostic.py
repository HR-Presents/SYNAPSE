from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class DiagnosticResponse(Base):
    __tablename__ = "diagnostic_responses"

    __table_args__ = (
        CheckConstraint(
            "selected_index BETWEEN 0 AND 3",
            name="ck_diagnostic_selected_index",
        ),
        CheckConstraint(
            "confidence BETWEEN 0 AND 1",
            name="ck_diagnostic_confidence",
        ),
    )

    session_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("learning_sessions.id", ondelete="CASCADE"),
        primary_key=True,
    )

    question_id: Mapped[str] = mapped_column(
        String(100),
        primary_key=True,
    )

    selected_index: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    confidence: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        default=lambda: datetime.now(UTC).replace(tzinfo=None),
    )


class DiagnosticOptionOrder(Base):
    """Persistent display ordering for a diagnostic session."""

    __tablename__ = "diagnostic_option_orders"

    session_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("learning_sessions.id", ondelete="CASCADE"),
        primary_key=True,
    )

    option_orders: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
    )
