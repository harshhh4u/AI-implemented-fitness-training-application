import uuid
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Uuid
from datetime import datetime, timezone
from app.database import Base


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    trainer_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"))
    client_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"))
    day_of_week = Column(Integer)  # 0=Mon ... 6=Sun
    exercise_name = Column(String)
    sets = Column(Integer)
    target_reps = Column(String)
    target_weight_kg = Column(Float, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))


class DailyLog(Base):
    __tablename__ = "daily_logs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"))
    workout_plan_id = Column(Uuid(as_uuid=True), ForeignKey("workout_plans.id"), nullable=True)
    exercise_name = Column(String)
    set_number = Column(Integer)
    weight_kg = Column(Float, nullable=True)
    reps = Column(Integer, nullable=True)
    # RPE 1-10 — validated at the schema layer (Pydantic) rather than DB layer
    # because SQLite CHECK constraints can be unreliable across versions
    rpe = Column(Float, nullable=True)
    logged_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    notes = Column(String, nullable=True)
