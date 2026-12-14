from pathlib import Path
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolve the .env file relative to THIS file (app/config.py → backend/.env)
# This works regardless of which directory uvicorn is launched from.
_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=_ENV_PATH, override=True)


class Settings(BaseSettings):
    # Plain SQLite — no PostgreSQL, no Redis, no external processes needed.
    DATABASE_URL: str = "sqlite:///./fitcoach.db"
    SECRET_KEY: str = "fitcoach-dev-secret-key-change-this-in-production-minimum-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    # How long a trainer can be idle before the AI fallback activates (seconds)
    TRAINER_IDLE_TIMEOUT_SECONDS: int = 300

    model_config = SettingsConfigDict(
        env_file=str(_ENV_PATH),
        env_file_encoding="utf-8",
    )


settings = Settings()
