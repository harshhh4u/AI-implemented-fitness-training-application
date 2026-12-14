import uuid
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, Uuid
from datetime import datetime, timezone
from app.database import Base


class FoodLog(Base):
    """
    Tracks individual food/meal entries for a client.
    Each entry records a named meal/food item with its calorie and protein content.
    Used to compute daily macro progress shown in the DailyFuel widget.
    """
    __tablename__ = "food_logs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=False)
    food_name = Column(String, nullable=False)
    calories = Column(Integer, nullable=False, default=0)
    protein_g = Column(Float, nullable=False, default=0.0)
    carbs_g = Column(Float, nullable=False, default=0.0)
    fat_g = Column(Float, nullable=False, default=0.0)
    logged_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
    )
