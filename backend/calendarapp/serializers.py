from django.db.models import Q
from rest_framework import serializers

from groups.models import Membership
from todos.models import Task

from .models import CalendarEvent


class CalendarEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalendarEvent
        fields = [
            "id",
            "title",
            "description",
            "owner",
            "group",
            "linked_task",
            "start_time",
            "end_time",
            "all_day",
            "created_at",
        ]
        read_only_fields = ["id", "owner", "created_at"]

    def validate(self, data):
        user = self.context["request"].user
        group = data.get("group")
        if group and not Membership.objects.filter(group=group, user=user).exists():
            raise serializers.ValidationError("You're not a member of that group.")
        task = data.get("linked_task")
        if task and not Task.objects.filter(Q(owner=user) | Q(assignee=user) | Q(group__members=user), pk=task.pk).exists():
            raise serializers.ValidationError("You can't link to that task.")
        return data
