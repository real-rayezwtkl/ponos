from django.db.models import Q
from rest_framework import permissions, viewsets
from rest_framework.exceptions import PermissionDenied

from .models import Group, Membership, Note
from .serializers import GroupSerializer, MembershipSerializer, NoteSerializer

OWNER, ADMIN, MEMBER = Membership.Role.OWNER, Membership.Role.ADMIN, Membership.Role.MEMBER


def role_in(group, user):
    m = Membership.objects.filter(group=group, user=user).first()
    return m.role if m else None


class GroupViewSet(viewsets.ModelViewSet):
    serializer_class = GroupSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Group.objects.filter(members=self.request.user).distinct()

    def perform_create(self, serializer):
        group = serializer.save(created_by=self.request.user)
        Membership.objects.create(group=group, user=self.request.user, role=OWNER)

    def perform_update(self, serializer):
        if role_in(serializer.instance, self.request.user) not in (OWNER, ADMIN):
            raise PermissionDenied("Only group owners and admins can edit the group.")
        serializer.save()

    def perform_destroy(self, instance):
        if role_in(instance, self.request.user) != OWNER:
            raise PermissionDenied("Only the group owner can delete this group.")
        # Cascades to the group's tasks, notes, calendar events and memberships.
        instance.delete()


class MembershipViewSet(viewsets.ModelViewSet):
    http_method_names = ["get", "post", "delete", "head", "options"]
    serializer_class = MembershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Membership.objects.filter(group__members=self.request.user)

    def perform_create(self, serializer):
        group = serializer.validated_data["group"]
        if role_in(group, self.request.user) not in (OWNER, ADMIN):
            raise PermissionDenied("Only group owners/admins can add members.")
        serializer.save()

    def perform_destroy(self, instance):
        """Leave a group (yourself), or remove someone (owner: anyone else; admin: plain members)."""
        user = self.request.user
        if instance.user_id == user.id:
            if instance.role == OWNER:
                raise PermissionDenied("The owner can't leave — delete the group instead.")
            instance.delete()
            return
        mine = role_in(instance.group, user)
        if (mine == OWNER and instance.role != OWNER) or (mine == ADMIN and instance.role == MEMBER):
            instance.delete()
            return
        raise PermissionDenied("You don't have permission to remove this member.")


class NoteViewSet(viewsets.ModelViewSet):
    serializer_class = NoteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Note.objects.filter(Q(author=user) | Q(group__members=user, is_shared=True)).distinct()

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    def perform_update(self, serializer):
        if serializer.instance.author_id != self.request.user.id:
            raise PermissionDenied("Only the author can edit a note.")
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        is_admin = bool(instance.group_id) and role_in(instance.group, user) in (OWNER, ADMIN)
        if instance.author_id != user.id and not is_admin:
            raise PermissionDenied("Only the author or a group admin can delete this note.")
        instance.delete()
