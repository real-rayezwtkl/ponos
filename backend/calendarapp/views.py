from django.db.models import Q
from rest_framework import permissions, viewsets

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
