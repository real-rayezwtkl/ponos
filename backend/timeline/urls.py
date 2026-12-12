from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import AvailabilityWindowViewSet, SuggestScheduleView

router = DefaultRouter()
router.register("availability", AvailabilityWindowViewSet, basename="availability-window")

urlpatterns = router.urls + [
    path("suggest/", SuggestScheduleView.as_view(), name="timeline-suggest"),
]
