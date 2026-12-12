from rest_framework import serializers

from accounts.serializers import UserSerializer
from buddies.models import BuddyRequest

from .models import Task, TaskHide


class TaskSerializer(serializers.ModelSerializer):
    owner = UserSerializer(read_only=True)
    assignee = UserSerializer(read_only=True)
    suggested_by = UserSerializer(read_only=True)
    assignee_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    is_hidden = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            "id",
            "title",
            "description",
            "owner",
            "assignee",
            "assignee_id",
            "suggested_by",
            "group",
            "status",
            "priority",
            "assignment_status",
            "due_date",
            "estimated_minutes",
            "is_hidden",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "owner",
            "suggested_by",
            "assignment_status",
            "created_at",
            "updated_at",
        ]

    def get_is_hidden(self, obj):
        user = self.context["request"].user
        # Prefetched in the viewset as `_hidden_task_ids` for efficiency.
        hidden_ids = self.context.get("hidden_task_ids")
        if hidden_ids is not None:
            return obj.id in hidden_ids
        return TaskHide.objects.filter(user=user, task=obj).exists()

    def validate(self, data):
        assignee_id = data.get("assignee_id")
        group = data.get("group")
        request = self.context["request"]
        if assignee_id and assignee_id != request.user.id and not group:
            # A direct (non-group) assignment requires an accepted buddy connection.
            if not BuddyRequest.are_buddies(request.user, assignee_id):
                raise serializers.ValidationError(
                    "You can only assign tasks directly to an accepted buddy."
                )
        return data

    def create(self, validated_data):
        assignee_id = validated_data.pop("assignee_id", None)
        request = self.context["request"]
        task = Task.objects.create(owner=request.user, assignee_id=assignee_id, **validated_data)
        # If someone creates a task and assigns it to someone else, that
        # person must accept it before it's confirmed on their list.
        if assignee_id and assignee_id != request.user.id:
            task.suggested_by = request.user
            task.assignment_status = Task.AssignmentStatus.PENDING
            task.save(update_fields=["suggested_by", "assignment_status"])
        return task
