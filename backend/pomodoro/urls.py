from rest_framework.routers import DefaultRouter

from .views import PomodoroSessionViewSet

router = DefaultRouter()
router.register("sessions", PomodoroSessionViewSet, basename="pomodoro-session")

urlpatterns = router.urls
