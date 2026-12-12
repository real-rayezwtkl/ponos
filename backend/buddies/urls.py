from rest_framework.routers import DefaultRouter

from .views import BuddyRequestViewSet

router = DefaultRouter()
router.register("requests", BuddyRequestViewSet, basename="buddy-request")

urlpatterns = router.urls
