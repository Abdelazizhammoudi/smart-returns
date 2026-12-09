"""A store's access derives from its owner, never the shopper session."""
from django.utils import timezone
from .models import RetailSubscription, Store

def store_plan(store):
    """Resolve the store owner's active plan, including the first-store restriction."""
    if not store.owner.is_active:
        return None
    s=RetailSubscription.objects.filter(owner_id=store.owner_id,status="active",ends_at__gt=timezone.localdate()).first()
    if not s or s.plan not in ("standard","pro","max"):
        return None
    if s.plan!="max":
        first=Store.objects.filter(owner_id=store.owner_id).order_by("id").values_list("id",flat=True).first()
        if first!=store.id:
            return None
    return s.plan

def store_enabled(store):
    """Check whether the store has a currently eligible subscription."""
    return store_plan(store) is not None
