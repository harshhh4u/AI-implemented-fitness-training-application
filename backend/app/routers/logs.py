from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select
from datetime import date, datetime
from app.database import get_db
from app.dependencies import require_client
from app.models.user import User
from app.models.workout import DailyLog
from app.models.daily_activity import DailyActivity
from app.schemas.logs import SetLogCreate, SetLogOut, ActivityLogUpdate, ActivityLogOut

router = APIRouter(prefix="/logs", tags=["logs"])


@router.post("/set", response_model=SetLogOut)
def log_set(
    set_in: SetLogCreate,
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    new_log = DailyLog(
        client_id=current_user.id,
        workout_plan_id=set_in.workout_plan_id,
        exercise_name=set_in.exercise_name,
        set_number=set_in.set_number,
        weight_kg=set_in.weight_kg,
        reps=set_in.reps,
        rpe=set_in.rpe,
        notes=set_in.notes,
    )
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    return new_log


@router.get("/history", response_model=list[SetLogOut])
def get_history(
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    logs = db.execute(
        select(DailyLog)
        .where(DailyLog.client_id == current_user.id)
        .order_by(DailyLog.logged_at.desc())
        .limit(50)
    ).scalars().all()
    return logs


@router.post("/activity", response_model=ActivityLogOut)
@router.put("/activity", response_model=ActivityLogOut)
def update_activity(
    activity_in: ActivityLogUpdate,
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    today = date.today()
    record = db.execute(
        select(DailyActivity)
        .where(DailyActivity.client_id == current_user.id)
        .where(DailyActivity.log_date == today)
    ).scalars().first()

    # Normalize water value (liters vs ml)
    water_val = activity_in.water_liters
    if water_val is None and activity_in.water_ml is not None:
        water_val = round(activity_in.water_ml / 1000.0, 2)
    elif water_val is None and activity_in.water is not None:
        water_val = activity_in.water

    if not record:
        record = DailyActivity(
            client_id=current_user.id,
            log_date=today,
            steps=activity_in.steps or 0,
            water_liters=water_val or 0.0,
            updated_at=datetime.utcnow().isoformat(),
        )
        db.add(record)
    else:
        if activity_in.steps is not None:
            record.steps = activity_in.steps
        if water_val is not None:
            record.water_liters = water_val
        record.updated_at = datetime.utcnow().isoformat()

    db.commit()
    db.refresh(record)
    return ActivityLogOut(
        steps=record.steps or 0,
        water_liters=record.water_liters or 0.0,
        updated_at=record.updated_at,
    )

@router.get("/activity/today", response_model=ActivityLogOut)
def get_today_activity(
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    today = date.today()
    record = db.execute(
        select(DailyActivity)
        .where(DailyActivity.client_id == current_user.id)
        .where(DailyActivity.log_date == today)
    ).scalars().first()

    if not record:
        return ActivityLogOut(steps=0, water_liters=0.0)

    return ActivityLogOut(
        steps=record.steps or 0,
        water_liters=record.water_liters or 0.0,
        updated_at=record.updated_at,
    )
