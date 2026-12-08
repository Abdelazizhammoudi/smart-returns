"""Staged SaaS foundation: real accounts, tenant-scoped data, sandbox-only billing."""
import uuid
from datetime import date
from django.conf import settings
from django.contrib.auth import get_user_model, authenticate, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.db.models import Count, Sum, Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from .models import AccountProfile, RetailSubscription, PaymentRecord, RetailOrder, Store, Product, ProductSize
from .engine import RULES, validate_garment
from .billing import PLANS, plan_quote, add_months
from .views import payload, error
User=get_user_model()

def role(user):
    if not user.is_authenticated: return "guest"
    if user.is_staff and user.is_superuser: return "admin"
    return getattr(getattr(user,"smart_profile",None),"role","shopper")

def identity(user):
    if not user.is_authenticated: return None
    return {"id":user.pk,"name":user.first_name or user.get_username(),"email":user.email,"role":role(user)}

def text_field(data,key,limit,required=True):
    v=data.get(key,"")
    if not isinstance(v,str) or len(v.strip())>limit or (required and not v.strip()):
        raise ValueError("Invalid "+key.replace("_"," ")+".")
    return v.strip()

def email_field(data):
    email=text_field(data,"email",150).lower()
    validate_email(email)
    return email

def reject(message,status): return error(message,status)

def retailer_only(request):
    return role(request.user)=="retailer"

@never_cache
@require_GET
@ensure_csrf_cookie
def me(request):
    return JsonResponse({"user":identity(request.user),"sandbox":settings.SAAS_SANDBOX,"registration_enabled":settings.SAAS_REGISTRATION_ENABLED,"release":"saas-foundation-1.1"})

@never_cache
@require_POST
def register(request):
    if not settings.SAAS_REGISTRATION_ENABLED: return reject("Registration is disabled on this server.",503)
    if request.user.is_authenticated: return reject("Sign out before registering.",409)
    try:
        d=payload(request); name=text_field(d,"name",150); email=email_field(d)
        if not settings.DEBUG and email not in settings.SAAS_TEST_EMAILS:
            return reject("Registration is restricted to approved staging test accounts.",403)
        kind=d.get("role","shopper")
        if kind not in ("shopper","retailer"): raise ValueError("Invalid registration type.")
        password=d.get("password")
        if not isinstance(password,str) or len(password)>128: raise ValueError("Invalid password.")
        user=User(username=email,email=email,first_name=name)
        validate_password(password,user)
        with transaction.atomic():
            if User.objects.filter(Q(username__iexact=email)|Q(email__iexact=email)).exists():
                return reject("Unable to create account. Try signing in or use a different email.",409)
            user.set_password(password);user.save()
            AccountProfile.objects.create(user=user,role=kind)
        login(request,user,backend="django.contrib.auth.backends.ModelBackend")
        return JsonResponse({"user":identity(user)},status=201)
    except ValidationError as exc:
        return reject(" ".join(exc.messages),400)
    except ValueError as exc: return error(exc)
    except IntegrityError: return reject("Unable to create account.",409)

@never_cache
@require_POST
def signin(request):
    try:
        d=payload(request); email=email_field(d); password=d.get("password")
        if not isinstance(password,str) or len(password)>128: raise ValueError("Invalid credentials.")
        user=authenticate(request,username=email,password=password)
        if user is None:
            existing=list(User.objects.filter(email__iexact=email,is_active=True).values_list("username",flat=True)[:2])
            if len(existing)==1 and existing[0]!=email:
                user=authenticate(request,username=existing[0],password=password)
        if user is None: return reject("Invalid email or password.",401)
        login(request,user)
        return JsonResponse({"user":identity(user)})
    except (ValueError,ValidationError): return reject("Invalid email or password.",400)

@never_cache
@require_POST
def signout(request):
    logout(request)
    return JsonResponse({"user":None})

def sub_info(owner):
    s=RetailSubscription.objects.filter(owner=owner).first()
    if not s: return None
    return {"plan":s.plan,"interval":s.interval,"cohort":s.cohort,"amount_cents":s.amount_cents,
            "status":s.status if s.ends_at>timezone.localdate() else "expired","ends_at":s.ends_at.isoformat()}

def active(owner):
    s=sub_info(owner)
    return s if s and s["status"]=="active" else None

