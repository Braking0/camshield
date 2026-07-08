"""Community-submitted fraud reports and their moderation state."""

from django.conf import settings
from django.db import models


class ReportType(models.TextChoices):
    SMS   = "sms", "SMS"
    URL   = "url", "URL"
    PHONE = "phone", "Phone number"
    OTHER = "other", "Other"


class ReportStatus(models.TextChoices):
    PENDING  = "pending", "Pending review"
    VERIFIED = "verified", "Verified fraud"
    REJECTED = "rejected", "Rejected"


class Region(models.TextChoices):
    ADAMAWA   = "adamawa", "Adamawa"
    CENTRE    = "centre", "Centre"
    EAST      = "east", "East"
    FAR_NORTH = "far_north", "Far North"
    LITTORAL  = "littoral", "Littoral"
    NORTH     = "north", "North"
    NORTHWEST = "northwest", "Northwest"
    SOUTH     = "south", "South"
    SOUTHWEST = "southwest", "Southwest"
    WEST      = "west", "West"


class FraudReport(models.Model):
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name="reports_submitted")
    report_type = models.CharField(max_length=10, choices=ReportType.choices)
    content     = models.TextField()                 # the SMS / URL / number / note
    category    = models.CharField(max_length=40, blank=True)
    region      = models.CharField(max_length=20, choices=Region.choices, blank=True)

    status = models.CharField(max_length=10, choices=ReportStatus.choices,
                              default=ReportStatus.PENDING)
    analyst_notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name="reports_reviewed")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["region"]),
            models.Index(fields=["report_type"]),
        ]

    def __str__(self):
        return f"{self.report_type} report #{self.pk} ({self.status})"
