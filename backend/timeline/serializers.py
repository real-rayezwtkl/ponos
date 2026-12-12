from rest_framework import serializers

from .models import AvailabilityWindow


class AvailabilityWindowSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvailabilityWindow
        fields = ["id", "weekday", "start_time", "end_time"]
        read_only_fields = ["id"]

    def validate(self, data):
        start = data.get("start_time", getattr(self.instance, "start_time", None))
        end = data.get("end_time", getattr(self.instance, "end_time", None))
        if start and end and start >= end:
            raise serializers.ValidationError("start_time must be before end_time.")
        return data


class SuggestionSerializer(serializers.Serializer):
    task_id = serializers.IntegerField()
    title = serializers.CharField()
    start_time = serializers.DateTimeField()
    end_time = serializers.DateTimeField()


class UnscheduledTaskSerializer(serializers.Serializer):
    task_id = serializers.IntegerField()
    title = serializers.CharField()
    due_date = serializers.DateTimeField(allow_null=True)
