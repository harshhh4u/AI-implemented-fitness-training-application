from pydantic import BaseModel, ConfigDict, Field
from uuid import UUID
from typing import Optional


class ClientProfileUpdate(BaseModel):
    """All fields optional — PATCH semantics."""
    target_calories: Optional[int] = Field(None, ge=500, le=10000)
    target_calories_min: Optional[int] = Field(None, ge=500, le=10000)
    target_calories_max: Optional[int] = Field(None, ge=500, le=10000)
    target_protein_g: Optional[int] = Field(None, ge=0, le=1000)
    target_protein_min: Optional[int] = Field(None, ge=0, le=1000)
    target_protein_max: Optional[int] = Field(None, ge=0, le=1000)
    current_split_title: Optional[str] = Field(None, max_length=100)
    active_injuries: Optional[str] = Field(None, max_length=1000)
    trainer_notes: Optional[str] = Field(None, max_length=2000)


class ClientProfileOut(BaseModel):
    target_calories: int
    target_calories_min: Optional[int] = None
    target_calories_max: Optional[int] = None
    target_protein_g: int
    target_protein_min: Optional[int] = None
    target_protein_max: Optional[int] = None
    current_split_title: str
    active_injuries: Optional[str] = None
    trainer_notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class WorkoutPlanCreate(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    exercise_name: str = Field(min_length=1, max_length=200)
    sets: int = Field(ge=1, le=20)
    target_reps: str = Field(min_length=1, max_length=50)
    target_weight_kg: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=500)


class WorkoutPlanOut(BaseModel):
    id: UUID
    day_of_week: int
    exercise_name: str
    sets: int
    target_reps: str
    target_weight_kg: Optional[float] = None
    notes: Optional[str] = None
    client_id: UUID
    trainer_id: UUID

    model_config = ConfigDict(from_attributes=True)


class UnassignedClientOut(BaseModel):
    id: UUID
    email: str

    model_config = ConfigDict(from_attributes=True)


class GeneratedExercise(BaseModel):
    exercise_name: str
    sets: int
    target_reps: str
    target_weight_kg: Optional[float] = None
    notes: Optional[str] = None
    rest_seconds: int
    exercise_type: str  # 'compound' | 'isolation'


class WorkoutGenerateRequest(BaseModel):
    muscle_groups: str = Field(min_length=1, max_length=200)


class WorkoutGenerateResponse(BaseModel):
    exercises: list[GeneratedExercise]
    muscle_groups_detected: list[str]
    unrecognised_groups: list[str]
