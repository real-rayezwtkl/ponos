from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    fieldsets = BaseUserAdmin.fieldsets + (
        ("Ponos preferences", {"fields": ("theme_mode", "accent_color", "avatar_url")}),
    )
    list_display = ("username", "email", "theme_mode", "accent_color", "is_staff")
