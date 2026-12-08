"""Serve the built React app and existing Django routes on one origin."""
from django.conf import settings
from django.http import FileResponse
from django.urls import path
from django.views.decorators.http import require_safe

from .urls import urlpatterns as backend_urlpatterns


@require_safe
def frontend(request):
    return FileResponse(
        (settings.BASE_DIR / "frontend_dist" / "index.html").open("rb"),
        content_type="text/html; charset=utf-8",
    )


urlpatterns = [*backend_urlpatterns, path("", frontend, name="frontend"), path("pricing/", frontend, name="pricing")]
