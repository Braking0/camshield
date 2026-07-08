from rest_framework import serializers
from .models import FraudReport


class FraudReportSerializer(serializers.ModelSerializer):
    reporter_username = serializers.CharField(
        source="reporter.username", read_only=True, default=None)

    class Meta:
        model = FraudReport
        fields = ["id", "report_type", "content", "category", "region",
                  "status", "analyst_notes", "reporter_username",
                  "reviewed_at", "created_at"]
        read_only_fields = ["id", "status", "analyst_notes",
                            "reporter_username", "reviewed_at", "created_at"]


class ReportReviewSerializer(serializers.ModelSerializer):
    """Used by analysts to moderate a report."""
    class Meta:
        model = FraudReport
        fields = ["status", "analyst_notes"]
