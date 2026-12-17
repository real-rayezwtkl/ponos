"""
Django settings for the Ponos backend.

Auth strategy: django-allauth handles the OAuth handshake (Google/GitHub)
and logs the user into a normal Django session. The React frontend talks to
the DRF API using that session cookie (credentials: 'include'), with CSRF
tokens for unsafe methods — no separate JWT layer needed for v1.
"""

from pathlib import Path
from urllib.parse import urlparse

import dj_database_url
from decouple import Csv, config

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = config("SECRET_KEY", default="dev-secret-key-change-me")
DEBUG = config("DEBUG", default=True, cast=bool)
ALLOWED_HOSTS = config("ALLOWED_HOSTS", default="localhost,127.0.0.1", cast=Csv())
# Comma-separated if you have more than one (e.g. Vercel production + preview URLs).
# Entries without an http(s):// scheme (e.g. a placeholder) are ignored rather than crashing.
FRONTEND_URLS = [
    u.rstrip("/")
    for u in config("FRONTEND_URL", default="http://localhost:5173", cast=Csv())
    if u.startswith(("http://", "https://"))
] or ["http://localhost:5173"]
FRONTEND_URL = FRONTEND_URLS[0]

# Trust hostnames we can work out ourselves, so a missing/placeholder ALLOWED_HOSTS
# can't make every request (including the platform's health check) fail with a 400:
#  - Render injects the service's public hostname as RENDER_EXTERNAL_HOSTNAME
#  - the frontend's host, because Vercel proxies requests and forwards its own Host
_render_host = config("RENDER_EXTERNAL_HOSTNAME", default="")
if _render_host and _render_host not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(_render_host)
for _url in FRONTEND_URLS:
    _host = urlparse(_url).hostname
    if _host and _host not in ALLOWED_HOSTS:
        ALLOWED_HOSTS.append(_host)

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "django.contrib.sites",
    # Third-party
    "rest_framework",
    "corsheaders",
    "allauth",
    "allauth.account",
    "allauth.socialaccount",
    "allauth.socialaccount.providers.google",
    "allauth.socialaccount.providers.github",
    # Ponos apps
    "accounts",
    "todos",
    "groups",
    "buddies",
    "pomodoro",
    "calendarapp",
    "notifications",
    "timeline",
    "attachments",
]

MIDDLEWARE = [
    "config.middleware.OptionalTrailingSlashMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "allauth.account.middleware.AccountMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

DATABASES = {
    "default": dj_database_url.config(
        default=config("DATABASE_URL", default="postgres://ponos:ponos@localhost:5432/ponos")
    )
}

AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Kolkata"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"
# Matches attachments.models.MAX_ATTACHMENT_SIZE_BYTES (5 MB) — reject
# oversized uploads before they're fully buffered into memory.
DATA_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024

# Most hosts (Render, Railway, etc.) wipe local disk on every redeploy, which
# would silently delete task attachments. Set USE_S3=true + the AWS_* vars
# below to instead store uploads in S3 or any S3-compatible bucket (Cloudflare
# R2, Backblaze B2). See docs/DEPLOYMENT.md.
if config("USE_S3", default=False, cast=bool):
    INSTALLED_APPS += ["storages"]
    STORAGES["default"] = {"BACKEND": "storages.backends.s3.S3Storage"}
    AWS_ACCESS_KEY_ID = config("AWS_ACCESS_KEY_ID")
    AWS_SECRET_ACCESS_KEY = config("AWS_SECRET_ACCESS_KEY")
    AWS_STORAGE_BUCKET_NAME = config("AWS_STORAGE_BUCKET_NAME")
    AWS_S3_ENDPOINT_URL = config("AWS_S3_ENDPOINT_URL", default=None)  # e.g. R2's endpoint
    AWS_S3_REGION_NAME = config("AWS_S3_REGION_NAME", default="auto")
    AWS_DEFAULT_ACL = None
    AWS_QUERYSTRING_AUTH = False

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ---- CORS / CSRF (React app on a different origin during dev/production) ----
CORS_ALLOWED_ORIGINS = FRONTEND_URLS
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = FRONTEND_URLS

if not DEBUG:
    # Frontend (Vercel) and backend (Render/Railway/etc.) live on different
    # domains in production, so session/CSRF cookies must be marked
    # SameSite=None + Secure to survive the cross-site fetch.
    SESSION_COOKIE_SAMESITE = "None"
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SAMESITE = "None"
    CSRF_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = True
    # The platform's health check is plain HTTP on an internal port; redirecting it to
    # HTTPS would make the deploy look unhealthy. Everything else still redirects.
    SECURE_REDIRECT_EXEMPT = [r"^api/accounts/csrf/?$"]
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_HSTS_SECONDS = 60 * 60 * 24 * 7  # 1 week; raise once you're confident in HTTPS setup
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    # The Vercel frontend proxies /api and /accounts to this server, so trust the
    # forwarded host/proto to build correct OAuth callback URLs.
    USE_X_FORWARDED_HOST = True
    ACCOUNT_DEFAULT_HTTP_PROTOCOL = "https"

# ---- DRF ----
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
    "DEFAULT_THROTTLE_RATES": {"auth": "20/min"},
    "TEST_REQUEST_DEFAULT_FORMAT": "json",
}

# ---- django-allauth ----
SITE_ID = 1
AUTHENTICATION_BACKENDS = [
    "django.contrib.auth.backends.ModelBackend",
    "allauth.account.auth_backends.AuthenticationBackend",
]
ACCOUNT_EMAIL_VERIFICATION = "optional"
ACCOUNT_LOGIN_METHODS = {"email"}
ACCOUNT_SIGNUP_FIELDS = ["email*", "username*", "password1*", "password2*"]
LOGIN_REDIRECT_URL = FRONTEND_URL
ACCOUNT_LOGOUT_REDIRECT_URL = FRONTEND_URL

SOCIALACCOUNT_PROVIDERS = {
    "google": {
        "APP": {
            "client_id": config("GOOGLE_OAUTH_CLIENT_ID", default=""),
            "secret": config("GOOGLE_OAUTH_CLIENT_SECRET", default=""),
            "key": "",
        },
        "SCOPE": ["profile", "email"],
    },
    "github": {
        "APP": {
            "client_id": config("GITHUB_OAUTH_CLIENT_ID", default=""),
            "secret": config("GITHUB_OAUTH_CLIENT_SECRET", default=""),
            "key": "",
        },
    },
}
SOCIALACCOUNT_LOGIN_ON_GET = True  # lets a plain <a href> start the OAuth flow
EMAIL_BACKEND = config("EMAIL_BACKEND", default="django.core.mail.backends.console.EmailBackend")
