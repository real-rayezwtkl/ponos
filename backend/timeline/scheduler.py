"""
A deliberately simple greedy scheduler for the Timeline planner.

Given a user's weekly availability windows and their existing calendar
commitments, it walks day-by-day from today and drops each pending task
into the earliest free slot that's long enough — respecting due dates
where set. This is not meant to be optimal, just a reasonable first pass
the user can review and adjust.
"""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta

from django.db.models import Q
from django.utils import timezone

from calendarapp.models import CalendarEvent
from todos.models import Task

from .models import AvailabilityWindow

DEFAULT_HORIZON_DAYS = 14


@dataclass
class Suggestion:
    task: Task
    start: datetime
    end: datetime


def _free_intervals_for_day(day: date, windows_by_weekday, busy_events):
    """Return a list of [start, end) datetime intervals still free on `day`."""
    intervals = []
    for w in windows_by_weekday.get(day.weekday(), []):
        start = datetime.combine(day, w.start_time, tzinfo=timezone.get_current_timezone())
        end = datetime.combine(day, w.end_time, tzinfo=timezone.get_current_timezone())
        if end > start:
            intervals.append([start, end])

    # Subtract any calendar events that overlap each window.
    for event in busy_events:
        if event.start_time.date() != day:
            continue
        event_end = event.end_time or (event.start_time + timedelta(minutes=30))
        new_intervals = []
        for start, end in intervals:
            if event_end <= start or event.start_time >= end:
                new_intervals.append([start, end])
                continue
            if event.start_time > start:
                new_intervals.append([start, event.start_time])
            if event_end < end:
                new_intervals.append([event_end, end])
        intervals = new_intervals

    return intervals


def suggest_schedule(user, horizon_days: int = DEFAULT_HORIZON_DAYS) -> tuple[list[Suggestion], list[Task]]:
    today = timezone.localdate()
    horizon_end = today + timedelta(days=horizon_days)

    windows = AvailabilityWindow.objects.filter(user=user)
    windows_by_weekday: dict[int, list[AvailabilityWindow]] = {}
    for w in windows:
        windows_by_weekday.setdefault(w.weekday, []).append(w)

    busy_events = list(
        CalendarEvent.objects.filter(Q(owner=user) | Q(group__members=user)).filter(
            start_time__date__gte=today, start_time__date__lte=horizon_end
        )
    )

    pending_tasks = list(
        Task.objects.filter(Q(owner=user) | Q(assignee=user))
        .exclude(status=Task.Status.DONE)
        .exclude(assignment_status=Task.AssignmentStatus.DECLINED)
        .exclude(assignment_status=Task.AssignmentStatus.PENDING)
    )
    # Tasks with a due date go first (soonest due first); undated tasks after,
    # by priority.
    priority_rank = {"high": 0, "medium": 1, "low": 2}
    pending_tasks.sort(
        key=lambda t: (
            0 if t.due_date else 1,
            t.due_date or timezone.now() + timedelta(days=horizon_days),
            priority_rank.get(t.priority, 1),
        )
    )

    suggestions: list[Suggestion] = []
    unscheduled: list[Task] = []

    day_cursor = today
    day_free_cache: dict[date, list] = {}

    for task in pending_tasks:
        duration = timedelta(minutes=task.estimated_minutes or 30)
        deadline = task.due_date.date() if task.due_date else horizon_end
        placed = False

        d = day_cursor
        while d <= min(deadline, horizon_end):
            if d not in day_free_cache:
                day_free_cache[d] = _free_intervals_for_day(d, windows_by_weekday, busy_events)

            for interval in day_free_cache[d]:
                start, end = interval
                if end - start >= duration:
                    slot_start = start
                    slot_end = start + duration
                    suggestions.append(Suggestion(task=task, start=slot_start, end=slot_end))
                    interval[0] = slot_end  # shrink the interval for subsequent tasks
                    placed = True
                    break
            if placed:
                break
            d += timedelta(days=1)

        if not placed:
            unscheduled.append(task)

    return suggestions, unscheduled
