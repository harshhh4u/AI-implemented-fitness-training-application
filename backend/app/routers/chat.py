"""
Chat router — REST history endpoint + WebSocket real-time chat.

WebSocket flow:
  1. Client sends  { "message_text": "..." }
  2. We save the CLIENT message with a sync DB session.
  3. Check in-memory presence: is the assigned trainer active?
       YES → save message, broadcast to any trainer connections in this room.
       NO  → call the AI service (run in thread pool to avoid blocking the
             event loop), save the AI reply, send it back to the client.
  4. Trainer messages update presence and are broadcast to all other
     connections in the same room (client side).
"""

import json
import uuid
from typing import Dict, List

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from sqlalchemy import select

from app.database import get_db, SessionLocal
from app.dependencies import get_current_user
from app.models.user import User
from app.models.chat import ChatMessage
from app.models.client_profile import ClientProfile
from app.schemas.chat import ChatMessageOut
from app.services.presence_service import presence_service
from app.services.ai_service import ai_service

router = APIRouter(prefix="/chat", tags=["chat"])

# In-memory connection registry: client_id (str) → list of open WebSockets
active_connections: Dict[str, List[WebSocket]] = {}


# ---------------------------------------------------------------------------
# REST — history
# ---------------------------------------------------------------------------
@router.get("/history/{client_id}", response_model=list[ChatMessageOut])
def get_chat_history(
    client_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    messages = db.execute(
        select(ChatMessage)
        .where(ChatMessage.client_id == client_id)
        .order_by(ChatMessage.timestamp.desc())
        .limit(100)
    ).scalars().all()
    return messages


# ---------------------------------------------------------------------------
# WebSocket
# ---------------------------------------------------------------------------
@router.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await websocket.accept()

    # Register connection
    active_connections.setdefault(client_id, []).append(websocket)

    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            text: str = data.get("message_text", "").strip()
            sender: str = data.get("sender_type", "CLIENT")

            if not text:
                continue

            # Use a fresh synchronous session per message (thread-safe for SQLite)
            with SessionLocal() as db:
                client_uuid = uuid.UUID(client_id)

                # Persist the incoming message
                msg = ChatMessage(
                    client_id=client_uuid,
                    sender_type=sender,
                    message_text=text,
                )
                db.add(msg)
                db.commit()
                db.refresh(msg)

                if sender == "CLIENT":
                    # Look up the assigned trainer
                    user = db.execute(
                        select(User).where(User.id == client_uuid)
                    ).scalars().first()

                    trainer_id = str(user.assigned_trainer_id) if (user and user.assigned_trainer_id) else None
                    trainer_active = await presence_service.is_active(trainer_id) if trainer_id else False

                    if trainer_active:
                        # Broadcast to any other sockets in this room (trainer side)
                        for conn in active_connections.get(client_id, []):
                            if conn is not websocket:
                                await conn.send_json({
                                    "sender_type": "CLIENT",
                                    "message_text": text,
                                    "is_escalated": False,
                                    "timestamp": msg.timestamp.isoformat(),
                                })
                    else:
                        # AI fallback — fetch profile, run LLM in thread pool
                        profile = db.execute(
                            select(ClientProfile).where(ClientProfile.user_id == client_uuid)
                        ).scalars().first()

                        # generate_response is an async method — await it directly.
                        ai_text = await ai_service.generate_response(text, profile)

                        ai_msg = ChatMessage(
                            client_id=client_uuid,
                            sender_type="AI",
                            message_text=ai_text,
                            is_escalated=False,
                        )
                        db.add(ai_msg)
                        db.commit()
                        db.refresh(ai_msg)

                        await websocket.send_json({
                            "sender_type": "AI",
                            "message_text": ai_text,
                            "is_escalated": False,
                            "timestamp": ai_msg.timestamp.isoformat(),
                        })

                elif sender == "TRAINER":
                    # Update presence so the idle timer resets
                    user = db.execute(
                        select(User).where(User.id == client_uuid)
                    ).scalars().first()
                    if user and user.assigned_trainer_id:
                        await presence_service.set_active(str(user.assigned_trainer_id))

                    # Broadcast trainer message to all other connections in room
                    for conn in active_connections.get(client_id, []):
                        if conn is not websocket:
                            await conn.send_json({
                                "sender_type": "TRAINER",
                                "message_text": text,
                                "is_escalated": False,
                                "timestamp": msg.timestamp.isoformat(),
                            })

    except WebSocketDisconnect:
        room = active_connections.get(client_id, [])
        if websocket in room:
            room.remove(websocket)
        if not room:
            active_connections.pop(client_id, None)
