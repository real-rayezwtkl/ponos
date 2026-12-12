from rest_framework import permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from calendarapp.models import CalendarEvent

from .models import AvailabilityWindow
from .scheduler import suggest_schedule
from .serializers import AvailabilityWindowSerializer, SuggestionSerializer, UnscheduledTaskSerializer


class AvailabilityWindowViewSet(viewsets.ModelViewSet):
    serializer_class = AvailabilityWindowSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return AvailabilityWindow.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SuggestScheduleView(APIView):
    """
    POST /api/timeline/suggest/            -> preview suggestions only
    POST /api/timeline/suggest/?apply=true -> also creates CalendarEvents for each suggestion
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        suggestions, unscheduled = suggest_schedule(request.user)

        if request.query_params.get("apply") == "true":
            CalendarEvent.objects.bulk_create(
                [
                    CalendarEvent(
                        title=s.task.title,
                        owner=request.user,
                        group=s.task.group,
                        linked_task=s.task,
                        start_time=s.start,
                        end_time=s.end,
                    )
                    for s in suggestions
                ]
            )

        return Response(
            {
                "suggestions": SuggestionSerializer(
                    [{"task_id": s.task.id, "title": s.task.title, "start_time": s.start, "end_time": s.end} for s in suggestions],
                    many=True,
                ).data,
                "unscheduled": UnscheduledTaskSerializer(
                    [{"task_id": t.id, "title": t.title, "due_date": t.due_date} for t in unscheduled],
                    many=True,
                ).data,
                "applied": request.query_params.get("apply") == "true",
            }
        )
