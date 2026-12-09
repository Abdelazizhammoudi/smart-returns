"""Validated, transactional CSV import of merchant purchase references."""
import csv
import io
from datetime import date
from decimal import Decimal, InvalidOperation
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_POST
from .models import RetailOrder, Store
from .saas import retailer_only, reject, text_field
from .views import payload, error

COLUMNS=("external_ref","buyer_ref","amount_eur","ordered_at","status")
STATUSES=("placed","kept","returned")

def parse_orders(raw):
    """Validate every CSV row and normalize it into a merchant order record."""
    if not isinstance(raw,str) or not raw.strip() or len(raw)>30000:
        raise ValueError("Provide CSV text up to 30,000 characters.")
    reader=csv.DictReader(io.StringIO(raw.lstrip("\ufeff")),strict=True)
    if reader.fieldnames!=list(COLUMNS):
        raise ValueError("CSV headers must be: "+",".join(COLUMNS))
    # Reject duplicate references in one file before touching the database.
    seen=set()
    rows=[]
    for line,row in enumerate(reader,2):
        if len(rows)>=200: raise ValueError("Import up to 200 rows at a time.")
        try:
            if None in row or any(v is None for v in row.values()): raise ValueError("Invalid column count.")
            ref=text_field(row,"external_ref",100)
            buyer=text_field(row,"buyer_ref",100,False)
            if "@" in buyer: raise ValueError("Use pseudonymous customer references, not email addresses.")
            if ref in seen: raise ValueError("Duplicate order reference within CSV.")
            seen.add(ref)
            # Decimal avoids floating-point rounding; persistence uses integer euro cents.
            amount=Decimal(row["amount_eur"].strip())
            if not amount.is_finite() or not 0<=amount<=1000000 or amount*100!=(amount*100).to_integral_value():
                raise ValueError("Amount must be nonnegative EUR with at most two decimal places.")
            when=date.fromisoformat(row["ordered_at"].strip())
            if when>timezone.localdate(): raise ValueError("Order date cannot be in the future.")
            status=row["status"].strip()
            if status not in STATUSES: raise ValueError("Invalid order status.")
            rows.append(dict(external_ref=ref,buyer_ref=buyer,amount_cents=int(amount*100),ordered_at=when,status=status))
        except (ValueError,InvalidOperation) as exc:
            raise ValueError(f"CSV line {line}: {exc}") from exc
    if not rows: raise ValueError("No order rows found.")
    return rows

@never_cache
@require_POST
def import_orders(request):
    """Import validated orders atomically into an owned store and skip existing references."""
    if not retailer_only(request): return reject("Retailer account required.",403)
    try:
        data=payload(request)
        sid=data.get("store_id")
        if type(sid) is not int: raise ValueError("Choose a store.")
        if not Store.objects.filter(pk=sid,owner=request.user).exists():
            return reject("Store not found.",404)
        rows=parse_orders(data.get("csv"))
        # Validate first, then lock the owned store and write all new records together.
        with transaction.atomic():
            store=Store.objects.select_for_update().get(pk=sid,owner=request.user)
            refs=[row["external_ref"] for row in rows]
            existing=set(RetailOrder.objects.filter(store=store,external_ref__in=refs).values_list("external_ref",flat=True))
            new=[RetailOrder(store=store,**row) for row in rows if row["external_ref"] not in existing]
            RetailOrder.objects.bulk_create(new)
        return JsonResponse({"created":len(new),"skipped_existing":len(existing)},status=201)
    except (ValueError,csv.Error) as exc: return error(exc)
    except IntegrityError: return reject("Concurrent import conflict. Retry the CSV.",409)
