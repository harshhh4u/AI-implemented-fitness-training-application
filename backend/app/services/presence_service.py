"""
In-Memory Presence Service — replaces Redis for local development.

Tracks trainer activity using a plain Python dict with timestamps.
The same interface is preserved so swapping back to Redis later
only requires changing this file (and re-adding redis to requirements.txt).

Behavior:
  - set_active(trainer_id)  → stamps the trainer as active right now
  - is_active(trainer_id)   → True if last stamp was < TRAINER_IDLE_TIMEOUT_SECONDS ago
  - update_last_seen()      → stores ISO timestamp string for display
  - get_last_seen()         → returns that string (or None)
  - close()                 → no-op (Redis compat)
"""

from datetime import datetime, timezone
from typing import Optional
from app.config import settings


class InMemoryPresenceService:
    def __init__(self) -> None:
        # trainer_id -> UTC epoch float of last activity
        self._active_timestamps: dict[str, float] = {}
        # trainer_id -> ISO-8601 string for display
        self._last_seen: dict[str, str] = {}

    def _now_epoch(self) -> float:
        return datetime.now(timezone.utc).timestamp()

    def _now_iso(self) -> str:
        return datetime.now(timezone.utc).isoformat()

    async def set_active(self, trainer_id: str) -> None:
        """Mark the trainer as active right now (resets the idle countdown)."""
        self._active_timestamps[trainer_id] = self._now_epoch()
        await self.update_last_seen(trainer_id)

    async def is_active(self, trainer_id: str) -> bool:
        """Return True if the trainer's last activity was within the idle window."""
        last = self._active_timestamps.get(trainer_id)
        if last is None:
            return False
        elapsed = self._now_epoch() - last
        return elapsed < settings.TRAINER_IDLE_TIMEOUT_SECONDS

    async def get_last_seen(self, trainer_id: str) -> Optional[str]:
        """Return the ISO timestamp of last activity, or None if never seen."""
        return self._last_seen.get(trainer_id)

    async def update_last_seen(self, trainer_id: str) -> None:
        """Store a human-readable last-seen timestamp."""
        self._last_seen[trainer_id] = self._now_iso()

    async def close(self) -> None:
        """No-op — kept for API compatibility with a Redis-backed version."""
        pass


# Module-level singleton — shared across all WebSocket connections in the process.
presence_service = InMemoryPresenceService()
