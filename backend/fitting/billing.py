"""Session-scoped subscription demonstration. Never charges or collects payment credentials."""
from calendar import monthrange
from datetime import timedelta
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from .views import payload, error

PLANS = [
    {"id": "standard", "name": "Standard", "min_orders": 0, "max_orders": 300,
     "launch": 15, "future": 19, "features": ["Height + weight widget", "Size advice with a reason", "Basic return stats", "1 language · email support"]},
    {"id": "pro", "name": "Pro", "min_orders": 301, "max_orders": 1500,
     "launch": 29, "future": 35, "features": ["Everything in Standard", "Live 3D avatar + estimated fit map", "Optional measurements + guide", "Full return analytics", "Own colors · 2 languages · chat"]},
    {"id": "max", "name": "Max", "min_orders": 1501, "max_orders": 5000,
     "launch": 59, "future": 69, "features": ["Everything in Pro", "Several stores + API", "All supported demo languages (7)", "Monthly € saved report", "Priority support + onboarding"]},
]
KEY = "billing_demo_v1"

def plan_quote(plan_id, cohort, interval):
    """Calculate a package price for the selected cohort and billing interval."""
    if cohort not in ("2027", "2028+") or interval not in ("monthly", "annual"):
        raise ValueError("Invalid pricing cohort or billing period.")
    plan = next((p for p in PLANS if p["id"] == plan_id), None)
    if plan is None:
        raise ValueError("Unknown package.")
    monthly = plan["launch"] if cohort == "2027" else plan["future"]
    return {"plan": plan_id, "name": plan["name"], "cohort": cohort, "interval": interval,
            "monthly_eur": monthly, "amount_eur": monthly * (10 if interval == "annual" else 1)}

def add_months(day, months):
    """Advance a calendar date, clamping the day to the destination month's length."""
    index = day.year * 12 + day.month - 1 + months
    year, month = divmod(index, 12)
    return day.replace(year=year, month=month+1, day=min(day.day, monthrange(year, month+1)[1]))

@require_GET
@ensure_csrf_cookie
def billing_catalog(request):
    """Expose plan descriptions and the legacy demo session state."""
    return JsonResponse({"plans": PLANS, "trial_days": 14, "pilot_stores": 4,
                         "subscription": request.session.get(KEY), "mode": "simulation"})

@require_POST
def billing_action(request):
    """Handle legacy local-only simulated subscription actions."""
    from django.conf import settings
    if not settings.SAAS_LEGACY_DEMO or request.user.is_authenticated:
        return error("Legacy session billing is disabled. Use account billing.",403)
    try:
        data = payload(request)
        action = data.get("action")
        current = request.session.get(KEY)
        today = timezone.localdate()
        if action == "reset":
            request.session.pop(KEY, None)
            request.session.pop("retailer_demo_v3", None)
            return JsonResponse({"subscription": None, "mode": "simulation"})
        if action == "purchase":
            if current and current["status"] == "pilot":
                raise ValueError("Reset the pilot before purchasing a demo package.")
            cohort = current["cohort"] if current and current["status"] in ("trial", "active") else data.get("cohort")
            quote = plan_quote(data.get("plan"), cohort, data.get("interval"))
            if current and current["status"] == "active" and current["plan"] == quote["plan"] and current["interval"] == quote["interval"]:
                raise ValueError("This package is already active. No additional simulated charge.")
            history = current.get("history", []) if current and current["status"] in ("trial", "active") else []
            current = {**quote, "status": "active", "start": today.isoformat(),
                       "next_date": add_months(today, 12 if quote["interval"] == "annual" else 1).isoformat(),
                       "history": [*history, {"date": today.isoformat(), "event": "Simulated payment successful", "amount_eur": quote["amount_eur"]}][-20:]}
        elif action in ("trial", "pilot"):
            quote = plan_quote(data.get("plan"), data.get("cohort"), data.get("interval"))
            if action == "pilot" and quote["plan"] != "standard":
                raise ValueError("The demo pilot uses Standard.")
            if current and current["status"] in ("trial", "active", "pilot"):
                raise ValueError("Cancel or reset the current demo subscription first.")
            current = {**quote, "status": "pilot" if action == "pilot" else "trial",
                       "start": today.isoformat(), "next_date": None if action == "pilot" else (today + timedelta(days=14)).isoformat(),
                       "history": [{"date": today.isoformat(), "event": "Simulated pilot approval" if action == "pilot" else "14-day trial started", "amount_eur": 0}]}
        elif action in ("pay", "decline", "cancel", "change"):
            if not current or current["status"] not in ("trial", "active", "pilot"):
                raise ValueError("Start a demo subscription first.")
            current = dict(current)
            if action in ("pay", "decline") and current["status"] != "trial":
                raise ValueError("Only a trial can simulate its first payment.")
            amount = 0
            if action == "pay":
                amount = current["amount_eur"]
                current["status"] = "active"
                current["next_date"] = add_months(today, 12 if current["interval"] == "annual" else 1).isoformat()
                event = "Simulated payment successful"
            elif action == "decline":
                event = "Simulated payment declined"
            elif action == "cancel":
                current["status"] = "cancelled"
                current["next_date"] = None
                event = "Demo subscription cancelled immediately"
            else:
                if current["status"] == "pilot":
                    raise ValueError("Reset the pilot before changing packages.")
                quote = plan_quote(data.get("plan"), current["cohort"], data.get("interval"))
                if current["status"] == "active":
                    amount = quote["amount_eur"]
                    current["next_date"] = add_months(today, 12 if quote["interval"] == "annual" else 1).isoformat()
                    event = "Simulated plan change and new billing cycle"
                else:
                    event = "Trial package changed"
                current.update(quote)
            current["history"] = ([*current["history"], {"date": today.isoformat(), "event": event, "amount_eur": amount}])[-20:]
        else:
            raise ValueError("Unknown demo action.")
        request.session[KEY] = current
        return JsonResponse({"subscription": current, "mode": "simulation"})
    except ValueError as exc:
        return error(exc)
