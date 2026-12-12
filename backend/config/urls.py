from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("accounts/", include("allauth.urls")),  # OAuth login/callback endpoints
    path("api/accounts/", include("accounts.urls")),
    path("api/", include("todos.urls")),
    path("api/", include("groups.urls")),
    path("api/buddies/", include("buddies.urls")),
    path("api/pomodoro/", include("pomodoro.urls")),
    path("api/calendar/", include("calendarapp.urls")),
    path("api/notifications/", include("notifications.urls")),
    path("api/timeline/", include("timeline.urls")),
    path("api/attachments/", include("attachments.urls")),
]

if settings.DEBUG:
    # In production, serve uploaded files from cloud storage (S3/R2) instead —
    # see docs/DEPLOYMENT.md.
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
