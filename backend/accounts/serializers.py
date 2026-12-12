import re

from rest_framework import serializers

from .models import User

HEX_COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "avatar_url",
            "theme_mode",
            "accent_color",
        ]
        read_only_fields = ["id", "email", "username"]

    def validate_accent_color(self, value):
        if not HEX_COLOR_RE.match(value):
            raise serializers.ValidationError(
                "accent_color must be a 6-digit hex code, e.g. #B08D3E"
            )
        return value
