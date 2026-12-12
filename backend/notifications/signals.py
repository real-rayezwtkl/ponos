from django.db.models.signals import post_save
from django.dispatch import receiver

from buddies.models import BuddyRequest
from groups.models import Note
from todos.models import Task

from .models import Notification


@receiver(post_save, sender=Task)
def notify_on_task_assignment(sender, instance, created, update_fields, **kwargs):
    fields = set(update_fields or [])

    if created and instance.assignment_status == Task.AssignmentStatus.PENDING and instance.assignee_id:
        Notification.objects.create(
            user_id=instance.assignee_id,
            verb=Notification.Verb.TASK_ASSIGNED,
            message=f'{instance.owner} assigned you "{instance.title}"',
            related_task=instance,
        )
        return

    if "assignment_status" in fields:
        if instance.assignment_status == Task.AssignmentStatus.ACCEPTED:
            Notification.objects.create(
                user_id=instance.owner_id,
                verb=Notification.Verb.TASK_ACCEPTED,
                message=f'{instance.assignee} accepted "{instance.title}"',
                related_task=instance,
            )
        elif instance.assignment_status == Task.AssignmentStatus.DECLINED:
            Notification.objects.create(
                user_id=instance.owner_id,
                verb=Notification.Verb.TASK_DECLINED,
                message=f'{instance.assignee} declined "{instance.title}"',
                related_task=instance,
            )


@receiver(post_save, sender=BuddyRequest)
def notify_on_buddy_request(sender, instance, created, update_fields, **kwargs):
    fields = set(update_fields or [])

    if created:
        Notification.objects.create(
            user_id=instance.to_user_id,
            verb=Notification.Verb.BUDDY_REQUEST,
            message=f"{instance.from_user} wants to connect as buddies",
            related_buddy_request=instance,
        )
    elif "status" in fields and instance.status == BuddyRequest.Status.ACCEPTED:
        Notification.objects.create(
            user_id=instance.from_user_id,
            verb=Notification.Verb.BUDDY_ACCEPTED,
            message=f"{instance.to_user} accepted your buddy request",
            related_buddy_request=instance,
        )


@receiver(post_save, sender=Note)
def notify_on_shared_note(sender, instance, created, **kwargs):
    if created and instance.is_shared and instance.group_id:
        member_ids = instance.group.memberships.exclude(user_id=instance.author_id).values_list(
            "user_id", flat=True
        )
        Notification.objects.bulk_create(
            [
                Notification(
                    user_id=member_id,
                    verb=Notification.Verb.NOTE_SHARED,
                    message=f"{instance.author} shared a note in {instance.group.name}",
                    related_group=instance.group,
                )
                for member_id in member_ids
            ]
        )
