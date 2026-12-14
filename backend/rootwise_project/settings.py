"""
Django settings for RootWise AI backend.
"""
from pathlib import Path
import json

from django.db.backends.signals import connection_created

BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_DIR = BASE_DIR / "database"
REPORTS_DIR = BASE_DIR / "reports"
MEDIA_DIR = BASE_DIR / "media"
IOT_UPLOADS_DIR = BASE_DIR / "dataset" / "iot_uploads"
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"

DATABASE_DIR.mkdir(parents=True, exist_ok=True)
MEDIA_DIR.mkdir(parents=True, exist_ok=True)
IOT_UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

SECRET_KEY = "rootwise-ai-django-dev-secret-key-change-in-production"
DEBUG = True
ALLOWED_HOSTS = ["*"]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "crop_api",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

CORS_ALLOW_ALL_ORIGINS = True
DATA_UPLOAD_MAX_MEMORY_SIZE = 10485760  # 10 MB for base64 camera frames
FILE_UPLOAD_MAX_MEMORY_SIZE = 10485760

ROOT_URLCONF = "rootwise_project.urls"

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

WSGI_APPLICATION = "rootwise_project.wsgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": DATABASE_DIR / "rootwise_django.db",
    }
}

AUTH_PASSWORD_VALIDATORS = []

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
SILENCED_SYSTEM_CHECKS = ["fields.E180"]


def register_sqlite_json_support(sender, connection, **kwargs):
    """Provide JSON_VALID for SQLite builds without JSON1 support."""
    if connection.vendor != "sqlite":
        return

    def json_valid(value):
        if value is None:
            return 0
        if isinstance(value, bytes):
            value = value.decode("utf-8", errors="replace")
        try:
            json.loads(value)
            return 1
        except (TypeError, ValueError, json.JSONDecodeError):
            return 0

    connection.connection.create_function("JSON_VALID", 1, json_valid)


connection_created.connect(
    register_sqlite_json_support,
    dispatch_uid="rootwise_sqlite_json_support",
)
