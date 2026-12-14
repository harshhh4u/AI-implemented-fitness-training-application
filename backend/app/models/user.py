import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, default="CLIENT")
    assigned_trainer_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    profile = relationship("ClientProfile", back_populates="user", uselist=False)
    clients = relationship("User", backref="trainer", remote_side=[id])
    chat_messages = relationship(
        "ChatMessage", back_populates="client", foreign_keys="[ChatMessage.client_id]"
    )