@never_cache
@require_GET
def retailer(request):
    if not retailer_only(request): return reject("Retailer account required.",403)
    stores=Store.objects.filter(owner=request.user).order_by("id")
    orders=RetailOrder.objects.filter(store__owner=request.user)
    counts=orders.aggregate(total=Count("id"),returned=Count("id",filter=Q(status="returned")),kept=Count("id",filter=Q(status="kept")))
    return JsonResponse({"stores":list(stores.values("id","name","website")),"subscription":sub_info(request.user),
       "plans":PLANS,"payments":list(PaymentRecord.objects.filter(owner=request.user).order_by("-created_at").values("reference","plan","interval","amount_cents","currency","status","created_at")[:100]),
       "orders":list(orders.order_by("-ordered_at","-id").values("id","store_id","external_ref","buyer_ref","amount_cents","status","ordered_at")[:100]),
       "counts":counts,"sandbox":settings.SAAS_SANDBOX})

@never_cache
@require_POST
def store(request):
    if not retailer_only(request): return reject("Retailer account required.",403)
    try:
        d=payload(request); name=text_field(d,"name",120)
        with transaction.atomic():
            User.objects.select_for_update().get(pk=request.user.pk)
            sub=active(request.user)
            existing=Store.objects.filter(owner=request.user)
            if existing.count()>=1 and (not sub or sub["plan"]!="max"):
                return reject("Multiple stores require an active Max package.",403)
            s=Store.objects.create(owner=request.user,name=name)
        return JsonResponse({"id":s.pk,"name":s.name},status=201)
    except ValueError as exc: return error(exc)

@never_cache
@require_POST
def order(request):
    if not retailer_only(request): return reject("Retailer account required.",403)
    try:
        d=payload(request)
        if type(d.get("store_id")) is not int: raise ValueError("Choose a store.")
        s=Store.objects.filter(pk=d["store_id"],owner=request.user).first()
        if not s: return reject("Store not found.",404)
        if d.get("action")=="status":
            if type(d.get("id")) is not int or d.get("status") not in ("placed","kept","returned"): raise ValueError("Invalid order update.")
            changed=RetailOrder.objects.filter(pk=d["id"],store=s).update(status=d["status"])
            return JsonResponse({"saved":True}) if changed else reject("Order not found.",404)
        ref=text_field(d,"external_ref",100); buyer=text_field(d,"buyer_ref",100,False)
        if "@" in buyer: raise ValueError("Use a pseudonymous customer reference, not an email address.")
        cents=d.get("amount_cents")
        if type(cents) is not int or not 0<=cents<=100000000: raise ValueError("Invalid amount.")
        when=date.fromisoformat(text_field(d,"ordered_at",10))
        if when>timezone.localdate(): raise ValueError("Order date cannot be in the future.")
        o=RetailOrder.objects.create(store=s,external_ref=ref,buyer_ref=buyer,amount_cents=cents,ordered_at=when)
        return JsonResponse({"id":o.pk},status=201)
    except ValueError as exc: return error(exc)
    except IntegrityError: return reject("This order reference already exists in your store.",409)

@never_cache
@require_POST
def subscription(request):
    if not retailer_only(request): return reject("Retailer account required.",403)
    try:
        d=payload(request)
        if d.get("action")!="cancel" and not settings.SAAS_SANDBOX: return reject("Sandbox checkout is disabled. A payment provider is not configured.",503)
        with transaction.atomic():
            User.objects.select_for_update().get(pk=request.user.pk)
            current=RetailSubscription.objects.filter(owner=request.user).first()
            if d.get("action")=="cancel":
                if current:
                    current.status="cancelled";current.save(update_fields=["status","updated_at"])
                return JsonResponse({"subscription":sub_info(request.user)})
            if d.get("action")!="purchase": raise ValueError("Unknown billing action.")
            key=str(uuid.UUID(text_field(d,"request_id",36)))
            existing=PaymentRecord.objects.filter(reference=key,owner=request.user).first()
            if existing:
                if existing.plan!=d.get("plan") or existing.interval!=d.get("interval"):
                    return reject("Payment request already used for a different package.",409)
                return JsonResponse({"subscription":sub_info(request.user),"reference":key})
            cohort=current.cohort if current else ("2027" if timezone.localdate().year<=2027 else "2028+")
            q=plan_quote(d.get("plan"),cohort,d.get("interval"))
            if current and current.status=="active" and current.ends_at>timezone.localdate() and current.plan==q["plan"] and current.interval==q["interval"]:
                return reject("Package already active.",409)
            RetailSubscription.objects.update_or_create(owner=request.user,defaults={"plan":q["plan"],"cohort":cohort,"interval":q["interval"],
                "amount_cents":q["amount_eur"]*100,"status":"active","ends_at":add_months(timezone.localdate(),12 if q["interval"]=="annual" else 1)})
            PaymentRecord.objects.create(owner=request.user,plan=q["plan"],interval=q["interval"],amount_cents=q["amount_eur"]*100,reference=key)
        return JsonResponse({"subscription":sub_info(request.user),"reference":key},status=201)
    except ValueError as exc: return error(exc)
    except IntegrityError: return reject("Payment reference conflict.",409)

