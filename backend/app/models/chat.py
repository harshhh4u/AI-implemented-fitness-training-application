import uuid
from sqlalchemy import Column, String, Text, Boolean, DateTime, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database import Base


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"))
    sender_type = Column(String, nullable=False)  # 'CLIENT' | 'TRAINER' | 'AI'
    message_text = Column(Text, nullable=False)
    is_escalated = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    client = relationship("User", back_populates="chat_messages", foreign_keys=[client_id])
