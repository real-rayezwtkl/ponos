from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import Task, TaskHide
from .serializers import TaskSerializer


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Task.objects.filter(
            Q(owner=user) | Q(assignee=user) | Q(group__members=user)
        ).distinct()

        scope = self.request.query_params.get("scope")
        group_id = self.request.query_params.get("group")
        if scope == "self":
            # "Self" means: not tied to a group — either my own personal
            # tasks, or a direct buddy assignment to/from me.
            qs = qs.filter(group__isnull=True).filter(Q(owner=user) | Q(assignee=user))
        elif group_id:
            qs = qs.filter(group_id=group_id)

        if self.request.query_params.get("include_hidden") != "true":
            hidden_ids = TaskHide.objects.filter(user=user).values_list("task_id", flat=True)
            qs = qs.exclude(id__in=hidden_ids, owner=user)  # owners still see their own; others get hidden

        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        user = self.request.user
        if user.is_authenticated:
            context["hidden_task_ids"] = set(
                TaskHide.objects.filter(user=user).values_list("task_id", flat=True)
            )
        return context

    @action(detail=True, methods=["post"])
    def hide(self, request, pk=None):
        task = self.get_object()
        TaskHide.objects.get_or_create(user=request.user, task=task)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def unhide(self, request, pk=None):
        task = self.get_object()
        TaskHide.objects.filter(user=request.user, task=task).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        task = self.get_object()
        if task.assignee_id != request.user.id:
            raise PermissionDenied("Only the assignee can accept this task.")
        task.assignment_status = Task.AssignmentStatus.ACCEPTED
        task.save(update_fields=["assignment_status"])
        return Response(self.get_serializer(task).data)

    @action(detail=True, methods=["post"])
    def decline(self, request, pk=None):
        task = self.get_object()
        if task.assignee_id != request.user.id:
            raise PermissionDenied("Only the assignee can decline this task.")
        task.assignment_status = Task.AssignmentStatus.DECLINED
        task.save(update_fields=["assignment_status"])
        return Response(self.get_serializer(task).data)
