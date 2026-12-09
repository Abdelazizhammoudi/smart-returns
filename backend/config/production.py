"""Hosted SaaS beta settings: PostgreSQL, secure cookies and explicit sandbox opt-ins."""
import os
import dj_database_url

from .settings import *

DEBUG = False
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
external_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME", "").strip()
ALLOWED_HOSTS = [host.strip() for host in ALLOWED_HOSTS if host.strip()]
if external_host:
    ALLOWED_HOSTS.append(external_host)
    CSRF_TRUSTED_ORIGINS = [*CSRF_TRUSTED_ORIGINS, f"https://{external_host}"]

DATABASES = {
    "default": dj_database_url.parse(
        os.environ["DATABASE_URL"], conn_max_age=60, conn_health_checks=True
    )
}
ROOT_URLCONF = "config.production_urls"
MIDDLEWARE = [
    MIDDLEWARE[0],
    "whitenoise.middleware.WhiteNoiseMiddleware",
    *MIDDLEWARE[1:],
]
# Vite's hashed assets are served under /assets/ and admin files under /static/.
WHITENOISE_ROOT = BASE_DIR / "frontend_dist"
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_CONTENT_TYPE_NOSNIFF = True

SAAS_SANDBOX = os.environ.get("SAAS_SANDBOX", "0") == "1"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SAMESITE = "Lax"

SAAS_LEGACY_DEMO = False
# Explicit opt-in for isolated staging; do not allow public registration by default.
SAAS_REGISTRATION_ENABLED = os.environ.get("SAAS_REGISTRATION_ENABLED", "0") == "1"

# Public beta registration is explicitly enabled; otherwise require an allowlist.
SAAS_PUBLIC_BETA = os.environ.get("SAAS_PUBLIC_BETA","0") == "1"
SAAS_REGISTRATION_ENABLED = SAAS_REGISTRATION_ENABLED and (SAAS_PUBLIC_BETA or bool(SAAS_TEST_EMAILS))
SAAS_RESTRICT_SIGNUP = not SAAS_PUBLIC_BETA
SAAS_THROTTLE = True

