from datetime import date, datetime, time
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator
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
    is_primary: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )



class Reflection(Base):
    """Model for weekly reflections."""

    __tablename__ = "reflections"

    __table_args__ = (
        CheckConstraint(
            "productivity_rating IS NULL OR "
            "productivity_rating BETWEEN 1 AND 5",
            name="check_reflection_rating",
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    # Дата понедельника недели
    reflection_date: Mapped[Date] = mapped_column(
        Date,
        nullable=False,
        unique=True,
        index=True,
    )

    # Что получилось
    achievements: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Что не получилось
    difficulties: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Что стоит улучшить
    improvements: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Что перенести на следующую неделю
    next_week_plan: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Общие впечатления
    impressions: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Оценка продуктивности от 1 до 5
    productivity_rating: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    # Старое поле оставляем для совместимости
    mood: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
class WeeklyGoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    week_start: date


class WeeklyGoalUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    is_completed: bool


class WeeklyGoalRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    week_start: date
    is_completed: bool
    is_primary: bool
    created_at: datetime
