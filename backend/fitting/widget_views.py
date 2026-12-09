"""Public widget endpoints. Only published products of entitled stores are exposed."""
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from .models import Product
from .engine import RULES
from .store_access import store_plan
from .widget_service import advise_product
from .widget_settings import effective_settings
from .views import payload, error, variant

def resolve(store_id,product_id):
    """Find a published product and verify its store has an eligible plan."""
    product=Product.objects.filter(pk=product_id,store_id=store_id,published=True).select_related("store__owner").first()
    if product is None: return None,None
    plan=store_plan(product.store)
    return (product,plan) if plan else (None,None)

@never_cache
@require_GET
@ensure_csrf_cookie
def detail(request,store_id,product_id):
    """Return the public product chart and effective widget capabilities."""
    product,plan=resolve(store_id,product_id)
    if not product: return error("This fitting widget is unavailable.",404)
    return JsonResponse({"store":product.store.name,"plan":plan,"product":{"id":product.pk,"name":product.name,
        "category":product.category,"fabric":product.fabric,"required_measurements":list(RULES[product.category]),
        "sizes":[variant(s) for s in product.sizes.filter(available=True)]},"advanced":plan in ("pro","max"),"settings":effective_settings(product.store,plan)})

@never_cache
@require_POST
def advice(request,store_id,product_id):
    """Calculate a product-specific fit recommendation without persisting shopper measurements."""
    product,plan=resolve(store_id,product_id)
    if not product: return error("This fitting widget is unavailable.",404)
    try:
        data=payload(request)
        return JsonResponse(advise_product(product,[variant(s) for s in product.sizes.filter(available=True)],plan,data))
    except PermissionError as exc: return error(exc,403)
    except ValueError as exc: return error(exc)
