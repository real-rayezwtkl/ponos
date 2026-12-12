from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            "id",
            "verb",
            "message",
            "related_task",
            "related_buddy_request",
            "related_group",
            "is_read",
            "created_at",
        ]
        read_only_fields = fields
