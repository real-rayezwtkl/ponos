from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL


class CalendarEvent(models.Model):
    """
    A calendar entry. If `group` is null, the event belongs to the owner's
    personal ("self") calendar; otherwise it appears in that group's calendar.
    Can optionally link back to a Task so due dates surface automatically.
    """

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="calendar_events")
    group = models.ForeignKey(
        "groups.Group", on_delete=models.CASCADE, null=True, blank=True, related_name="calendar_events"
    )
    linked_task = models.ForeignKey(
        "todos.Task", on_delete=models.CASCADE, null=True, blank=True, related_name="calendar_events"
    )
    start_time = models.DateTimeField()
    end_time = models.DateTimeField(null=True, blank=True)
    all_day = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["start_time"]

    def __str__(self):
        return self.title
