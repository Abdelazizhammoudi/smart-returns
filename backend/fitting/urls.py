"""URL routes for fitting API endpoints."""

from django.urls import path

from . import views, billing


urlpatterns = [
    path("billing/", billing.billing_catalog),
    path("billing/action/", billing.billing_action),
    path("products/", views.catalog),
    path("recommend/", views.fit),
    path("feedback/", views.feedback),
]
