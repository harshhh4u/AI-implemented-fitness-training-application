from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import Optional


class WorkoutPlanItem(BaseModel):
    id: UUID
    exercise_name: str
    sets: int
    target_reps: str
    target_weight_kg: Optional[float] = None
    notes: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class DailyLogOut(BaseModel):
    id: UUID
    exercise_name: str
    set_number: int
    weight_kg: Optional[float] = None
    reps: Optional[int] = None
    rpe: Optional[float] = None
    logged_at: datetime
    model_config = ConfigDict(from_attributes=True)


class MacroTargets(BaseModel):
    target_calories: int
    target_calories_min: Optional[int] = None
    target_calories_max: Optional[int] = None
    target_protein_g: int
    target_protein_min: Optional[int] = None
    target_protein_max: Optional[int] = None
    current_split_title: str


class FoodEntry(BaseModel):
    id: UUID
    food_name: str
    calories: int
    protein_g: float
    carbs_g: float
    fat_g: float
    logged_at: datetime
    model_config = ConfigDict(from_attributes=True)


class DailyFoodTotals(BaseModel):
    logged_calories: int
    logged_protein_g: float
    logged_carbs_g: float
    logged_fat_g: float
    entries: list[FoodEntry]


class DailyActivityData(BaseModel):
    steps: int = 0
    water_liters: float = 0.0


class TodayDashboard(BaseModel):
    macro_targets: MacroTargets
    todays_plan: list[WorkoutPlanItem]
    todays_logs: list[DailyLogOut]
    food_totals: DailyFoodTotals
    activity: DailyActivityData = DailyActivityData()
