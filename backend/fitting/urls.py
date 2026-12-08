"""URL routes for fitting API endpoints."""

from django.urls import path

from . import views, billing, prototype


urlpatterns = [
    path("billing/", billing.billing_catalog),
    path("billing/action/", billing.billing_action),
    path("prototype/profile/", prototype.profile),
    path("prototype/advise/", prototype.advise),
    path("prototype/stats/", prototype.stats),
    path("prototype/tools/", prototype.tools),
    path("prototype/integration/", prototype.integration),
    path("prototype/report/", prototype.report),
    path("products/", views.catalog),
    path("recommend/", views.fit),
    path("feedback/", views.feedback),
]
