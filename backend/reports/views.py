"""Community fraud reporting + analyst moderation queue."""

from django.utils import timezone
from rest_framework import generics, permissions

from users.permissions import IsAnalyst
from .models import FraudReport, ReportStatus
from threatintel.services import add_from_report
from .serializers import FraudReportSerializer, ReportReviewSerializer


class ReportListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/reports  — list reports (own reports; analysts see all)
    POST /api/reports  — submit a new fraud report
    """
    serializer_class = FraudReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = FraudReport.objects.all()
        if not user.is_analyst:
            qs = qs.filter(reporter=user)
        # optional filters for the moderation queue
        status = self.request.query_params.get("status")
        if status:
            qs = qs.filter(status=status)
        return qs

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)


class ReportDetailView(generics.RetrieveAPIView):
    """GET /api/reports/<id> — a single report."""
    serializer_class = FraudReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_analyst:
            return FraudReport.objects.all()
        return FraudReport.objects.filter(reporter=user)


class ReportReviewView(generics.UpdateAPIView):
    """PATCH /api/reports/<id>/review — analyst sets status + notes."""
    serializer_class = ReportReviewSerializer
    permission_classes = [IsAnalyst]
    queryset = FraudReport.objects.all()
    http_method_names = ["patch"]

    def perform_update(self, serializer):
        report = serializer.save(reviewed_by=self.request.user,
                                 reviewed_at=timezone.now())
        # Crowd-sourced intel: a verified report feeds the community blocklist.
        if report.status == ReportStatus.VERIFIED:
            try:
                add_from_report(report)
            except Exception:
                pass
