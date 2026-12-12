from rest_framework.routers import DefaultRouter

from .views import GroupViewSet, MembershipViewSet, NoteViewSet

router = DefaultRouter()
router.register("groups", GroupViewSet, basename="group")
router.register("memberships", MembershipViewSet, basename="membership")
router.register("notes", NoteViewSet, basename="note")

urlpatterns = router.urls
