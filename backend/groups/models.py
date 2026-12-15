from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL


class Group(models.Model):
    """A shared space where members can assign/suggest tasks and post notes."""

    name = models.CharField(max_length=120)
    description = models.CharField(max_length=280, blank=True, default="")
    color = models.CharField(max_length=7, default="#7A66C9")
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="groups_created")
    created_at = models.DateTimeField(auto_now_add=True)

    members = models.ManyToManyField(User, through="Membership", related_name="ponos_groups")

    def __str__(self):
        return self.name


class Membership(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "Owner"
        ADMIN = "admin", "Admin"
        MEMBER = "member", "Member"

    group = models.ForeignKey(Group, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.MEMBER)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("group", "user")

    def __str__(self):
        return f"{self.user} @ {self.group} ({self.role})"


class Note(models.Model):
    """
    A note either shared with a group, or kept privately about a specific
    individual (e.g. "remember Raj prefers async updates"). At least one
    of `group` / `about_user` is expected to be set.
    """

    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notes_written")
    group = models.ForeignKey(
        Group, on_delete=models.CASCADE, related_name="notes", null=True, blank=True
    )
    about_user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="notes_about_me",
        null=True,
        blank=True,
        help_text="Set when this is a personal note about a specific individual.",
    )
    title = models.CharField(max_length=150, blank=True, default="")
    content = models.TextField()
    is_shared = models.BooleanField(
        default=False,
        help_text="If true and a group is set, all group members can read this note.",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title or f"Note by {self.author} ({self.created_at:%Y-%m-%d})"
