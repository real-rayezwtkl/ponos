from django.db.models import Q
from rest_framework import permissions, viewsets
from rest_framework.exceptions import PermissionDenied

from .models import Group, Membership, Note
from .serializers import GroupSerializer, MembershipSerializer, NoteSerializer


class GroupViewSet(viewsets.ModelViewSet):
    serializer_class = GroupSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Group.objects.filter(members=self.request.user).distinct()

    def perform_create(self, serializer):
        group = serializer.save(created_by=self.request.user)
        Membership.objects.create(group=group, user=self.request.user, role=Membership.Role.OWNER)


class MembershipViewSet(viewsets.ModelViewSet):
    http_method_names = ["get", "post", "delete", "head", "options"]
    serializer_class = MembershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Membership.objects.filter(group__members=self.request.user)

    def perform_create(self, serializer):
        group = serializer.validated_data["group"]
        requester_membership = Membership.objects.filter(group=group, user=self.request.user).first()
        if not requester_membership or requester_membership.role not in (
            Membership.Role.OWNER,
            Membership.Role.ADMIN,
        ):
            raise PermissionDenied("Only group owners/admins can add members.")
        serializer.save()


class NoteViewSet(viewsets.ModelViewSet):
    serializer_class = NoteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Note.objects.filter(
            Q(author=user)
            | Q(group__members=user, is_shared=True)
        ).distinct()

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
