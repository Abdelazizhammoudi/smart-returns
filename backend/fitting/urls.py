"""URL routes for fitting API endpoints."""

from django.urls import path

from . import views, billing, prototype, saas, merchant_catalog, widget_views, order_import, merchant_analytics, widget_settings, support


urlpatterns = [
    path("saas/me/", saas.me),
    path("saas/register/", saas.register),
    path("saas/login/", saas.signin),
    path("saas/logout/", saas.signout),
    path("saas/retailer/", saas.retailer),
    path("saas/analytics/", merchant_analytics.analytics),
    path("saas/store/", saas.store),
    path("saas/store/<int:store_id>/widget/", widget_settings.configuration),
    path("saas/catalog/", merchant_catalog.catalog),
    path("saas/catalog/action/", merchant_catalog.catalog_action),
    path("saas/order/", saas.order),
    path("saas/orders/import/", order_import.import_orders),
    path("saas/subscription/", saas.subscription),
    path("saas/staff/", saas.staff),
    path("saas/support/", support.tickets),
    path("saas/support/assistant/", support.assistant),
    path("saas/support/<int:ticket_id>/", support.ticket_detail),
    path("billing/", billing.billing_catalog),
    path("billing/action/", billing.billing_action),
    path("prototype/profile/", prototype.profile),
    path("prototype/advise/", prototype.advise),
    path("prototype/stats/", prototype.stats),
    path("prototype/tools/", prototype.tools),
    path("prototype/integration/", prototype.integration),
    path("prototype/report/", prototype.report),
    path("widget/<int:store_id>/<int:product_id>/", widget_views.detail),
    path("widget/<int:store_id>/<int:product_id>/advice/", widget_views.advice),
    path("products/", views.catalog),
    path("recommend/", views.fit),
    path("feedback/", views.feedback),
]
