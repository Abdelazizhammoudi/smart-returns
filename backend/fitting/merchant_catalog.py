"""Authenticated retailer product and size-chart management."""
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST
from .models import Product, ProductSize, Store
from .engine import RULES, validate_garment
from .saas import retailer_only, reject, text_field, active
from .store_access import store_enabled
from .views import payload, error


@never_cache
@require_GET
def catalog(request):
    """List the authenticated retailer's own products and garment size charts."""
    if not retailer_only(request):
        return reject("Retailer account required.",403)
    products=Product.objects.filter(store__owner=request.user).prefetch_related("sizes").order_by("id")[:200]
    return JsonResponse({"products":[{"id":p.id,"store_id":p.store_id,"name":p.name,"sku":p.sku,
        "category":p.category,"fabric":p.fabric,"published":p.published,"sizes":[{"id":s.id,"label":s.label,"measurements":s.measurements} for s in p.sizes.all()]} for p in products],
        "categories":list(RULES)})

@never_cache
@require_POST
def catalog_action(request):
    """Create products, maintain size charts, or publish and unpublish owned widgets."""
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
        if action=="publish":
            if not active(request.user):
                return reject("An active subscription is required to publish a fitting widget.",403)
            if not store_enabled(p.store):
                return reject("This store requires an active Max package.",403)
            with transaction.atomic():
                p=Product.objects.select_for_update().get(pk=p.pk,store__owner=request.user)
                sizes=list(p.sizes.filter(available=True))
                if not sizes: raise ValueError("Add at least one available size first.")
                for size in sizes: validate_garment(p.category,size.measurements)
                p.published=True
                p.save(update_fields=["published"])
            return JsonResponse({"saved":True,"widget_path":f"/widget/{p.store_id}/{p.pk}/"})
        if action=="unpublish":
            p.published=False
            p.save(update_fields=["published"])
            return JsonResponse({"saved":True})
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
