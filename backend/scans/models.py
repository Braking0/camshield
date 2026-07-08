"""Persisted record of every scan, for history and analytics."""

from django.conf import settings
from django.db import models


class ScanType(models.TextChoices):
    SMS = "sms", "SMS"
    URL = "url", "URL"


class ScanResult(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name="scans", null=True, blank=True)
    scan_type   = models.CharField(max_length=10, choices=ScanType.choices)
    payload     = models.TextField()                 # the SMS text or the URL
    is_threat   = models.BooleanField()
    label       = models.CharField(max_length=20)
    probability = models.FloatField()
    risk_level  = models.CharField(max_length=10, blank=True)   # url only
    category    = models.CharField(max_length=40, blank=True)   # sms only
    explanation = models.TextField(blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["scan_type", "is_threat"]),
            models.Index(fields=["created_at"]),
        ]

    def __str__(self):
        return f"{self.scan_type}:{self.label}:{self.probability:.2f}"
