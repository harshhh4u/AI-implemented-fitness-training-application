# FitCoach Platform — Milestone 1

> Production-grade fitness mentorship platform with AI fallback assistant.

## Stack
| Layer | Technology |
|-------|-----------|
| Backend | FastAPI 0.115 + Python 3.11 |
| ORM | SQLAlchemy 2.0 async |
| Database | PostgreSQL (asyncpg) |
| Cache/Presence | Redis |
| AI Engine | LangChain + OpenAI GPT-4o-mini |
| Frontend | Next.js 15 + Tailwind CSS + Lucide React |
| Real-Time | Native WebSockets |
| Auth | JWT (python-jose) |

---

## Prerequisites

- **Python 3.11+**
- **Node.js 18+**
- **PostgreSQL** running locally
- **Redis** running locally

---

## Backend Setup

```bash
cd backend

# 1. Activate virtual environment
.\venv\Scripts\activate        # Windows
# source venv/bin/activate     # macOS/Linux

# 2. Configure environment
# Edit .env — set your PostgreSQL credentials and optionally OPENAI_API_KEY

# 3. Create PostgreSQL database
# In psql: CREATE DATABASE fitcoach_db;

# 4. Start the API server (tables auto-created on startup)
uvicorn app.main:app --reload --port 8000
```

API Docs: http://localhost:8000/docs

---

## Frontend Setup

```bash
cd frontend

# Start the dev server
npm run dev
```

App: http://localhost:3000

---

## Environment Variables (backend/.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | asyncpg connection string | `postgresql+asyncpg://postgres:password@localhost:5432/fitcoach_db` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379` |
| `SECRET_KEY` | JWT signing key (change in prod!) | dev key pre-filled |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiry | `1440` (24h) |
| `OPENAI_API_KEY` | OpenAI key for AI fallback | empty (AI disabled if blank) |

---

## API Endpoints (Milestone 1)

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/signup` | Register as CLIENT or TRAINER |
| POST | `/auth/login` | Login → returns JWT |
| GET | `/auth/me` | Get current user |

### Client Dashboard
| Method | Path | Description |
|--------|------|-------------|
| GET | `/dashboard/today` | Today's split, macros, and logged sets |
| POST | `/logs/set` | Log a completed set (< 2s) |
| GET | `/logs/history` | Last 50 personal sets |

### Chat
| Method | Path | Description |
|--------|------|-------------|
| GET | `/chat/history/{client_id}` | Last 100 messages |
| WS | `/chat/ws/{client_id}` | Real-time chat (AI fallback when trainer idle > 5min) |

### Trainer
| Method | Path | Description |
|--------|------|-------------|
| GET | `/trainer/clients` | All assigned clients with profiles |
| GET | `/trainer/client/{id}/logs/today` | A client's today logs |

---

## Project Structure

```
major project 1/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app + CORS + lifespan
│   │   ├── config.py            # Pydantic Settings
│   │   ├── database.py          # Async SQLAlchemy engine
│   │   ├── dependencies.py      # JWT auth dependencies
│   │   ├── models/              # SQLAlchemy ORM models
│   │   │   ├── user.py          # Users table
│   │   │   ├── client_profile.py
│   │   │   ├── workout.py       # WorkoutPlan + DailyLog
│   │   │   └── chat.py          # ChatMessages
│   │   ├── schemas/             # Pydantic v2 schemas
│   │   ├── routers/             # FastAPI route handlers
│   │   │   ├── auth.py
│   │   │   ├── dashboard.py
│   │   │   ├── logs.py
│   │   │   ├── chat.py          # WebSocket + REST
│   │   │   └── trainer.py
│   │   └── services/
│   │       ├── auth_service.py  # bcrypt + JWT creation
│   │       ├── presence_service.py  # Redis trainer presence
│   │       └── ai_service.py    # LangChain GPT-4o-mini fallback
│   ├── .env                     # Local secrets
│   ├── requirements.txt
│   └── venv/
└── frontend/
    ├── app/
    │   ├── layout.tsx           # Root layout (Inter font, dark mode)
    │   ├── page.tsx             # Login / Signup page
    │   ├── dashboard/page.tsx   # Client Mission Control
    │   └── trainer/page.tsx     # Trainer HQ
    ├── components/
    │   ├── TodaysLift.tsx       # Exercise list + set logging
    │   ├── DailyFuel.tsx        # Macro progress bars
    │   ├── DirectLine.tsx       # Real-time chat widget (WebSocket)
    │   └── TrainerClientTable.tsx
    ├── lib/
    │   ├── api.ts               # Typed API client + WS factory
    │   └── auth.ts              # Auth helpers
    └── .env.local
```

---

## AI Fallback Behavior

The AI assistant activates automatically when:
1. A client sends a message via the chat WebSocket
2. Redis shows the assigned trainer has been **idle > 5 minutes**

The AI responds **strictly from the client's dossier**:
- Current workout split
- Calorie/protein targets
- Active injuries/limitations
- Trainer notes

It will NOT fabricate advice outside this context and always labels responses with `[AI ASSISTANT - Not a substitute for your coach]`.

To enable: set `OPENAI_API_KEY` in `backend/.env`.

---

## Next Milestones

- **M2**: Nutrition logging endpoints + calorie tracking in dashboard
- **M3**: Trainer workout plan builder UI
- **M4**: Alembic migrations + production Docker Compose
- **M5**: Push notifications for workout reminders
