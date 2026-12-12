from rest_framework import serializers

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
