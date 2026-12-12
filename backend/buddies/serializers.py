from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework import serializers

from accounts.serializers import UserSerializer

from .models import BuddyRequest

User = get_user_model()


class BuddyRequestSerializer(serializers.ModelSerializer):
    from_user = UserSerializer(read_only=True)
    to_user = UserSerializer(read_only=True)
    to_username = serializers.CharField(write_only=True)

    class Meta:
        model = BuddyRequest
        fields = ["id", "from_user", "to_user", "to_username", "status", "created_at", "responded_at"]
        read_only_fields = ["id", "status", "created_at", "responded_at"]

    def validate_to_username(self, value):
        request = self.context["request"]
        try:
            target = User.objects.get(username=value)
        except User.DoesNotExist:
            raise serializers.ValidationError("No user found with that username.")
        if target.id == request.user.id:
            raise serializers.ValidationError("You can't send a buddy request to yourself.")
        existing = BuddyRequest.objects.filter(
            from_user__in=[request.user, target], to_user__in=[request.user, target]
        ).exclude(status=BuddyRequest.Status.DECLINED)
        if existing.exists():
            raise serializers.ValidationError("A request or connection with this user already exists.")
        return value

    def create(self, validated_data):
        username = validated_data.pop("to_username")
        target = User.objects.get(username=username)
        return BuddyRequest.objects.create(
            from_user=self.context["request"].user, to_user=target
        )
