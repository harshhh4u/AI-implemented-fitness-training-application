"""
Trainer Router — endpoints for managing the trainer's client roster.

Endpoints:
  GET  /trainer/clients                           — all assigned clients
  GET  /trainer/clients/unassigned                — clients with no trainer
  POST /trainer/client/{client_id}/assign         — claim a client
  GET  /trainer/client/{client_id}/logs/today     — today's workout logs
  GET  /trainer/client/{client_id}/profile        — client profile
  PATCH /trainer/client/{client_id}/profile       — update client profile
  GET  /trainer/client/{client_id}/plan           — full workout plan
  POST /trainer/client/{client_id}/plan           — add a plan entry
  DELETE /trainer/plan/{plan_id}                  — remove a plan entry
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.database import get_db
from app.dependencies import require_trainer
from app.models.user import User
from app.models.client_profile import ClientProfile
from app.models.workout import WorkoutPlan, DailyLog
from app.schemas.dashboard import DailyLogOut
from app.schemas.trainer import (
    ClientProfileUpdate, ClientProfileOut,
    WorkoutPlanCreate, WorkoutPlanOut,
    UnassignedClientOut,
    WorkoutGenerateRequest, WorkoutGenerateResponse, GeneratedExercise,
)
from app.services.workout_generator import generate_workout
from datetime import datetime
import uuid as uuid_lib

router = APIRouter(prefix="/trainer", tags=["trainer"])


# ---------------------------------------------------------------------------
# Helper — verify the target client belongs to this trainer
# ---------------------------------------------------------------------------
def _get_owned_client(client_id: uuid_lib.UUID, trainer: User, db: Session) -> User:
    client = db.execute(
        select(User).where(
            User.id == client_id,
            User.assigned_trainer_id == trainer.id,
        )
    ).scalars().first()
    if not client:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Client not found or not assigned to you",
        )
    return client


# ---------------------------------------------------------------------------
# Roster
# ---------------------------------------------------------------------------
@router.get("/clients")
def get_clients(
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    clients = db.execute(
        select(User).where(User.assigned_trainer_id == current_user.id)
    ).scalars().all()

    result = []
    for c in clients:
        profile = db.execute(
            select(ClientProfile).where(ClientProfile.user_id == c.id)
        ).scalars().first()
        result.append({
            "id": str(c.id),
            "email": c.email,
            "profile": {
                "current_split_title": profile.current_split_title if profile else None,
                "target_calories": profile.target_calories if profile else None,
                "target_protein_g": profile.target_protein_g if profile else None,
                "active_injuries": profile.active_injuries if profile else None,
                "trainer_notes": profile.trainer_notes if profile else None,
            } if profile else None,
        })
    return result


@router.get("/clients/unassigned", response_model=list[UnassignedClientOut])
def get_unassigned_clients(
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    """Return all CLIENT users who have no trainer assigned yet."""
    clients = db.execute(
        select(User).where(
            User.role == "CLIENT",
            User.assigned_trainer_id == None,  # noqa: E711
        )
    ).scalars().all()
    return clients


# ---------------------------------------------------------------------------
# Assign
# ---------------------------------------------------------------------------
@router.post("/client/{client_id}/assign")
def assign_client(
    client_id: uuid_lib.UUID,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    """Claim an unassigned client. Idempotent if already assigned to this trainer."""
    client = db.execute(select(User).where(User.id == client_id)).scalars().first()
    if not client or client.role != "CLIENT":
        raise HTTPException(status_code=404, detail="Client not found")
    if client.assigned_trainer_id and client.assigned_trainer_id != current_user.id:
        raise HTTPException(
            status_code=409, detail="Client is already assigned to another trainer"
        )
    client.assigned_trainer_id = current_user.id
    db.commit()
    return {"assigned": True, "client_id": str(client_id)}


# ---------------------------------------------------------------------------
# Client Profile
# ---------------------------------------------------------------------------
@router.get("/client/{client_id}/profile", response_model=ClientProfileOut)
def get_client_profile(
    client_id: uuid_lib.UUID,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    _get_owned_client(client_id, current_user, db)
    profile = db.execute(
        select(ClientProfile).where(ClientProfile.user_id == client_id)
    ).scalars().first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


@router.patch("/client/{client_id}/profile", response_model=ClientProfileOut)
def update_client_profile(
    client_id: uuid_lib.UUID,
    update: ClientProfileUpdate,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    """Partial update (PATCH) of a client's profile — only provided fields change."""
    _get_owned_client(client_id, current_user, db)
    profile = db.execute(
        select(ClientProfile).where(ClientProfile.user_id == client_id)
    ).scalars().first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Apply only the fields that were explicitly provided
    data = update.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(profile, field, value)

    db.commit()
    db.refresh(profile)
    return profile


# ---------------------------------------------------------------------------
# Workout Plan
# ---------------------------------------------------------------------------
@router.get("/client/{client_id}/plan", response_model=list[WorkoutPlanOut])
def get_client_plan(
    client_id: uuid_lib.UUID,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    _get_owned_client(client_id, current_user, db)
    plans = db.execute(
        select(WorkoutPlan)
        .where(WorkoutPlan.client_id == client_id)
        .order_by(WorkoutPlan.day_of_week)
    ).scalars().all()
    return plans


@router.post("/client/{client_id}/plan", response_model=WorkoutPlanOut)
def add_plan_entry(
    client_id: uuid_lib.UUID,
    plan_in: WorkoutPlanCreate,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    _get_owned_client(client_id, current_user, db)
    entry = WorkoutPlan(
        trainer_id=current_user.id,
        client_id=client_id,
        day_of_week=plan_in.day_of_week,
        exercise_name=plan_in.exercise_name,
        sets=plan_in.sets,
        target_reps=plan_in.target_reps,
        target_weight_kg=plan_in.target_weight_kg,
        notes=plan_in.notes,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/plan/{plan_id}")
def delete_plan_entry(
    plan_id: uuid_lib.UUID,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    entry = db.execute(
        select(WorkoutPlan).where(
            WorkoutPlan.id == plan_id,
            WorkoutPlan.trainer_id == current_user.id,
        )
    ).scalars().first()
    if not entry:
        raise HTTPException(status_code=404, detail="Plan entry not found")
    db.delete(entry)
    db.commit()
    return {"deleted": True}


# ---------------------------------------------------------------------------
# Today's Logs (for trainer view)
# ---------------------------------------------------------------------------
@router.get("/client/{client_id}/logs/today", response_model=list[DailyLogOut])
def get_client_logs_today(
    client_id: uuid_lib.UUID,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    _get_owned_client(client_id, current_user, db)
    today = datetime.now()
    today_midnight = today.replace(hour=0, minute=0, second=0, microsecond=0)
    logs = db.execute(
        select(DailyLog)
        .where(DailyLog.client_id == client_id)
        .where(DailyLog.logged_at >= today_midnight)
    ).scalars().all()
    return logs


@router.post("/client/{client_id}/generate-workout", response_model=WorkoutGenerateResponse)
def generate_workout_plan(
    client_id: uuid_lib.UUID,
    req: WorkoutGenerateRequest,
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
):
    """Generate an offline exercise routine for the given muscle groups."""
    _get_owned_client(client_id, current_user, db)
    result = generate_workout(req.muscle_groups)
    return WorkoutGenerateResponse(
        exercises=[GeneratedExercise(**e) for e in result['exercises']],
        muscle_groups_detected=result['muscle_groups_detected'],
        unrecognised_groups=result['unrecognised_groups'],
    )
