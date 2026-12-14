"""
FitCoach API Integration Test Suite
Figure 4.17 / 4.18 / 4.19 -- Automated Endpoint Verification
"""

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

import requests
import json
import sys
from datetime import datetime

BASE_URL = "http://localhost:8000"
SEPARATOR = "=" * 72

def header(title, fig):
    print(f"\n{SEPARATOR}")
    print(f"  {fig}  {title}")
    print(SEPARATOR)

def section(label, content, color_code=""):
    RESET = "\033[0m"
    BOLD  = "\033[1m"
    print(f"\n{BOLD}  {color_code}{label}{RESET}")
    if isinstance(content, (dict, list)):
        formatted = json.dumps(content, indent=4)
        print(f"  {formatted.replace(chr(10), chr(10) + '  ')}")
    else:
        print(f"  {content}")

def status_badge(code):
    if code == 200:
        return f"\033[1;32m✓  HTTP {code} OK\033[0m"
    elif code == 201:
        return f"\033[1;32m✓  HTTP {code} Created\033[0m"
    elif code == 401:
        return f"\033[1;31m✗  HTTP {code} Unauthorized\033[0m"
    elif code == 422:
        return f"\033[1;33m!  HTTP {code} Validation Error\033[0m"
    elif code == 500:
        return f"\033[1;31m✗  HTTP {code} Internal Server Error\033[0m"
    else:
        return f"\033[1;33m?  HTTP {code}\033[0m"

