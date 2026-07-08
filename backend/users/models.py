"""Custom user model with role-based access control for CamShield."""

from django.contrib.auth.models import AbstractUser
from django.db import models


class Role(models.TextChoices):
    USER        = "user", "User"               # ordinary citizen
    ANALYST     = "analyst", "Analyst"          # reviews community reports
    INSTITUTION = "institution", "Institution"  # bank / telecom dashboard
    ADMIN       = "admin", "Admin"              # full access


class User(AbstractUser):
    """Extends Django's user with a role and an optional phone number."""
    role = models.CharField(
        max_length=20, choices=Role.choices, default=Role.USER)
    phone = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.username} ({self.role})"

    @property
    def is_analyst(self):
        return self.role in (Role.ANALYST, Role.ADMIN)

    @property
    def is_institution(self):
        return self.role in (Role.INSTITUTION, Role.ADMIN)
