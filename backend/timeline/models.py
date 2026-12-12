from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL


class AvailabilityWindow(models.Model):
    """A recurring weekly block of time the user is generally free to work,
    used by the Timeline planner to suggest when to do pending tasks."""

    class Weekday(models.IntegerChoices):
        MONDAY = 0, "Monday"
        TUESDAY = 1, "Tuesday"
        WEDNESDAY = 2, "Wednesday"
        THURSDAY = 3, "Thursday"
        FRIDAY = 4, "Friday"
        SATURDAY = 5, "Saturday"
        SUNDAY = 6, "Sunday"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="availability_windows")
    weekday = models.IntegerField(choices=Weekday.choices)
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        ordering = ["weekday", "start_time"]

    def __str__(self):
        return f"{self.get_weekday_display()} {self.start_time}-{self.end_time} ({self.user})"
