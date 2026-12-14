import uuid
from sqlalchemy import Column, String, Integer, Text, DateTime, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database import Base


class ClientProfile(Base):
    __tablename__ = "client_profiles"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)
    target_calories = Column(Integer, default=2000)
    target_protein_g = Column(Integer, default=150)
    current_split_title = Column(String, default="Full Body")
    active_injuries = Column(Text, nullable=True)
    trainer_notes = Column(Text, nullable=True)
    target_calories_min = Column(Integer, nullable=True)
    target_calories_max = Column(Integer, nullable=True)
    target_protein_min = Column(Integer, nullable=True)
    target_protein_max = Column(Integer, nullable=True)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
        onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
    )

    user = relationship("User", back_populates="profile")
