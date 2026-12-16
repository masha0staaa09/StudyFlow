from datetime import date, datetime, time
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Integer,
    String,
    Text,
    Time,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from studyflow.database import Base


class Task(Base):
    """Model for personal tasks."""

    __tablename__ = "tasks"

    __table_args__ = (
        CheckConstraint(
            "priority IN ('low', 'medium', 'high')",
            name="check_task_priority",
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )
    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    due_date: Mapped[Date | None] = mapped_column(
        Date,
        nullable=True,
    )
    priority: Mapped[str] = mapped_column(
        String(10),
        default="medium",
        nullable=False,
    )
    is_completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class Event(Base):
    """Model for calendar events."""

    __tablename__ = "events"

    __table_args__ = (
        CheckConstraint(
            "end_time > start_time",
            name="check_event_time",
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )
    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    event_date: Mapped[Date] = mapped_column(
        Date,
        nullable=False,
        index=True,
    )
    start_time: Mapped[Time] = mapped_column(
        Time,
        nullable=False,
    )
    end_time: Mapped[Time] = mapped_column(
        Time,
        nullable=False,
    )


class WeeklyGoal(Base):
    """Model for weekly goals."""

    __tablename__ = "weekly_goals"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )
    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    week_start: Mapped[Date] = mapped_column(
        Date,
        nullable=False,
        index=True,
    )
    is_completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class Reflection(Base):
    """Model for daily reflections."""

    __tablename__ = "reflections"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )
    reflection_date: Mapped[Date] = mapped_column(
        Date,
        nullable=False,
        unique=True,
        index=True,
    )
    achievements: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    unfinished_tasks: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    improvements: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    mood: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
