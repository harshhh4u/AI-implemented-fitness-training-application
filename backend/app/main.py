from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.database import init_db
from app.routers import auth, dashboard, logs, chat, trainer, food

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # init_db() is synchronous — no event loop gymnastics needed.
    # Creates all SQLite tables that don't already exist on every startup.
    init_db()
    logger.info("Database initialized (SQLite)")
    yield


app = FastAPI(
    title="FitCoach Platform API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers at root and under /api for clean reverse-proxying
for router in [auth.router, dashboard.router, logs.router, chat.router, trainer.router, food.router]:
    app.include_router(router)
    app.include_router(router, prefix="/api")

# Direct activity aliases so /activity, /api/activity, /api/users/activity, etc. always resolve
from app.routers.logs import update_activity, get_today_activity
for path in [
    "/activity",
    "/activity/update",
    "/api/activity",
    "/api/activity/update",
    "/api/users/activity",
]:
    app.add_api_route(path, update_activity, methods=["POST", "PUT"], tags=["activity"])

for path in [
    "/activity/today",
    "/api/activity/today",
    "/api/users/activity/today",
]:
    app.add_api_route(path, get_today_activity, methods=["GET"], tags=["activity"])


@app.get("/")
def read_root():
    return {"status": "FitCoach API is running", "version": "1.0.0"}


@app.get("/health")
@app.get("/api/health")
def read_health():
    return {"status": "healthy"}