def run_test(fig, title, method, url, payload, headers=None, is_form=False):
    header(title, fig)

    section("\033[0;36mRequest Timestamp :", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    section("\033[0;36mEndpoint           :", f"{method}  {url}")
    section("\033[0;36mRequest Payload    :", payload)

    try:
        if method == "POST":
            if is_form:
                resp = requests.post(url, data=payload, headers=headers or {})
            else:
                resp = requests.post(url, json=payload, headers=headers or {})
        elif method == "PUT":
            resp = requests.put(url, json=payload, headers=headers or {})
        else:
            resp = requests.get(url, headers=headers or {})

        print(f"\n  {status_badge(resp.status_code)}")
        section("\033[0;36mResponse Headers   :", dict(resp.headers))

        try:
            body = resp.json()
        except Exception:
            body = resp.text

        section("\033[0;36mResponse Body      :", body)
        print(f"\n{'-' * 72}")
        return resp, body

    except requests.exceptions.ConnectionError:
        print(f"\n  \033[1;31m✗  CONNECTION REFUSED — Is the backend running on {BASE_URL}?\033[0m")
        sys.exit(1)


# ─────────────────────────────────────────────────────────────────────────────
#  TEST 1 — Figure 4.17: Auth Login
# ─────────────────────────────────────────────────────────────────────────────

print(f"\n{SEPARATOR}")
print("  FITCOACH BACKEND -- AUTOMATED API INTEGRATION TEST SUITE")
print(f"  Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"{SEPARATOR}")

login_payload = {
    "username": "test2@test.com",
    "password": "password123",
}

login_resp, login_body = run_test(
    fig="[FIGURE 4.17]",
    title="AUTH LOGIN — POST /auth/login",
    method="POST",
    url=f"{BASE_URL}/auth/login",
    payload=login_payload,
    is_form=True,
)

token = login_body.get("access_token") if isinstance(login_body, dict) else None
if not token:
    print("\n  \033[1;31m✗  Could not extract JWT token — aborting further tests.\033[0m")
    sys.exit(1)

print(f"\n  \033[1;32m✓  JWT TOKEN ACQUIRED:\033[0m")
print(f"  {token[:40]}...{token[-20:]}")

AUTH_HEADERS = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json",
}


# ─────────────────────────────────────────────────────────────────────────────
#  TEST 2 — Figure 4.18: Gemini Food Parse
# ─────────────────────────────────────────────────────────────────────────────

food_payload = {
    "text": "3 boiled eggs and 1 scoop whey protein with water"
}

food_resp, food_body = run_test(
    fig="[FIGURE 4.18]",
    title="AI FOOD PARSE — POST /api/food/parse",
    method="POST",
    url=f"{BASE_URL}/api/food/parse",
    payload=food_payload,
    headers=AUTH_HEADERS,
)

# Print a clean summary table for the food items
if isinstance(food_body, dict) and "items" in food_body:
    print(f"\n  \033[1;32m✓  NUTRITION BREAKDOWN SUMMARY:\033[0m")
    print(f"  {'─' * 68}")
    print(f"  {'Item':<24} {'Qty':<6} {'Cal':>5}  {'Pro(g)':>7}  {'Carbs(g)':>9}  {'Fat(g)':>7}")
    print(f"  {'─' * 68}")
    for item in food_body["items"]:
        name = item.get("food_name", "?")[:23]
        qty  = str(item.get("quantity", ""))[:5]
        cal  = item.get("calories", 0)
        pro  = item.get("protein_g", 0)
        carb = item.get("carbs_g", 0)
        fat  = item.get("fat_g", 0)
        print(f"  {name:<24} {qty:<6} {cal:>5}  {pro:>7.1f}  {carb:>9.1f}  {fat:>7.1f}")
    print(f"  {'─' * 68}")
    print(f"  {'TOTAL':<24} {'':6} {food_body['total_calories']:>5}  {food_body['total_protein_g']:>7.1f}  {food_body['total_carbs_g']:>9.1f}  {food_body['total_fat_g']:>7.1f}")
    ai_tag = "Gemini AI" if food_body.get("ai_powered") else "Offline Parser"
    print(f"\n  Parser Engine: \033[1;33m{ai_tag}\033[0m")


# ─────────────────────────────────────────────────────────────────────────────
#  TEST 3 — Figure 4.19: Activity Update
# ─────────────────────────────────────────────────────────────────────────────

activity_payload = {
    "steps": 10500,
    "water": 2.75,
}

activity_resp, activity_body = run_test(
    fig="[FIGURE 4.19]",
    title="ACTIVITY UPDATE — POST /api/activity",
    method="POST",
    url=f"{BASE_URL}/api/activity",
    payload=activity_payload,
    headers=AUTH_HEADERS,
)

if isinstance(activity_body, dict) and "steps" in activity_body:
    print(f"\n  \033[1;32m✓  ACTIVITY RECORD STORED:\033[0m")
    print(f"  {'─' * 40}")
    print(f"  {'Steps Today':<20}: {activity_body.get('steps', 0):,}")
    print(f"  {'Water Intake':<20}: {activity_body.get('water_liters', 0)} L")
    print(f"  {'Last Updated':<20}: {activity_body.get('updated_at', 'N/A')}")
    print(f"  {'─' * 40}")


# ─────────────────────────────────────────────────────────────────────────────
#  FINAL SUMMARY
# ─────────────────────────────────────────────────────────────────────────────

tests = [
    ("Figure 4.17", "POST /auth/login",      login_resp.status_code),
    ("Figure 4.18", "POST /api/food/parse",  food_resp.status_code),
    ("Figure 4.19", "POST /api/activity",    activity_resp.status_code),
]

print(f"\n{SEPARATOR}")
print("  FINAL TEST RESULTS SUMMARY")
print(SEPARATOR)
print(f"  {'Figure':<14} {'Endpoint':<28} {'Result'}")
print(f"  {'─' * 66}")
all_pass = True
for fig, endpoint, code in tests:
    ok = code in (200, 201)
    if not ok:
        all_pass = False
    icon  = "\033[1;32m✓ PASS\033[0m" if ok else "\033[1;31m✗ FAIL\033[0m"
    badge = f"HTTP {code}"
    print(f"  {fig:<14} {endpoint:<28} {icon}  ({badge})")

print(f"\n  {'─' * 66}")
if all_pass:
    print(f"  \033[1;32m✓  ALL 3 TESTS PASSED — Backend is fully operational.\033[0m")
else:
    print(f"  \033[1;31m✗  SOME TESTS FAILED — Review the output above.\033[0m")
print(f"\n{SEPARATOR}\n")
