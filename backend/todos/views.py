from datetime import timedelta

from django.db.models import Case, Count, F, IntegerField, Q, When
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

from groups.models import Membership

from .models import Tag, Task, TaskHide
from .serializers import TagSerializer, TaskSerializer

# What an assignee / group member may change on someone else's task.
LIMITED_FIELDS = {"status", "priority", "tag_names"}


class TaskPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 200


def _csv(params, name):
    return [v for v in params.get(name, "").split(",") if v]


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = TaskPagination

    def get_queryset(self):
        user = self.request.user
        params = self.request.query_params
        qs = (
            Task.objects.filter(Q(owner=user) | Q(assignee=user) | Q(group__members=user))
            .select_related("owner", "assignee", "suggested_by")
            .prefetch_related("tags")
            .distinct()
        )

        # --- scope ---
        scope, group_id = params.get("scope"), params.get("group")
        if scope == "self":
            # Not tied to a group: my own tasks, or a direct buddy assignment to/from me.
            qs = qs.filter(group__isnull=True).filter(Q(owner=user) | Q(assignee=user))
        elif group_id:
            qs = qs.filter(group_id=group_id)

        # --- hidden tasks (only affects the list; actions like unhide must still find them) ---
        if self.action == "list" and params.get("include_hidden") != "true":
            hidden_ids = TaskHide.objects.filter(user=user).values_list("task_id", flat=True)
            qs = qs.exclude(Q(id__in=hidden_ids) & ~Q(owner=user))

        # --- filters ---
        if priorities := _csv(params, "priority"):
            qs = qs.filter(priority__in=priorities)

        status_param = params.get("status")
        if status_param == "open":
            qs = qs.exclude(status=Task.Status.DONE)
        elif status_param == "done":
            qs = qs.filter(status=Task.Status.DONE)
        elif status_param:
            qs = qs.filter(status__in=status_param.split(","))

        if buckets := _csv(params, "due"):
            today = timezone.localdate()
            week_end = today + timedelta(days=7)
            q = Q()
            for b in buckets:
                if b == "overdue":
                    q |= Q(due_date__date__lt=today) & ~Q(status=Task.Status.DONE)
                elif b == "today":
                    q |= Q(due_date__date=today)
                elif b == "week":
                    q |= Q(due_date__date__gt=today, due_date__date__lte=week_end)
                elif b == "later":
                    q |= Q(due_date__date__gt=week_end)
                elif b == "none":
                    q |= Q(due_date__isnull=True)
            qs = qs.filter(q)

        if tag_ids := [int(t) for t in _csv(params, "tag") if t.isdigit()]:
            # Tags are personal: you can only filter by your own.
            own = list(Tag.objects.filter(owner=user, id__in=tag_ids).values_list("id", flat=True))
            if not own:
                return qs.none()
            if params.get("tag_match") == "all":
                for tid in own:
                    qs = qs.filter(tags__id=tid)
            else:
                qs = qs.filter(tags__id__in=own)

        if text := params.get("q", "").strip():
            qs = qs.filter(title__icontains=text)

        # --- ordering ---
        ordering = params.get("ordering")
        if ordering == "due":
            qs = qs.order_by(F("due_date").asc(nulls_last=True), "-created_at")
        elif ordering == "priority":
            qs = qs.annotate(
                _rank=Case(
                    When(priority=Task.Priority.HIGH, then=0),
                    When(priority=Task.Priority.MEDIUM, then=1),
                    default=2,
                    output_field=IntegerField(),
                )
            ).order_by("_rank", F("due_date").asc(nulls_last=True))
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        user = self.request.user
        if user.is_authenticated:
            context["hidden_task_ids"] = set(TaskHide.objects.filter(user=user).values_list("task_id", flat=True))
        return context

    @staticmethod
    def _can_manage(user, task):
        """The creator, or an owner/admin of the task's group, has full control."""
        if task.owner_id == user.id:
            return True
        return bool(task.group_id) and Membership.objects.filter(
            group_id=task.group_id, user=user, role__in=[Membership.Role.OWNER, Membership.Role.ADMIN]
        ).exists()

    def perform_update(self, serializer):
        task, user = serializer.instance, self.request.user
        if not self._can_manage(user, task) and set(serializer.validated_data) - LIMITED_FIELDS:
            raise PermissionDenied("Only the person who created this task can change that.")
        serializer.save()

    def perform_destroy(self, instance):
        if not self._can_manage(self.request.user, instance):
            raise PermissionDenied("Only the person who created this task (or a group admin) can delete it.")
        instance.delete()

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


class TagViewSet(viewsets.ModelViewSet):
    """Your personal tags. Deleting a tag removes it from every task."""

    serializer_class = TagSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Tag.objects.filter(owner=self.request.user).annotate(task_count=Count("tasks"))

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
