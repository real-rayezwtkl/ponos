from django.db.models import Q
from rest_framework import serializers

from accounts.serializers import UserSerializer

from todos.models import Task

from .models import MAX_ATTACHMENT_SIZE_BYTES, TaskAttachment


class TaskAttachmentSerializer(serializers.ModelSerializer):
    uploaded_by = UserSerializer(read_only=True)

    class Meta:
        model = TaskAttachment
        fields = [
            "id",
            "task",
            "uploaded_by",
            "file",
            "original_name",
            "size_bytes",
            "content_type",
            "created_at",
        ]
        read_only_fields = ["id", "uploaded_by", "original_name", "size_bytes", "content_type", "created_at"]

    def validate_task(self, task):
        user = self.context["request"].user
        visible = Task.objects.filter(Q(owner=user) | Q(assignee=user) | Q(group__members=user), pk=task.pk)
        if not visible.exists():
            raise serializers.ValidationError("You can't attach files to that task.")
        return task

    def validate_file(self, value):
        if value.size > MAX_ATTACHMENT_SIZE_BYTES:
            raise serializers.ValidationError("Files must be 5 MB or smaller.")
        return value

    def create(self, validated_data):
        file = validated_data["file"]
        return TaskAttachment.objects.create(
            task=validated_data["task"],
            uploaded_by=self.context["request"].user,
            file=file,
            original_name=file.name,
            size_bytes=file.size,
            content_type=getattr(file, "content_type", "") or "",
        )
