"""Plan-aware, persistent configuration for a merchant's public widget."""
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods
from .models import Store
from .saas import retailer_only, reject
from .store_access import store_plan
from .views import payload, error

DEFAULT_COLOR="#245943"
COLORS=("#245943","#263f69","#6b344f","#643e23","#333333")
LANGUAGES=("en","it","fr","es","de","pt","ar")

def effective_settings(store,plan):
    """Derive allowed branding, languages and avatar availability from the effective plan."""
    languages=list(LANGUAGES if plan=="max" else ("en","it") if plan=="pro" else ("en",))
    advanced=plan in ("pro","max")
    return {"color":store.widget_color if advanced and store.widget_color in COLORS else DEFAULT_COLOR,
            "language":store.widget_language if store.widget_language in languages else "en",
            "languages":languages,"colors":list(COLORS) if advanced else [DEFAULT_COLOR],
            "avatar":advanced}

@never_cache
@require_http_methods(["GET","POST"])
def configuration(request,store_id):
    """Read or update a retailer-owned store's permitted widget settings."""
    if not retailer_only(request):
        return reject("Retailer account required.",403)
    store=Store.objects.filter(pk=store_id,owner=request.user).first()
    if not store:
        return reject("Store not found.",404)
    plan=store_plan(store)
    if plan not in ("pro","max"):
        return reject("Widget customization requires an active Pro or Max plan.",403)
    if request.method=="GET":
        return JsonResponse(effective_settings(store,plan))
    try:
        data=payload(request)
        color=data.get("color")
        language=data.get("language")
        with transaction.atomic():
            store=Store.objects.select_for_update().get(pk=store_id,owner=request.user)
            plan=store_plan(store)
            if plan not in ("pro","max"):
                return reject("Widget customization requires an active Pro or Max plan.",403)
            allowed=effective_settings(store,plan)
            if color not in allowed["colors"] or language not in allowed["languages"]:
                raise ValueError("Choose a supported color and language.")
            store.widget_color=color
            store.widget_language=language
            store.save(update_fields=["widget_color","widget_language"])
        return JsonResponse(effective_settings(store,plan))
    except ValueError as exc:
        return error(exc)
