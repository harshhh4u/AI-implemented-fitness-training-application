from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select
from datetime import datetime, date
from app.database import get_db
from app.dependencies import require_client
from app.models.user import User
from app.models.client_profile import ClientProfile
from app.models.workout import WorkoutPlan, DailyLog
from app.models.food_log import FoodLog
from app.models.daily_activity import DailyActivity
from app.schemas.dashboard import (
    TodayDashboard, MacroTargets, WorkoutPlanItem,
    DailyLogOut, FoodEntry, DailyFoodTotals, DailyActivityData,
)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/today", response_model=TodayDashboard)
def get_today_dashboard(current_user: User = Depends(require_client), db: Session = Depends(get_db)):
    profile = db.execute(
        select(ClientProfile).where(ClientProfile.user_id == current_user.id)
    ).scalars().first()

    macro_targets = MacroTargets(
        target_calories=profile.target_calories if profile else 2000,
        target_calories_min=profile.target_calories_min if profile else None,
        target_calories_max=profile.target_calories_max if profile else None,
        target_protein_g=profile.target_protein_g if profile else 150,
        target_protein_min=profile.target_protein_min if profile else None,
        target_protein_max=profile.target_protein_max if profile else None,
        current_split_title=profile.current_split_title if profile else "Full Body",
    )

    today = datetime.now()
    weekday = today.weekday()

    todays_plan = db.execute(
        select(WorkoutPlan)
        .where(WorkoutPlan.client_id == current_user.id)
        .where(WorkoutPlan.day_of_week == weekday)
    ).scalars().all()

    today_midnight = today.replace(hour=0, minute=0, second=0, microsecond=0)

    todays_logs = db.execute(
        select(DailyLog)
        .where(DailyLog.client_id == current_user.id)
        .where(DailyLog.logged_at >= today_midnight)
    ).scalars().all()

    # Food logs for today
    food_entries = db.execute(
        select(FoodLog)
        .where(FoodLog.client_id == current_user.id)
        .where(FoodLog.logged_at >= today_midnight)
        .order_by(FoodLog.logged_at.desc())
    ).scalars().all()

    total_calories = sum(f.calories for f in food_entries)
    total_protein = sum(f.protein_g for f in food_entries)
    total_carbs = sum(f.carbs_g for f in food_entries)
    total_fat = sum(f.fat_g for f in food_entries)

    # Activity for today
    act_today = db.execute(
        select(DailyActivity)
        .where(DailyActivity.client_id == current_user.id)
        .where(DailyActivity.log_date == date.today())
    ).scalars().first()

    return TodayDashboard(
        macro_targets=macro_targets,
        todays_plan=[WorkoutPlanItem.model_validate(p) for p in todays_plan],
        todays_logs=[DailyLogOut.model_validate(l) for l in todays_logs],
        food_totals=DailyFoodTotals(
            logged_calories=total_calories,
            logged_protein_g=total_protein,
            logged_carbs_g=total_carbs,
            logged_fat_g=total_fat,
            entries=[FoodEntry.model_validate(f) for f in food_entries],
        ),
        activity=DailyActivityData(
            steps=act_today.steps if act_today and act_today.steps else 0,
            water_liters=act_today.water_liters if act_today and act_today.water_liters else 0.0,
        ),
    )
