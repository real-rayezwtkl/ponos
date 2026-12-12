from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL

MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


def attachment_upload_path(instance, filename):
    return f"attachments/{instance.task.id}/{filename}"


class TaskAttachment(models.Model):
    """A file attached to a task, capped at 5 MB (enforced in the serializer)."""

    task = models.ForeignKey("todos.Task", on_delete=models.CASCADE, related_name="attachments")
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="uploaded_attachments")
    file = models.FileField(upload_to=attachment_upload_path)
    original_name = models.CharField(max_length=255)
    size_bytes = models.PositiveIntegerField()
    content_type = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.original_name
