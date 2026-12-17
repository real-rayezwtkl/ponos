import re

from rest_framework import serializers

from accounts.serializers import UserSerializer
from buddies.models import BuddyRequest
from groups.models import Membership

from .models import TAG_PALETTE, Tag, Task, TaskHide

HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
MAX_TAGS_PER_TASK = 10


def pick_color(name: str) -> str:
    """Deterministic palette colour so the same tag name always looks the same."""
    return TAG_PALETTE[sum(ord(c) for c in name.lower()) % len(TAG_PALETTE)]


def normalise_tag_names(names) -> list[str]:
    seen, out = set(), []
    for raw in names:
        name = " ".join(str(raw).split())[:30]
        if name and name.lower() not in seen:
            seen.add(name.lower())
            out.append(name)
    return out


class TagMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "color"]


class TagSerializer(serializers.ModelSerializer):
    task_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Tag
        fields = ["id", "name", "color", "task_count"]
        read_only_fields = ["id"]
        extra_kwargs = {"color": {"required": False}}

    def validate_name(self, value):
        value = " ".join(value.split())
        if not value:
            raise serializers.ValidationError("Tag name can't be empty.")
        qs = Tag.objects.filter(owner=self.context["request"].user, name__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("You already have a tag with that name.")
        return value

    def validate_color(self, value):
        if not HEX_RE.match(value):
            raise serializers.ValidationError("Color must be a 6-digit hex code, e.g. #7A66C9.")
        return value

    def create(self, validated_data):
        validated_data.setdefault("color", pick_color(validated_data["name"]))
        return super().create(validated_data)


class TaskSerializer(serializers.ModelSerializer):
    owner = UserSerializer(read_only=True)
    assignee = UserSerializer(read_only=True)
    suggested_by = UserSerializer(read_only=True)
    assignee_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    is_hidden = serializers.SerializerMethodField()
    # Tags are personal: you only ever see (and edit) your own tags on a task.
    tags = serializers.SerializerMethodField()
    tag_names = serializers.ListField(
        child=serializers.CharField(max_length=30),
        write_only=True,
        required=False,
        max_length=MAX_TAGS_PER_TASK,
    )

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
            "tags",
            "tag_names",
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
        hidden_ids = self.context.get("hidden_task_ids")
        if hidden_ids is not None:
            return obj.id in hidden_ids
        return TaskHide.objects.filter(user=user, task=obj).exists()

    def get_tags(self, obj):
        user_id = self.context["request"].user.id
        return TagMiniSerializer([t for t in obj.tags.all() if t.owner_id == user_id], many=True).data

    def validate(self, data):
        user = self.context["request"].user
        group = data.get("group") if "group" in data else getattr(self.instance, "group", None)

        # You can only put a task in a group you belong to...
        if data.get("group") is not None and not Membership.objects.filter(group=data["group"], user=user).exists():
            raise serializers.ValidationError("You're not a member of that group.")

        assignee_id = data.get("assignee_id")
        if assignee_id and assignee_id != user.id:
            if group is not None:
                # ...and only assign to people who are in it.
                if not Membership.objects.filter(group=group, user_id=assignee_id).exists():
                    raise serializers.ValidationError("That person isn't in this group.")
            elif not BuddyRequest.are_buddies(user, assignee_id):
                raise serializers.ValidationError("You can only assign tasks directly to an accepted buddy.")
        return data

    def _set_tags(self, task, user, names):
        names = normalise_tag_names(names)
        existing = {t.name.lower(): t for t in Tag.objects.filter(owner=user)}
        tags = [
            existing.get(n.lower()) or Tag.objects.create(owner=user, name=n, color=pick_color(n)) for n in names
        ]
        task.tags.remove(*task.tags.filter(owner=user))
        task.tags.add(*tags)

    def create(self, validated_data):
        assignee_id = validated_data.pop("assignee_id", None)
        tag_names = validated_data.pop("tag_names", None)
        request = self.context["request"]
        task = Task.objects.create(owner=request.user, assignee_id=assignee_id, **validated_data)
        # Assigning to someone else: they must accept before it's confirmed on their list.
        if assignee_id and assignee_id != request.user.id:
            task.suggested_by = request.user
            task.assignment_status = Task.AssignmentStatus.PENDING
            task.save(update_fields=["suggested_by", "assignment_status"])
        if tag_names is not None:
            self._set_tags(task, request.user, tag_names)
        return task

    def update(self, instance, validated_data):
        tag_names = validated_data.pop("tag_names", None)
        task = super().update(instance, validated_data)
        if tag_names is not None:
            self._set_tags(task, self.context["request"].user, tag_names)
        return task
