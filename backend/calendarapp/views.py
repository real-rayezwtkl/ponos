from django.db.models import Q
from rest_framework import permissions, viewsets
from rest_framework.exceptions import PermissionDenied

from groups.models import Membership

from .models import CalendarEvent
from .serializers import CalendarEventSerializer


class CalendarEventViewSet(viewsets.ModelViewSet):
    serializer_class = CalendarEventSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = CalendarEvent.objects.filter(
            Q(owner=user) | Q(group__members=user)
        ).distinct()

        scope = self.request.query_params.get("scope")
        group_id = self.request.query_params.get("group")
        if scope == "self":
            qs = qs.filter(group__isnull=True, owner=user)
        elif group_id:
            qs = qs.filter(group_id=group_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def _check_can_change(self, event):
        user = self.request.user
        is_admin = bool(event.group_id) and Membership.objects.filter(
            group_id=event.group_id, user=user, role__in=["owner", "admin"]
        ).exists()
        if event.owner_id != user.id and not is_admin:
            raise PermissionDenied("Only the person who created this event (or a group admin) can change it.")

    def perform_update(self, serializer):
        self._check_can_change(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        self._check_can_change(instance)
        instance.delete()
