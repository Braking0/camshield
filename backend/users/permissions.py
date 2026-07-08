"""Role-based permission classes."""

from rest_framework.permissions import BasePermission
from .models import Role


class IsAnalyst(BasePermission):
    """Analysts and admins — moderate community reports."""
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_analyst)


class IsAnalystOrInstitution(BasePermission):
    """Analysts, institutions, and admins — view dashboard analytics."""
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and
                    u.role in (Role.ANALYST, Role.INSTITUTION, Role.ADMIN))
