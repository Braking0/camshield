"""Scan endpoints — call the ML service, persist the result, return it."""

from rest_framework import status, generics, permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from . import ml_client
from .models import ScanResult, ScanType
from .serializers import (SMSScanRequest, URLScanRequest,
                          ScanResultSerializer)


class SMSScanView(APIView):
    """POST /api/scan/sms — analyse an SMS message."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        req = SMSScanRequest(data=request.data)
        req.is_valid(raise_exception=True)
        try:
            r = ml_client.predict_sms(req.validated_data["text"],
                                      req.validated_data["threshold"])
        except ml_client.MLServiceError as e:
            return Response({"detail": str(e)},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)

        scan = ScanResult.objects.create(
            user=request.user, scan_type=ScanType.SMS,
            payload=req.validated_data["text"],
            is_threat=r["is_fraud"], label=r["label"],
            probability=r["probability"],
            category=r.get("fraud_category") or "",
            explanation=r["explanation"],
        )
        return Response(ScanResultSerializer(scan).data,
                        status=status.HTTP_201_CREATED)


class URLScanView(APIView):
    """POST /api/scan/url — analyse a URL."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        req = URLScanRequest(data=request.data)
        req.is_valid(raise_exception=True)
        try:
            r = ml_client.predict_url(req.validated_data["url"],
                                      req.validated_data["threshold"])
        except ml_client.MLServiceError as e:
            return Response({"detail": str(e)},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)

        scan = ScanResult.objects.create(
            user=request.user, scan_type=ScanType.URL,
            payload=req.validated_data["url"],
            is_threat=r["is_phishing"], label=r["label"],
            probability=r["probability"],
            risk_level=r.get("risk_level", ""),
            explanation=r["explanation"],
        )
        return Response(ScanResultSerializer(scan).data,
                        status=status.HTTP_201_CREATED)


class ScanHistoryView(generics.ListAPIView):
    """GET /api/scan/history — the current user's past scans."""
    serializer_class = ScanResultSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ScanResult.objects.filter(user=self.request.user)


from celery.result import AsyncResult          # noqa: E402
from .serializers import BatchScanRequest       # noqa: E402
from .tasks import batch_scan                    # noqa: E402


class BatchScanView(APIView):
    """POST /api/scan/batch — queue a bulk scan, returns a task id."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        req = BatchScanRequest(data=request.data)
        req.is_valid(raise_exception=True)
        task = batch_scan.delay(request.user.id,
                                req.validated_data["scan_type"],
                                req.validated_data["items"])
        return Response({"task_id": task.id, "status": "queued"},
                        status=status.HTTP_202_ACCEPTED)


class TaskStatusView(APIView):
    """GET /api/scan/task/<id> — poll a queued task's state/result."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, task_id):
        res = AsyncResult(task_id)
        data = {"task_id": task_id, "state": res.state}
        if res.ready():
            data["result"] = res.result if res.successful() else str(res.result)
        return Response(data)


class ExplainSMSView(APIView):
    """POST /api/scan/explain — per-token contributions for an SMS verdict."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        text = (request.data.get("text") or "").strip()
        if not text:
            return Response({"detail": "text is required"},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            data = ml_client.explain_sms(text)
        except ml_client.MLServiceError as e:
            return Response({"detail": str(e)},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response(data)
