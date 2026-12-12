from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL


class PomodoroSession(models.Model):
    class SessionType(models.TextChoices):
        FOCUS = "focus", "Focus"
        SHORT_BREAK = "short_break", "Short break"
        LONG_BREAK = "long_break", "Long break"

    class Status(models.TextChoices):
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="pomodoro_sessions")
    task = models.ForeignKey(
        "todos.Task", on_delete=models.SET_NULL, null=True, blank=True, related_name="pomodoro_sessions"
    )
    session_type = models.CharField(
        max_length=15, choices=SessionType.choices, default=SessionType.FOCUS
    )
    duration_minutes = models.PositiveSmallIntegerField(default=25)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.RUNNING)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self):
        return f"{self.get_session_type_display()} ({self.duration_minutes}m) - {self.user}"
