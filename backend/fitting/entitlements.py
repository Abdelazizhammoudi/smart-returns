"""Capabilities for fictional retailer sessions, never real payment authorization."""
from datetime import date
from django.utils import timezone
BASE = ("widget", "basic_avatar", "basic_stats", "email")
PRO = ("avatar", "measurements", "analytics", "colors", "chat")
MAX = ("stores", "api", "languages", "report", "priority", "onboarding")
LOCALES = ("en", "it", "fr", "es", "de", "pt", "ar")
KEY = "billing_demo_v1"
WORK = "retailer_demo_v3"

def entitlement(request):
    sub = request.session.get(KEY) or {}
    status = sub.get("status", "preview")
    plan = sub.get("plan") if status in ("active", "pilot") else None
    if status == "trial":
        try:
            if date.fromisoformat(sub["next_date"]) <= timezone.localdate():
                plan, status = None, "trial_expired"
        except (ValueError, KeyError, TypeError):
            plan = None
    features = list(BASE) if plan in ("standard", "pro", "max") else []
    if plan in ("pro", "max"):
        features += PRO
    if plan == "max":
        features += MAX
    return {"plan": plan, "status": status, "features": features,
            "languages": list(LOCALES if plan == "max" else ("en", "it") if plan == "pro" else ("en",))}
