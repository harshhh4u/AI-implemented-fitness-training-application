from pydantic import BaseModel, ConfigDict, Field
from uuid import UUID
from datetime import datetime
from typing import Optional


class ParsedFoodItem(BaseModel):
    food_name: str
    quantity: float
    unit: str
    weight_g: float
    calories: int
    protein_g: float
    carbs_g: float
    fat_g: float
    is_estimated: Optional[bool] = False


class FoodParseRequest(BaseModel):
    text: str = Field(min_length=1, max_length=500)


class FoodParseResponse(BaseModel):
    items: list[ParsedFoodItem]
    total_calories: int
    total_protein_g: float
    total_carbs_g: float
    total_fat_g: float
    unrecognised: list[str]
    ai_powered: Optional[bool] = False
    alert: Optional[str] = None


class FoodLogCreate(BaseModel):
    food_name: str = Field(min_length=1, max_length=200)
    calories: int = Field(ge=0, le=10000)
    protein_g: float = Field(ge=0.0, le=1000.0)
    carbs_g: float = Field(default=0.0, ge=0.0, le=1000.0)
    fat_g: float = Field(default=0.0, ge=0.0, le=1000.0)


class BulkFoodLogCreate(BaseModel):
    items: list[FoodLogCreate]


class FoodLogOut(BaseModel):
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
    entries: list[FoodLogOut]
