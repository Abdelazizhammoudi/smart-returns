"""Capabilities for fictional retailer sessions, never real payment authorization."""
from datetime import date
from django.utils import timezone
BASE = ("widget", "basic_stats", "email")
PRO = ("avatar", "measurements", "analytics", "colors", "chat")
MAX = ("stores", "api", "languages", "report", "priority", "onboarding")
LOCALES = ("en", "it", "fr", "es", "de", "pt", "ar")
KEY = "billing_demo_v1"
WORK = "retailer_demo_v3"

def entitlement(request):
    """Derive available fitting capabilities from the active account or permitted legacy demo."""
    from django.conf import settings
    if request.user.is_authenticated:
        from .saas import active, role
        sub = active(request.user) if role(request.user) == "retailer" else None
        sub = sub or {}
    else:
        sub = (request.session.get(KEY) or {}) if settings.SAAS_LEGACY_DEMO else {}
    status = sub.get("status", "preview")
    plan = sub.get("plan") if status in ("active", "pilot") else None
    if status == "trial":
        try:
            if date.fromisoformat(sub["next_date"]) <= timezone.localdate():
                plan, status = None, "trial_expired"
        except (ValueError, KeyError, TypeError):
            plan = None
    # Features accumulate by tier: Standard = BASE; Pro adds PRO; Max adds MAX.
    features = list(BASE) if plan in ("standard", "pro", "max") else []
    if plan in ("pro", "max"):
        features += PRO
    if plan == "max":
        features += MAX
    return {"plan": plan, "status": status, "features": features,
            "languages": list(LOCALES if plan == "max" else ("en", "it") if plan == "pro" else ("en",))}
