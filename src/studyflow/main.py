
from pathlib import Path
from datetime import date
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select
from sqlalchemy.orm import Session

from studyflow.database import get_db
from studyflow.models import Event, Reflection, Task, WeeklyGoal
from studyflow.schemas import (
    EventCreate,
    EventRead,
    EventUpdate,
    ReflectionCreate,
    ReflectionRead,
    ReflectionUpdate,
    TaskCreate,
    TaskRead,
    TaskUpdate,
    WeeklyGoalCreate,
    WeeklyGoalRead,
    WeeklyGoalUpdate,
)

BASE_DIR = Path(__file__).resolve().parents[2]
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="StudyFlow",
    description="Personal planning and productivity application",
    version="1.0.0",
)

app.mount(
    "/static",
    StaticFiles(directory=STATIC_DIR),
    name="static",
)


@app.get("/", include_in_schema=False)
def read_root():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "application": "StudyFlow",
    }


@app.post(
    "/api/tasks",
    response_model=TaskRead,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
):
    task = Task(**task_data.model_dump())

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


@app.get("/api/tasks", response_model=list[TaskRead])
def get_tasks(db: Session = Depends(get_db)):
    query = select(Task).order_by(Task.id)
    tasks = db.scalars(query).all()

    return tasks


@app.get("/api/tasks/{task_id}", response_model=TaskRead)
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )

    return task


@app.put("/api/tasks/{task_id}", response_model=TaskRead)
def update_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )

    for field, value in task_data.model_dump().items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)

    return task


@app.delete("/api/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )

    db.delete(task)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.post(
    "/api/events",
    response_model=EventRead,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    event_data: EventCreate,
    db: Session = Depends(get_db),
):
    event = Event(**event_data.model_dump())

    db.add(event)
    db.commit()
    db.refresh(event)

    return event


@app.get("/api/events", response_model=list[EventRead])
def get_events(
    start_date: date,
    end_date: date,
    db: Session = Depends(get_db),
):
    if end_date < start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date cannot be earlier than start date",
        )

    query = (
        select(Event)
        .where(
            Event.event_date >= start_date,
            Event.event_date <= end_date,
        )
        .order_by(Event.event_date, Event.start_time)
    )

    return db.scalars(query).all()


@app.put("/api/events/{event_id}", response_model=EventRead)
def update_event(
    event_id: int,
    event_data: EventUpdate,
    db: Session = Depends(get_db),
):
    event = db.get(Event, event_id)

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    for field, value in event_data.model_dump().items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)

    return event


@app.delete(
    "/api/events/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
):
    event = db.get(Event, event_id)

    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    db.delete(event)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)

@app.post("/api/reflections", response_model=ReflectionRead)
def save_reflection(
    reflection_data: ReflectionCreate,
    db: Session = Depends(get_db),
):
    if reflection_data.reflection_date.weekday() != 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reflection date must be a Monday",
        )

    reflection = db.scalar(
        select(Reflection).where(
            Reflection.reflection_date == reflection_data.reflection_date
        )
    )

    if reflection is None:
        reflection = Reflection(**reflection_data.model_dump())
        db.add(reflection)
    else:
        for field, value in reflection_data.model_dump().items():
            if field != "reflection_date":
                setattr(reflection, field, value)

    db.commit()
    db.refresh(reflection)

    return reflection


@app.get(
    "/api/reflections/{reflection_date}",
    response_model=ReflectionRead,
)
def get_reflection(
    reflection_date: date,
    db: Session = Depends(get_db),
):
    if reflection_date.weekday() != 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reflection date must be a Monday",
        )

    reflection = db.scalar(
        select(Reflection).where(
            Reflection.reflection_date == reflection_date
        )
    )

    if reflection is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reflection not found",
        )

    return reflection


@app.put(
    "/api/reflections/{reflection_date}",
    response_model=ReflectionRead,
)
def update_reflection(
    reflection_date: date,
    reflection_data: ReflectionUpdate,
    db: Session = Depends(get_db),
):
    if reflection_date.weekday() != 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reflection date must be a Monday",
        )

    reflection = db.scalar(
        select(Reflection).where(
            Reflection.reflection_date == reflection_date
        )
    )

    if reflection is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reflection not found",
        )

    for field, value in reflection_data.model_dump().items():
        setattr(reflection, field, value)

    db.commit()
    db.refresh(reflection)

    return reflection
@app.post("/api/weekly-goals", response_model=WeeklyGoalRead)
def create_weekly_goal(
    goal_data: WeeklyGoalCreate,
    db: Session = Depends(get_db),
):
    if goal_data.week_start.weekday() != 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Week start must be a Monday",
        )

    existing_goal = db.scalar(
        select(WeeklyGoal).where(
            WeeklyGoal.week_start == goal_data.week_start
        )
    )

    if existing_goal:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A goal for this week already exists",
        )

    goal = WeeklyGoal(**goal_data.model_dump())

    db.add(goal)
    db.commit()
    db.refresh(goal)

    return goal


@app.get("/api/weekly-goals", response_model=list[WeeklyGoalRead])
def get_weekly_goals(
    week_start: date,
    db: Session = Depends(get_db),
):
    if week_start.weekday() != 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Week start must be a Monday",
        )

    goals = db.scalars(
        select(WeeklyGoal)
        .where(WeeklyGoal.week_start == week_start)
        .order_by(WeeklyGoal.created_at)
    ).all()

    return goals


@app.put("/api/weekly-goals/{goal_id}", response_model=WeeklyGoalRead)
def update_weekly_goal(
    goal_id: int,
    goal_data: WeeklyGoalUpdate,
    db: Session = Depends(get_db),
):
    goal = db.get(WeeklyGoal, goal_id)

    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Weekly goal not found",
        )

    update_data = goal_data.model_dump(exclude={"is_primary"})

    for field, value in update_data.items():
        setattr(goal, field, value)

    db.commit()
    db.refresh(goal)

    return goal


@app.delete("/api/weekly-goals/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_weekly_goal(
    goal_id: int,
    db: Session = Depends(get_db),
):
    goal = db.get(WeeklyGoal, goal_id)

    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Weekly goal not found",
        )

    db.delete(goal)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
