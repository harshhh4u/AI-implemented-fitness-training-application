"""
AI Fallback Service — Dual-mode: LangChain/OpenAI (when key is present) OR
a built-in rule-based engine that works with zero external services.

Rule-based fallback logic:
  - Analyses keywords in the client's message
  - Answers using the client's dossier (profile fields)
  - Covers: nutrition, workout, recovery, injury, motivation, general questions
  - Falls back gracefully with a trainer-escalation prompt when out of scope
"""
from app.config import settings
from app.models.client_profile import ClientProfile
from typing import Optional
import re

# ---------------------------------------------------------------------------
# System prompt for the LLM path
# ---------------------------------------------------------------------------
SYSTEM_PROMPT_TEMPLATE = """
You are an AI Fitness Assistant acting as a fallback for the client's human coach.
You ONLY answer using the client's current dossier below. Do NOT invent exercises,
calorie targets, or advice not grounded in this data. If a question is outside your
context, say: 'I'd recommend waiting for your coach to respond to that one.'

Client Dossier:
- Current Split: {current_split_title}
- Daily Calorie Target: {target_calories} kcal
- Daily Protein Target: {target_protein_g}g
- Active Injuries / Limitations: {active_injuries}
- Trainer Notes: {trainer_notes}

Always end responses with: [AI ASSISTANT — Not a substitute for your coach]
"""

# ---------------------------------------------------------------------------
# Rule-based keyword banks
# ---------------------------------------------------------------------------
_NUTRITION_KEYWORDS = re.compile(
    r"\b(calorie|calori|protein|carb|fat|macro|diet|eat|food|meal|nutrition|kcal|weight loss|bulk|cut|deficit|surplus)\b",
    re.IGNORECASE,
)
_WORKOUT_KEYWORDS = re.compile(
    r"\b(workout|exercise|set|rep|lift|push|pull|squat|deadlift|bench|gym|training|program|split|schedule|warm.?up|cool.?down)\b",
    re.IGNORECASE,
)
_RECOVERY_KEYWORDS = re.compile(
    r"\b(recover|rest|sleep|sore|soreness|fatigue|doms|tired|rest day|deload|stretch|foam roll|mobility)\b",
    re.IGNORECASE,
)
_INJURY_KEYWORDS = re.compile(
    r"\b(injur|pain|hurt|strain|sprain|tear|tweak|sore|ache|discomfort|modification|alternative)\b",
    re.IGNORECASE,
)
_MOTIVATION_KEYWORDS = re.compile(
    r"\b(motivat|discourag|give up|quit|hard|struggle|plateau|stuck|progress|goal|mindset|mental)\b",
    re.IGNORECASE,
)
_GREETING_KEYWORDS = re.compile(
    r"^(hi|hello|hey|sup|what'?s up|good morning|good afternoon|good evening|yo)[\s!?.]*$",
    re.IGNORECASE,
)

FOOTER = "\n\n[AI ASSISTANT — Not a substitute for your coach]"


def _build_nutrition_reply(profile: Optional[ClientProfile], msg: str) -> str:
    if not profile:
        return (
            "I can see you don't have a profile set up yet. Once your trainer configures "
            "your macro targets, I'll be able to give you specific nutrition guidance. "
            "For now: aim for balanced meals with lean protein, complex carbs, and healthy fats." + FOOTER
        )

    cal = profile.target_calories or 2000
    pro = profile.target_protein_g or 150
    carbs = round((cal - pro * 4 - (cal * 0.25)) / 4)  # rough 25% fat, rest carbs
    fat_g = round(cal * 0.25 / 9)

    return (
        f"Based on your current targets:\n\n"
        f"• **Calories:** {cal} kcal/day\n"
        f"• **Protein:** {pro}g/day\n"
        f"• **Carbs (est.):** ~{carbs}g/day\n"
        f"• **Fat (est.):** ~{fat_g}g/day\n\n"
        f"Tips: Spread protein across 4–5 meals, prioritise whole foods, and track everything "
        f"honestly. If your numbers feel off, ask your trainer to adjust." + FOOTER
    )


def _build_workout_reply(profile: Optional[ClientProfile], msg: str) -> str:
    if not profile:
        return (
            "Your trainer hasn't assigned a workout split yet. Once they do, you'll see "
            "today's exercises on your dashboard. In the meantime, a full-body session "
            "3× per week is a solid foundation." + FOOTER
        )
    split = profile.current_split_title or "Not yet assigned"
    notes = profile.trainer_notes or "None"
    return (
        f"Your current programme is: **{split}**.\n\n"
        f"Trainer notes: _{notes}_\n\n"
        "Check your dashboard for today's specific exercises, sets, and rep targets. "
        "Log every set using the LOG button — your trainer reviews this data." + FOOTER
    )


def _build_recovery_reply(profile: Optional[ClientProfile], msg: str) -> str:
    return (
        "Recovery is where growth actually happens. Key principles:\n\n"
        "• **Sleep:** 7–9 hours is non-negotiable for muscle repair.\n"
        "• **Hydration:** Aim for 35–40 ml per kg of bodyweight daily.\n"
        "• **Active recovery:** Light walking, stretching, or foam rolling on rest days.\n"
        "• **Nutrition:** A protein-rich meal within 2 hours post-workout accelerates recovery.\n\n"
        "If soreness is unusually severe or lasts more than 72 hours, flag it to your trainer." + FOOTER
    )


