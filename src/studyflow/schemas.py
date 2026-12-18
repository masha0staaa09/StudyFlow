
from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    due_date: date | None = None
    priority: Literal["low", "medium", "high"] = "medium"


class TaskUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    due_date: date | None = None
    priority: Literal["low", "medium", "high"]
    is_completed: bool


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    due_date: date | None
    priority: str
    is_completed: bool
    created_at: datetime


class EventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    event_date: date
    start_time: time
    end_time: time

    @model_validator(mode="after")
    def validate_time_range(self):
        if self.end_time <= self.start_time:
            raise ValueError("End time must be later than start time")
        return self


class EventUpdate(EventCreate):
    pass


class EventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    event_date: date
    start_time: time
    end_time: time

class ReflectionCreate(BaseModel):
    reflection_date: date
    achievements: str | None = None
    difficulties: str | None = None
    improvements: str | None = None
    next_week_plan: str | None = None
    impressions: str | None = None
    productivity_rating: int | None = Field(default=None, ge=1, le=5)


class ReflectionUpdate(BaseModel):
    achievements: str | None = None
    difficulties: str | None = None
    improvements: str | None = None
    next_week_plan: str | None = None
    impressions: str | None = None
    productivity_rating: int | None = Field(default=None, ge=1, le=5)


class ReflectionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    reflection_date: date
    achievements: str | None
    difficulties: str | None
    improvements: str | None
    next_week_plan: str | None
    impressions: str | None
    productivity_rating: int | None
    created_at: datetime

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
    created_at: datetime
