from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL


class Notification(models.Model):
    class Verb(models.TextChoices):
        TASK_ASSIGNED = "task_assigned", "Task assigned to you"
        TASK_ACCEPTED = "task_accepted", "Task accepted"
        TASK_DECLINED = "task_declined", "Task declined"
        TASK_DUE_SOON = "task_due_soon", "Task due soon"
        BUDDY_REQUEST = "buddy_request", "New buddy request"
        BUDDY_ACCEPTED = "buddy_accepted", "Buddy request accepted"
        NOTE_SHARED = "note_shared", "Note shared with your group"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    verb = models.CharField(max_length=20, choices=Verb.choices)
    message = models.CharField(max_length=255)

    related_task = models.ForeignKey(
        "todos.Task", on_delete=models.CASCADE, null=True, blank=True, related_name="notifications"
    )
    related_buddy_request = models.ForeignKey(
        "buddies.BuddyRequest", on_delete=models.CASCADE, null=True, blank=True, related_name="notifications"
    )
    related_group = models.ForeignKey(
        "groups.Group", on_delete=models.CASCADE, null=True, blank=True, related_name="notifications"
    )

    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.verb} -> {self.user}"
