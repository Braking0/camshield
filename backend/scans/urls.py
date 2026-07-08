from django.urls import path
from .views import (SMSScanView, URLScanView, ScanHistoryView,
                    BatchScanView, TaskStatusView, ExplainSMSView)

urlpatterns = [
    path("sms", SMSScanView.as_view(), name="scan_sms"),
    path("url", URLScanView.as_view(), name="scan_url"),
    path("explain", ExplainSMSView.as_view(), name="scan_explain"),
    path("history", ScanHistoryView.as_view(), name="scan_history"),
    path("batch", BatchScanView.as_view(), name="scan_batch"),
    path("task/<str:task_id>", TaskStatusView.as_view(), name="scan_task"),
]
