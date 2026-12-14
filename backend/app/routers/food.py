from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import select
from datetime import datetime
from app.database import get_db
from app.dependencies import require_client
from app.models.user import User
from app.models.food_log import FoodLog
from app.schemas.food import (
    FoodParseRequest, FoodParseResponse,
    FoodLogCreate, BulkFoodLogCreate, FoodLogOut, DailyFoodTotals
)
from app.services.gemini_food_parser import parse_food_ai_or_fallback

router = APIRouter(prefix="/food", tags=["food"])


@router.post("/parse", response_model=FoodParseResponse)
def parse_food(
    req: FoodParseRequest,
    current_user: User = Depends(require_client),
):
    result = parse_food_ai_or_fallback(req.text)
    return result


@router.post("/log", response_model=FoodLogOut)
def log_food(
    food_in: FoodLogCreate,
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    entry = FoodLog(
        client_id=current_user.id,
        food_name=food_in.food_name,
        calories=food_in.calories,
        protein_g=food_in.protein_g,
        carbs_g=food_in.carbs_g,
        fat_g=food_in.fat_g,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.post("/log-bulk", response_model=list[FoodLogOut])
def log_food_bulk(
    bulk_in: BulkFoodLogCreate,
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    entries = []
    for item in bulk_in.items:
        entry = FoodLog(
            client_id=current_user.id,
            food_name=item.food_name,
            calories=item.calories,
            protein_g=item.protein_g,
            carbs_g=item.carbs_g,
            fat_g=item.fat_g,
        )
        db.add(entry)
        entries.append(entry)
    db.commit()
    for e in entries:
        db.refresh(e)
    return entries


@router.get("/today", response_model=DailyFoodTotals)
def get_today_food(
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    today_midnight = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    entries = db.execute(
        select(FoodLog)
        .where(FoodLog.client_id == current_user.id)
        .where(FoodLog.logged_at >= today_midnight)
        .order_by(FoodLog.logged_at.desc())
    ).scalars().all()

    return DailyFoodTotals(
        logged_calories=sum(e.calories for e in entries),
        logged_protein_g=sum(e.protein_g for e in entries),
        logged_carbs_g=sum(e.carbs_g for e in entries),
        logged_fat_g=sum(e.fat_g for e in entries),
        entries=entries,
    )


@router.delete("/log/{entry_id}")
def delete_food_entry(
    entry_id: str,
    current_user: User = Depends(require_client),
    db: Session = Depends(get_db),
):
    from uuid import UUID
    from fastapi import HTTPException
    entry = db.execute(
        select(FoodLog).where(
            FoodLog.id == UUID(entry_id),
            FoodLog.client_id == current_user.id,
        )
    ).scalars().first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(entry)
    db.commit()
    return {"deleted": True}