@never_cache
@require_GET
def staff(request):
    if role(request.user)!="admin": return reject("Administrator access required.",403)
    return JsonResponse({"counts":{"retailers":AccountProfile.objects.filter(role="retailer").count(),"shoppers":AccountProfile.objects.filter(role="shopper").count(),
        "stores":Store.objects.count(),"tracked_orders":RetailOrder.objects.count(),"sandbox_payments":PaymentRecord.objects.count()},
        "sandbox_total_cents":PaymentRecord.objects.aggregate(total=Sum("amount_cents"))["total"] or 0,
        "retailers":list(AccountProfile.objects.filter(role="retailer").order_by("-created_at").values("user_id","user__email","user__first_name","created_at")[:100]),
        "subscriptions":list(RetailSubscription.objects.order_by("-updated_at").values("owner__email","plan","status","ends_at","amount_cents")[:100]),
        "payments":list(PaymentRecord.objects.order_by("-created_at").values("owner__email","plan","reference","amount_cents","status","created_at")[:100])})


@never_cache
@require_GET
def catalog(request):
    if not retailer_only(request):
        return reject("Retailer account required.",403)
    products=Product.objects.filter(store__owner=request.user).prefetch_related("sizes").order_by("id")[:200]
    return JsonResponse({"products":[{"id":p.id,"store_id":p.store_id,"name":p.name,"sku":p.sku,
        "category":p.category,"fabric":p.fabric,"sizes":[{"id":s.id,"label":s.label,"measurements":s.measurements} for s in p.sizes.all()]} for p in products],
        "categories":list(RULES)})

@never_cache
@require_POST
def catalog_action(request):
    if not retailer_only(request):
        return reject("Retailer account required.",403)
    try:
        d=payload(request)
        action=d.get("action")
        if action=="create_product":
            if type(d.get("store_id")) is not int: raise ValueError("Choose a store.")
            store=Store.objects.filter(pk=d["store_id"],owner=request.user).first()
            if not store: return reject("Store not found.",404)
            category=d.get("category")
            if category not in ("tee","trousers"): raise ValueError("Unsupported garment category.")
            p=Product.objects.create(store=store,name=text_field(d,"name",150),sku=text_field(d,"sku",80),
                category=category,fabric=text_field(d,"fabric",120,False),published=False)
            return JsonResponse({"id":p.id},status=201)
        if type(d.get("product_id")) is not int: raise ValueError("Choose a product.")
        p=Product.objects.filter(pk=d["product_id"],store__owner=request.user).first()
        if not p: return reject("Product not found.",404)
        if action=="save_size":
            label=text_field(d,"label",20)
            measurements=validate_garment(p.category,d.get("measurements"))
            ProductSize.objects.update_or_create(product=p,label=label,defaults={"measurements":measurements})
            return JsonResponse({"saved":True})
        if action=="remove_size":
            if type(d.get("size_id")) is not int: raise ValueError("Choose a size.")
            n,_=ProductSize.objects.filter(pk=d["size_id"],product=p,product__published=False).delete()
            if not n:return reject("Draft size not found.",404)
            return JsonResponse({"saved":True})
        raise ValueError("Unknown catalog action.")
    except ValueError as exc: return error(exc)
    except IntegrityError: return reject("Duplicate product SKU in this store.",409)
