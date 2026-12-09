"""JSON API views for the fitting service."""

import json

from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .engine import RULES, recommend
from .models import Feedback, Product, ProductSize


def payload(request):
    """Parse and validate the JSON body shared by mutation endpoints."""
    if request.content_type != "application/json":
        raise ValueError("Expected JSON.")

    try:
        result = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        raise ValueError("Invalid JSON.")

    if not isinstance(result, dict):
        raise ValueError("Expected JSON object.")

    return result


def error(message, status=400):
    """Return the API's consistent JSON error shape."""
    return JsonResponse({"error": str(message)}, status=status)


def variant(size):
    """Serialize one available garment size for the catalog and fit engine."""
    return {
        "id": size.id,
        "label": size.label,
        "measurements": size.measurements,
    }


@require_GET
@ensure_csrf_cookie
def catalog(request):
    """Return published products with their available size measurements."""
    products = (
        Product.objects.filter(published=True, store__owner__username='demo-owner')
        .select_related("store")
        .prefetch_related("sizes")
    )

    return JsonResponse(
        {
            "products": [
                {
                    "id": product.id,
                    "name": product.name,
                    "category": product.category,
                    "store": product.store.name,
                    "fabric": product.fabric,
                    "description": product.description,
                    "sizes": [
                        variant(size)
                        for size in product.sizes.all()
                        if size.available
                    ],
                    "required_measurements": [
                        "height",
                        *RULES[product.category],
                    ],
                }
                for product in products
            ],
        }
    )


@require_POST
def fit(request):
    """Legacy precise measurement endpoint; Pro/Max only."""
    from .entitlements import entitlement
    if "measurements" not in entitlement(request)["features"]:
        return error("Detailed measurements require Pro or Max.", 403)
    try:
        data = payload(request)
        product_id = data.get("product_id")
        if type(product_id) is not int:
            raise ValueError("Invalid product ID.")

        product = Product.objects.get(id=product_id, published=True, store__owner__username='demo-owner')
        available_sizes = [
            variant(size)
            for size in product.sizes.filter(available=True)
        ]
        result = recommend(
            product.category,
            data.get("body"),
            available_sizes,
            data.get("preference", "regular"),
        )
        return JsonResponse(result)
    except Product.DoesNotExist:
        return error("Product not found.", 404)
    except ValueError as exc:
        return error(exc)


@require_POST
def feedback(request):
    """Store one anonymous feedback result per size in the current session."""
    try:
        data = payload(request)
        size_id = data.get("variant_id")
        outcome = data.get("outcome")

        if type(size_id) is not int or outcome not in (
            "good",
            "tight",
            "loose",
            "other",
        ):
            raise ValueError("Invalid feedback.")

        size = ProductSize.objects.get(
            id=size_id,
            available=True,
            product__published=True,
            product__store__owner__username='demo-owner',
        )
        seen = request.session.get("feedback_sizes", [])

        if size_id in seen:
            return error("Feedback already submitted for this size.", 409)
        if len(seen) >= 50:
            return error("Feedback limit reached.", 429)

        Feedback.objects.create(size=size, outcome=outcome)
        request.session["feedback_sizes"] = seen + [size_id]
        return JsonResponse({"saved": True}, status=201)
    except ProductSize.DoesNotExist:
        return error("Size not found.", 404)
    except ValueError as exc:
        return error(exc)
