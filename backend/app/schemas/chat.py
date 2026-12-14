from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime

class ChatMessageOut(BaseModel):
    id: UUID
    client_id: UUID
    sender_type: str
    message_text: str
    is_escalated: bool
    timestamp: datetime
    
    model_config = ConfigDict(from_attributes=True)

class WsIncomingMessage(BaseModel):
    message_text: str

class WsOutgoingMessage(BaseModel):
    sender_type: str
    message_text: str
    is_escalated: bool
    timestamp: str

class TrainerPresence(BaseModel):
    trainer_id: UUID
    is_active: bool
    last_seen: str | None = None
