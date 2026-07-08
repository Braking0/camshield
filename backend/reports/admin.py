from django.contrib import admin
from .models import FraudReport


@admin.register(FraudReport)
class FraudReportAdmin(admin.ModelAdmin):
    list_display = ("id", "report_type", "status", "region", "created_at")
    list_filter = ("status", "report_type", "region")
    search_fields = ("content", "category")
