"""Community threat intelligence — a crowd-sourced, analyst-verified blocklist.

Every verified fraud report contributes its 'indicator' (a phone number or a
domain) to this shared list. Clients query it so that one person's report
protects everyone: when a number or link that the community has flagged shows
up again, it can be blocked instantly.
"""
from django.db import models


class IndicatorType(models.TextChoices):
    PHONE = "phone", "Phone number"
    DOMAIN = "domain", "Domain"


class BlocklistEntry(models.Model):
    value = models.CharField(max_length=255, unique=True)
    indicator_type = models.CharField(max_length=10, choices=IndicatorType.choices)
    category = models.CharField(max_length=40, blank=True)
    region = models.CharField(max_length=20, blank=True)
    report_count = models.PositiveIntegerField(default=1)
    verified = models.BooleanField(default=True)
    first_seen = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-report_count", "-last_seen"]
        indexes = [
            models.Index(fields=["value"]),
            models.Index(fields=["indicator_type"]),
        ]

    def __str__(self):
        return f"{self.indicator_type}:{self.value} (x{self.report_count})"
