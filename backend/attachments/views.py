from django.db.models import Q
from rest_framework import permissions, viewsets
from rest_framework.parsers import FormParser, MultiPartParser

from .models import TaskAttachment
from .serializers import TaskAttachmentSerializer


class TaskAttachmentViewSet(viewsets.ModelViewSet):
    serializer_class = TaskAttachmentSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        user = self.request.user
        qs = TaskAttachment.objects.filter(
            Q(task__owner=user) | Q(task__assignee=user) | Q(task__group__members=user)
        ).distinct()
        task_id = self.request.query_params.get("task")
        if task_id:
            qs = qs.filter(task_id=task_id)
        return qs
