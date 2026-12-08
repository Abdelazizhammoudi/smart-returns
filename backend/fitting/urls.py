"""URL routes for fitting API endpoints."""

from django.urls import path

from . import views


urlpatterns = [
    path("products/", views.catalog),
    path("recommend/", views.fit),
    path("feedback/", views.feedback),
]
