import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, Float, Integer, Date, ForeignKey, Uuid
from app.database import Base


class DailyActivity(Base):
    __tablename__ = "daily_activity"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    log_date = Column(Date, nullable=False, default=date.today)
    steps = Column(Integer, nullable=True)
    water_liters = Column(Float, nullable=True)
    updated_at = Column(String, nullable=False, default=lambda: datetime.utcnow().isoformat())
