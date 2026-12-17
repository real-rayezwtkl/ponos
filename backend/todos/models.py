from django.conf import settings
from django.db import models
from django.db.models.functions import Lower

User = settings.AUTH_USER_MODEL


TAG_PALETTE = ["#7A66C9", "#5B6CE0", "#A25BC4", "#3E8E94", "#C46A3E", "#8A8FA3", "#4C9A6A", "#C2557A"]


class Tag(models.Model):
    """A personal label/category. Tags belong to one user; each user categorises tasks their own way."""

    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="tags")
    name = models.CharField(max_length=30)
    color = models.CharField(max_length=7, default="#7A66C9")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(Lower("name"), "owner", name="unique_tag_name_per_owner"),
        ]

    def __str__(self):
        return self.name


class Task(models.Model):
    class Status(models.TextChoices):
        TODO = "todo", "To do"
        IN_PROGRESS = "in_progress", "In progress"
        DONE = "done", "Done"

    class Priority(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"

    class AssignmentStatus(models.TextChoices):
        NONE = "none", "Not assigned to someone else"
        PENDING = "pending", "Awaiting response"
        ACCEPTED = "accepted", "Accepted"
        DECLINED = "declined", "Declined"

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")

    # The person the task is "for" — whose list it lives on.
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="tasks_owned")

    # Optional: someone the owner is delegating the task to (still visible on owner's list).
    assignee = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="tasks_assigned_to_me"
    )

    # Optional: another person who suggested/assigned this task to the owner.
    suggested_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="tasks_suggested"
    )

    # If set, this task lives in a group context; otherwise it's a personal/self task.
    group = models.ForeignKey(
        "groups.Group", on_delete=models.CASCADE, null=True, blank=True, related_name="tasks"
    )

    status = models.CharField(max_length=15, choices=Status.choices, default=Status.TODO)
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.MEDIUM)
    assignment_status = models.CharField(
        max_length=10, choices=AssignmentStatus.choices, default=AssignmentStatus.NONE
    )
    due_date = models.DateTimeField(null=True, blank=True)
    estimated_minutes = models.PositiveSmallIntegerField(
        default=30, help_text="Rough time estimate, used by the Timeline planner to find a slot."
    )
    tags = models.ManyToManyField(Tag, blank=True, related_name="tasks")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class TaskHide(models.Model):
    """
    Lets a user hide a task that was assigned/suggested to them by someone
    else, without deleting it for the group or the person who suggested it.
    """

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="hidden_tasks")
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name="hidden_by")
    hidden_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "task")
