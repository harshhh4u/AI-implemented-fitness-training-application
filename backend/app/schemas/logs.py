from pydantic import BaseModel, ConfigDict, field_validator
from uuid import UUID
from datetime import datetime
from typing import Optional


class SetLogCreate(BaseModel):
    exercise_name: str
    set_number: int
    weight_kg: float | None = None
    reps: int | None = None
    rpe: float | None = None  # validated 1-10 below
    workout_plan_id: UUID | None = None
    notes: str | None = None

    @field_validator("rpe")
    @classmethod
    def rpe_must_be_valid(cls, v: float | None) -> float | None:
        if v is not None and not (1.0 <= v <= 10.0):
            raise ValueError("RPE must be between 1 and 10")
        return v


class SetLogOut(BaseModel):
    id: UUID
    client_id: UUID
    exercise_name: str
    set_number: int
    weight_kg: float | None = None
    reps: int | None = None
    rpe: float | None = None
    logged_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ActivityLogUpdate(BaseModel):
    steps: Optional[int] = None
    water_liters: Optional[float] = None
    water_ml: Optional[float] = None
    water: Optional[float] = None


class ActivityLogOut(BaseModel):
    steps: int = 0
    water_liters: float = 0.0
    updated_at: Optional[str] = None
