from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session, declarative_base
from app.config import settings

# Plain synchronous SQLite — no asyncpg, no aiosqlite, no external services.
# check_same_thread=False is required for SQLite when used with FastAPI's
# dependency-injection system (which may access sessions across threads).
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


# ---------------------------------------------------------------------------
# FastAPI dependency — yields a DB session for the lifetime of one request
# ---------------------------------------------------------------------------
def get_db():
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Called once at startup to create all tables that don't already exist.
# Models must be imported before this runs so their metadata is registered.
# ---------------------------------------------------------------------------
from sqlalchemy import text

def _run_schema_migrations() -> None:
    """Idempotent column additions — safe to run on every startup."""
    migrations = [
        # food_logs: add carbs + fat columns
        ("food_logs", "carbs_g", "ALTER TABLE food_logs ADD COLUMN carbs_g FLOAT DEFAULT 0.0"),
        ("food_logs", "fat_g", "ALTER TABLE food_logs ADD COLUMN fat_g FLOAT DEFAULT 0.0"),
        # client_profiles: add range columns
        ("client_profiles", "target_calories_min", "ALTER TABLE client_profiles ADD COLUMN target_calories_min INTEGER"),
        ("client_profiles", "target_calories_max", "ALTER TABLE client_profiles ADD COLUMN target_calories_max INTEGER"),
        ("client_profiles", "target_protein_min", "ALTER TABLE client_profiles ADD COLUMN target_protein_min INTEGER"),
        ("client_profiles", "target_protein_max", "ALTER TABLE client_profiles ADD COLUMN target_protein_max INTEGER"),
    ]
    with engine.connect() as conn:
        for table, col_name, sql in migrations:
            existing_cols = {row[1] for row in conn.execute(text(f"PRAGMA table_info({table})"))}
            if col_name not in existing_cols:
                conn.execute(text(sql))
        conn.commit()

def init_db() -> None:
    import app.models  # noqa: F401 — registers all ORM models with Base
    Base.metadata.create_all(bind=engine)
    _run_schema_migrations()
