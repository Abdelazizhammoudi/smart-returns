"""Database-backed bounded authentication counters, without storing raw addresses."""
from datetime import datetime, timezone as utc
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac
from .models import AuthBucket

def consume(scope, identifier, limit, seconds):
    """Consume one attempt from a bounded, shared HMAC-keyed time window."""
    if not settings.SAAS_THROTTLE:
        return True
    now=timezone.now()
    period=int(now.timestamp())//seconds
    key=salted_hmac("smart-returns-auth",f"{scope}:{identifier}:{period}",algorithm="sha256").hexdigest()
    expires=datetime.fromtimestamp((period+1)*seconds,tz=utc.utc)
    with transaction.atomic():
        bucket,_=AuthBucket.objects.select_for_update().get_or_create(key=key,defaults={"expires_at":expires})
        if bucket.count>=limit:
            return False
        bucket.count+=1
        bucket.save(update_fields=["count"])
    return True

def allow_request(action, email=None):
    """Apply global and per-account authentication attempt limits."""
    # Global ceiling protects the free instance without trusting caller-supplied proxy headers.
    if email is None:
        AuthBucket.objects.filter(expires_at__lte=timezone.now()).delete()
        return consume(action+"-global","all",60 if action=="register" else 240,3600 if action=="register" else 60)
    return consume(action+"-account",email,5 if action=="register" else 12,900)
