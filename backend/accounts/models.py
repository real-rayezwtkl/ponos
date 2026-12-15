from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """
    Custom user model. Extends Django's built-in user so we can attach
    Ponos-specific preferences (theme) directly to the account and have
    them sync across devices via the API, rather than living only in
    browser localStorage.
    """

    class ThemeMode(models.TextChoices):
        LIGHT = "light", "Light"
        DARK = "dark", "Dark"
        SYSTEM = "system", "Match system"

    theme_mode = models.CharField(
        max_length=10, choices=ThemeMode.choices, default=ThemeMode.SYSTEM
    )
    # Hex color, e.g. "#B08D3E". Validated in the serializer.
    accent_color = models.CharField(max_length=7, default="#7A66C9")
    avatar_url = models.URLField(blank=True, default="")

    def __str__(self):
        return self.username or self.email
