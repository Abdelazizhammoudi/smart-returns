"""Serve the built React app and existing Django routes on one origin."""
from django.conf import settings
from django.http import FileResponse
from django.urls import path
from django.views.decorators.http import require_safe

from .urls import urlpatterns as backend_urlpatterns


@require_safe
def frontend(request, **kwargs):
    """Serve the compiled React entry point for supported frontend routes."""
    return FileResponse(
        (settings.BASE_DIR / "frontend_dist" / "index.html").open("rb"),
        content_type="text/html; charset=utf-8",
    )


urlpatterns = [
    *backend_urlpatterns,
    path("", frontend, name="frontend"),
    path("widget/<int:store_id>/<int:product_id>/", frontend, name="store_widget"),
    path("login/", frontend, name="saas_login"),
    path("register/", frontend, name="saas_register"),
    path("register/retailer/", frontend, name="saas_register_retailer"),
    path("account/", frontend, name="saas_account"),
    path("dashboard/", frontend, name="saas_dashboard"),
    path("staff/", frontend, name="saas_staff"),
    path("retailer/", frontend, name="retailer"),
    path("retailer/savings/", frontend, name="retailer_savings"),
    path("management/revenue/", frontend, name="management_revenue"),
    path("pricing/", frontend, name="pricing"),
    path("pricing/checkout/", frontend, name="billing_checkout"),
    path("pricing/subscription/", frontend, name="billing_subscription"),
    path("pricing/payment/", frontend, name="billing_payment"),
    path("pricing/pilot/", frontend, name="billing_pilot"),
    path("pricing/analytics/", frontend, name="billing_analytics"),
]
