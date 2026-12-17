from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import BuddyRequest
from .serializers import BuddyRequestSerializer


class BuddyRequestViewSet(viewsets.ModelViewSet):
    serializer_class = BuddyRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = BuddyRequest.objects.filter(Q(from_user=user) | Q(to_user=user))

        status_param = self.request.query_params.get("status")
        if status_param:
            qs = qs.filter(status=status_param)

        direction = self.request.query_params.get("direction")
        if direction == "sent":
            qs = qs.filter(from_user=user)
        elif direction == "received":
            qs = qs.filter(to_user=user)

        return qs.order_by("-created_at")

    def perform_destroy(self, instance):
        # Pending: only the sender can cancel (the recipient should decline instead).
        # Accepted/declined: either person can remove the connection (the queryset already
        # limits this to the two people involved).
        if instance.status == BuddyRequest.Status.PENDING and instance.from_user_id != self.request.user.id:
            raise PermissionDenied("Only the sender can cancel a pending request — decline it instead.")
        instance.delete()

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        buddy_request = self.get_object()
        if buddy_request.to_user_id != request.user.id:
            raise PermissionDenied("Only the recipient can accept this request.")
        buddy_request.status = BuddyRequest.Status.ACCEPTED
        buddy_request.responded_at = timezone.now()
        buddy_request.save(update_fields=["status", "responded_at"])
        return Response(self.get_serializer(buddy_request).data)

    @action(detail=True, methods=["post"])
    def decline(self, request, pk=None):
        buddy_request = self.get_object()
        if buddy_request.to_user_id != request.user.id:
            raise PermissionDenied("Only the recipient can decline this request.")
        buddy_request.status = BuddyRequest.Status.DECLINED
        buddy_request.responded_at = timezone.now()
        buddy_request.save(update_fields=["status", "responded_at"])
        return Response(self.get_serializer(buddy_request).data)
