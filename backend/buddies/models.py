from django.conf import settings
from django.db import models
from django.db.models import Q

User = settings.AUTH_USER_MODEL


class BuddyRequest(models.Model):
    """
    A connection between two individual users, used for 1:1 accountability
    (as opposed to Groups, which are many-member spaces). Once accepted,
    either user can assign tasks to the other — which the recipient must
    accept or decline before it lands on their to-do list.
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ACCEPTED = "accepted", "Accepted"
        DECLINED = "declined", "Declined"

    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="buddy_requests_sent")
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="buddy_requests_received")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["from_user", "to_user"], name="unique_buddy_request_pair"),
        ]

    def __str__(self):
        return f"{self.from_user} -> {self.to_user} ({self.status})"

    @staticmethod
    def are_buddies(user_a, user_b) -> bool:
        return BuddyRequest.objects.filter(
            (Q(from_user=user_a, to_user=user_b) | Q(from_user=user_b, to_user=user_a)),
            status=BuddyRequest.Status.ACCEPTED,
        ).exists()

    @staticmethod
    def buddy_ids_for(user) -> list[int]:
        """IDs of everyone `user` has an accepted buddy connection with."""
        sent = BuddyRequest.objects.filter(
            from_user=user, status=BuddyRequest.Status.ACCEPTED
        ).values_list("to_user_id", flat=True)
        received = BuddyRequest.objects.filter(
            to_user=user, status=BuddyRequest.Status.ACCEPTED
        ).values_list("from_user_id", flat=True)
        return list(sent) + list(received)
