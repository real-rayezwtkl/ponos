from rest_framework.routers import DefaultRouter

from .views import TaskAttachmentViewSet

router = DefaultRouter()
router.register("", TaskAttachmentViewSet, basename="task-attachment")

urlpatterns = router.urls
