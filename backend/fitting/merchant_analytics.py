"""Observed merchant order outcomes, not a causal return-reduction estimate."""
from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncMonth
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET
from .models import RetailOrder
from .saas import retailer_only, reject, active
from .order_values import value_fields

def metrics(query):
    """Aggregate observed order counts and monetary outcomes."""
    return query.aggregate(orders=Count("id"), kept=Count("id",filter=Q(status="kept")),
        returned=Count("id",filter=Q(status="returned")),pending=Count("id",filter=Q(status="placed")),
        **value_fields())

@never_cache
@require_GET
def analytics(request):
    """Return subscription-gated monthly and store-level analytics for the current retailer."""
    if not retailer_only(request):
        return reject("Retailer account required.",403)
    sub=active(request.user)
    if not sub or sub["plan"] not in ("pro","max"):
        return reject("Advanced analytics requires an active Pro or Max subscription.",403)
    # Tenant boundary: never aggregate another retailer's orders. Pro is single-store.
    orders=RetailOrder.objects.filter(store__owner=request.user)
    if sub["plan"]=="pro":
        first=request.user.stores.order_by("id").values_list("id",flat=True).first()
        orders=orders.filter(store_id=first)
    # Group dates by calendar month in SQL; the latest 24 groups drive the chart.
    groups=orders.annotate(month=TruncMonth("ordered_at")).values("month").annotate(
        orders=Count("id"),kept=Count("id",filter=Q(status="kept")),
        returned=Count("id",filter=Q(status="returned")),pending=Count("id",filter=Q(status="placed")),
        **value_fields()).order_by("-month")[:24]
    data={"summary":metrics(orders),"months":list(groups),"report_enabled":sub["plan"]=="max",
          "notice":"Recorded outcomes only. Returned order value is not a return-handling cost or money saved."}
    if sub["plan"]=="max":
        data["stores"]=list(orders.values("store__name","store_id").annotate(orders=Count("id"),returned=Count("id",filter=Q(status="returned")), **value_fields()).order_by("store_id")[:100])
    return JsonResponse(data)
