from rest_framework import serializers

from accounts.serializers import UserSerializer

from .models import Group, Membership, Note


class MembershipSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    username = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = Membership
        fields = ["id", "group", "user", "username", "role", "joined_at"]
        read_only_fields = ["id", "joined_at", "user"]
        extra_kwargs = {"role": {"required": False}}

    def validate(self, data):
        if self.instance is None:
            username = data.get("username")
            if not username:
                raise serializers.ValidationError({"username": "This field is required."})
            from django.contrib.auth import get_user_model

            try:
                data["target_user"] = get_user_model().objects.get(username=username)
            except get_user_model().DoesNotExist:
                raise serializers.ValidationError({"username": "No user found with that username."})
            if Membership.objects.filter(group=data["group"], user=data["target_user"]).exists():
                raise serializers.ValidationError({"username": "Already a member of this group."})
        return data

    def create(self, validated_data):
        validated_data.pop("username", None)
        user = validated_data.pop("target_user")
        return Membership.objects.create(user=user, **validated_data)


class GroupSerializer(serializers.ModelSerializer):
    members = MembershipSerializer(source="memberships", many=True, read_only=True)
    member_count = serializers.SerializerMethodField()
    task_count = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = [
            "id",
            "name",
            "description",
            "color",
            "created_by",
            "created_at",
            "members",
            "member_count",
            "task_count",
        ]
        read_only_fields = ["id", "created_by", "created_at", "members", "member_count", "task_count"]

    def get_member_count(self, obj):
        return obj.memberships.count()

    def get_task_count(self, obj):
        return obj.tasks.count()


class NoteSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)

    class Meta:
        model = Note
        fields = [
            "id",
            "author",
            "group",
            "about_user",
            "title",
            "content",
            "is_shared",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "author", "created_at", "updated_at"]

    def validate(self, data):
        request = self.context["request"]
        if data.get("group") and not Membership.objects.filter(group=data["group"], user=request.user).exists():
            raise serializers.ValidationError("You're not a member of that group.")
        group = data.get("group") or getattr(self.instance, "group", None)
        about_user = data.get("about_user") or getattr(self.instance, "about_user", None)
        if not group and not about_user:
            raise serializers.ValidationError(
                "A note needs a group, an individual (about_user), or both."
            )
        return data
