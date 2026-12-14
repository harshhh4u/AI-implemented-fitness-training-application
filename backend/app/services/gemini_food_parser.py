import json
import logging
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional
from dotenv import load_dotenv
from google import genai
from google.genai import types

from app.services.food_parser import parse_food_text as fallback_parse_food_text

logger = logging.getLogger(__name__)

from app.config import settings

# Load .env — file is in backend/app/services/, so backend/ is parent.parent.parent
_backend_dir = Path(__file__).resolve().parent.parent.parent
_env_path = _backend_dir / ".env"
if _env_path.exists():
    load_dotenv(dotenv_path=_env_path, override=True)
else:
    load_dotenv(override=True)


def _get_api_key() -> str:
    """Read GEMINI_API_KEY from environment or settings with whitespace and quotes stripped."""
    raw = os.getenv("GEMINI_API_KEY", "") or getattr(settings, "GEMINI_API_KEY", "")
    return raw.strip('"').strip("'").strip()


def _get_client() -> Optional[genai.Client]:
    """Instantiate a Google GenAI Client with the current API key."""
    api_key = _get_api_key()
    if not api_key:
        return None
    try:
        return genai.Client(api_key=api_key)
    except Exception as e:
        logger.error(f"Failed to initialize google-genai Client: {e}")
        return None


def _clean_json_str(raw: str) -> str:
    """Extract and clean raw JSON string from markdown code blocks if present."""
    text = raw.strip()
    match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
    if match:
        return match.group(1).strip()
    return text


def parse_food_log_ai(raw_text: str) -> List[Dict[str, Any]]:
    """
    Direct AI parser using Google GenAI SDK.
    Analyzes meal description accounting for cooking styles, quantities, and portions.
    Returns parsed list of food items.
    """
    api_key = _get_api_key()
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not configured")

    client = genai.Client(api_key=api_key)

    prompt = f"""
You are an expert sports nutritionist. Analyze this meal description:
"{raw_text}"

Account for cooking styles (e.g. boiled vs fried with oils/butter), quantities, and portions.
Return ONLY a valid JSON list of items without extra text.
Schema:
[
  {{
    "item_name": "Food Name",
    "portion": "e.g. 3 fried eggs",
    "calories": 270,
    "protein": 18,
    "carbs": 1,
    "fats": 21
  }}
]
"""
    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2,
            ),
        )
        cleaned = _clean_json_str(response.text)
        data = json.loads(cleaned)
    except Exception as e:
        logger.warning(f"gemini-2.5-flash failed: {e}. Trying gemini-2.0-flash fallback...")
        try:
            response = client.models.generate_content(
                model="gemini-2.0-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.2,
                ),
            )
            cleaned = _clean_json_str(response.text)
            data = json.loads(cleaned)
        except Exception as err:
            logger.error(f"Gemini API failure on all models: {err}")
            raise err

    # Unpack if nested under an object e.g. {"items": [...]}
    if isinstance(data, dict):
        for key in ["items", "meals", "foods", "food_items", "results"]:
            if key in data and isinstance(data[key], list):
                data = data[key]
                break
        if isinstance(data, dict):
            data = [data]

    if not isinstance(data, list):
        raise ValueError(f"Expected a JSON list of items, got: {type(data).__name__}")

    return data


def parse_with_gemini(text: str) -> List[Dict[str, Any]]:
    """
    Calls parse_food_log_ai and formats items for frontend consumption.
    """
    raw_items = parse_food_log_ai(text)
    parsed_items: List[Dict[str, Any]] = []

    for d in raw_items:
        if not isinstance(d, dict):
            continue

        item_name = str(d.get("item_name") or d.get("name") or d.get("food_name") or "Food Item")
        portion = str(d.get("portion") or d.get("quantity") or "1 serving")

        # Extract numeric gram weight if present in portion
        weight_g = 100.0
        w_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:g|grams?|gm)\b", portion.lower())
        if w_match:
            weight_g = float(w_match.group(1))

        # Safe macro conversions
        cal = round(float(d.get("calories", 0)))
        pro = round(float(d.get("protein", 0)), 1)
        car = round(float(d.get("carbs", 0)), 1)
        fat = round(float(d.get("fats", d.get("fat", 0))), 1)

        parsed_items.append({
            "food_name": item_name,
            "quantity": 1.0,
            "unit": portion,
            "weight_g": weight_g,
            "calories": int(cal),
            "protein_g": float(pro),
            "carbs_g": float(car),
            "fat_g": float(fat),
            "is_estimated": False,
        })

    return parsed_items


def parse_food_ai_or_fallback(text: str) -> Dict[str, Any]:
    """
    Primary API handler used by router:
    1. If GEMINI_API_KEY is configured, sends to Gemini AI.
    2. If missing or on any failure, gracefully falls back to the local offline nutrition engine.
    """
    api_key = _get_api_key()

    if api_key:
        try:
            items = parse_with_gemini(text)
            if items:
                tot_cal = sum(it["calories"] for it in items)
                tot_p = sum(it["protein_g"] for it in items)
                tot_c = sum(it["carbs_g"] for it in items)
                tot_f = sum(it["fat_g"] for it in items)
                return {
                    "items": items,
                    "total_calories": int(tot_cal),
                    "total_protein_g": round(tot_p, 1),
                    "total_carbs_g": round(tot_c, 1),
                    "total_fat_g": round(tot_f, 1),
                    "unrecognised": [],
                    "ai_powered": True,
                    "alert": None,
                }
        except Exception as e:
            logger.warning(f"Gemini API parse failed ({e}). Falling back to local nutrition engine.")
            fallback = fallback_parse_food_text(text)
            fallback["ai_powered"] = False
            fallback["alert"] = (
                f"Gemini AI error ({str(e)[:70]}). Using offline fallback estimate. "
                "Check GEMINI_API_KEY in backend/.env."
            )
            return fallback

    # Fallback when no GEMINI_API_KEY is set
    fallback = fallback_parse_food_text(text)
    fallback["ai_powered"] = False
    fallback["alert"] = (
        "GEMINI_API_KEY is not configured in backend/.env. Using offline rule-based fallback. "
        "Add your free Google Gemini API key to .env for AI cooking & context analysis!"
    )
    return fallback
