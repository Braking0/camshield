from django.urls import path
from .views import ReportListCreateView, ReportDetailView, ReportReviewView

urlpatterns = [
    path("reports", ReportListCreateView.as_view(), name="report_list_create"),
    path("reports/<int:pk>", ReportDetailView.as_view(), name="report_detail"),
    path("reports/<int:pk>/review", ReportReviewView.as_view(), name="report_review"),
]