def _build_injury_reply(profile: Optional[ClientProfile], msg: str) -> str:
    injuries = profile.active_injuries if profile else None
    if injuries:
        return (
            f"Your trainer has noted the following active limitations: **{injuries}**.\n\n"
            "Please do not attempt exercises that aggravate these areas without first checking "
            "with your trainer. They can modify your plan accordingly. If you're experiencing "
            "acute pain, stop the session and rest — do NOT push through sharp or worsening pain." + FOOTER
        )
    return (
        "No active injuries are logged on your profile. If you've recently developed pain or "
        "discomfort, inform your trainer immediately so they can adjust your programme. "
        "Never train through sharp pain — discomfort is normal, pain is not." + FOOTER
    )


def _build_motivation_reply(profile: Optional[ClientProfile], msg: str) -> str:
    return (
        "Plateaus and hard days are part of every athlete's journey. A few reminders:\n\n"
        "• **Consistency beats perfection** — a mediocre session is infinitely better than no session.\n"
        "• **Progress isn't always visible** — your nervous system, joints, and habits adapt "
        "weeks before the scale or mirror shows it.\n"
        "• **Your trainer is in your corner** — drop them a message; that's what the Direct Line is for.\n\n"
        "You showed up today. That already puts you ahead." + FOOTER
    )


def _build_greeting_reply(profile: Optional[ClientProfile]) -> str:
    split = (profile.current_split_title if profile else None) or "your workout"
    return (
        f"Hey! 👋 Ready to crush {split} today?\n\n"
        "Your dashboard has today's plan. Log every set and let me know if you have any questions "
        "about your nutrition or training. I'm here as your AI assistant while your coach is away." + FOOTER
    )


def _rule_based_fallback(message: str, profile: Optional[ClientProfile]) -> str:
    """
    Classify the client's message by keyword matching and return a
    context-aware canned response built from their profile data.
    """
    msg = message.strip()

    if _GREETING_KEYWORDS.match(msg):
        return _build_greeting_reply(profile)
    if _INJURY_KEYWORDS.search(msg):
        return _build_injury_reply(profile, msg)
    if _NUTRITION_KEYWORDS.search(msg):
        return _build_nutrition_reply(profile, msg)
    if _WORKOUT_KEYWORDS.search(msg):
        return _build_workout_reply(profile, msg)
    if _RECOVERY_KEYWORDS.search(msg):
        return _build_recovery_reply(profile, msg)
    if _MOTIVATION_KEYWORDS.search(msg):
        return _build_motivation_reply(profile, msg)

    # Generic fallback
    trainer_note = (profile.trainer_notes or "").lower() if profile else ""
    if msg.lower() in trainer_note:
        return (
            f"Your trainer left this note: _{profile.trainer_notes}_" + FOOTER
        )

    return (
        "That's a great question, but it's outside what I can reliably answer without "
        "potentially giving you incorrect advice. I'd recommend sending your trainer a message "
        "directly — they'll get back to you as soon as they're available.\n\n"
        "In the meantime, check your dashboard for today's plan and macro targets." + FOOTER
    )


# ---------------------------------------------------------------------------
# Service class
# ---------------------------------------------------------------------------
class AIService:
    def __init__(self):
        self.llm = None
        self._use_openai = bool(settings.OPENAI_API_KEY)

        if self._use_openai:
            try:
                from langchain_openai import ChatOpenAI
                self.llm = ChatOpenAI(
                    model="gpt-4o-mini",
                    api_key=settings.OPENAI_API_KEY,
                    temperature=0.3,
                    max_tokens=500,
                )
            except Exception:
                self._use_openai = False

    async def generate_response(
        self,
        client_message: str,
        profile: Optional[ClientProfile],
    ) -> str:
        # ── LLM path ──────────────────────────────────────────────────────
        if self._use_openai and self.llm:
            try:
                from langchain.schema import SystemMessage, HumanMessage

                if not profile:
                    system_content = (
                        "You are a fitness AI assistant. The client has no profile set up yet. "
                        "Advise them to contact their trainer to configure their profile."
                    )
                else:
                    system_content = SYSTEM_PROMPT_TEMPLATE.format(
                        current_split_title=profile.current_split_title or "Not assigned",
                        target_calories=profile.target_calories or "Not set",
                        target_protein_g=profile.target_protein_g or "Not set",
                        active_injuries=profile.active_injuries or "None reported",
                        trainer_notes=profile.trainer_notes or "None",
                    )
                messages = [
                    SystemMessage(content=system_content),
                    HumanMessage(content=client_message),
                ]
                response = await self.llm.ainvoke(messages)
                return response.content
            except Exception as e:
                # Degrade gracefully to rule-based fallback on any LLM error
                pass

        # ── Rule-based fallback (zero external dependencies) ──────────────
        return _rule_based_fallback(client_message, profile)


ai_service = AIService()
