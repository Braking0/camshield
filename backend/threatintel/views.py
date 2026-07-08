"""Community threat-intelligence endpoints.

  GET  /api/threat/blocklist   verified indicators (any authenticated user)
  POST /api/threat/check       is this number/link on the community blocklist?
  GET  /api/threat/intel       aggregate stats for the dashboard
"""
import re

from django.db.models import Sum
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import BlocklistEntry
from .serializers import BlocklistEntrySerializer

_PHONE = re.compile(r"(?:\+?237)?[\s-]?(6\d{2}[\s-]?\d{2}[\s-]?\d{2}[\s-]?\d{2})")
_DOMAIN = re.compile(r"https?://([^/\s]+)")


def _normalise(value):
    """Turn arbitrary user input into (normalised_value, type)."""
    v = (value or "").strip()
    m = _DOMAIN.search(v)
    if m:
        return m.group(1).lower().replace("www.", ""), "domain"
    if "." in v and "/" not in v and " " not in v:
        return v.lower().replace("www.", ""), "domain"
    m = _PHONE.search(v)
    if m:
        return re.sub(r"[\s-]", "", m.group(1)), "phone"
    digits = re.sub(r"\D", "", v)
    if len(digits) >= 8:
        return digits, "phone"
    return v.lower(), "unknown"


class BlocklistView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = BlocklistEntry.objects.filter(verified=True)
        itype = request.query_params.get("type")
        if itype:
            qs = qs.filter(indicator_type=itype)
        return Response(BlocklistEntrySerializer(qs[:500], many=True).data)


class ThreatCheckView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        value = request.data.get("value")
        if not value:
            return Response({"detail": "value is required"},
                            status=status.HTTP_400_BAD_REQUEST)
        norm, itype = _normalise(value)
        entry = BlocklistEntry.objects.filter(value=norm, verified=True).first()
        if entry:
            return Response({
                "listed": True,
                "value": norm,
                "indicator_type": entry.indicator_type,
                "category": entry.category,
                "report_count": entry.report_count,
                "message": f"Signalé par la communauté ({entry.report_count} fois).",
            })
        return Response({"listed": False, "value": norm, "indicator_type": itype})


class ThreatIntelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = BlocklistEntry.objects.filter(verified=True)
        total = qs.count()
        total_reports = qs.aggregate(n=Sum("report_count"))["n"] or 0
        phones = qs.filter(indicator_type="phone").count()
        domains = qs.filter(indicator_type="domain").count()
        top = BlocklistEntrySerializer(qs[:10], many=True).data
        recent = BlocklistEntrySerializer(
            qs.order_by("-first_seen")[:8], many=True).data
        return Response({
            "total_indicators": total,
            "total_reports": total_reports,
            "phones": phones,
            "domains": domains,
            "top": top,
            "recent": recent,
        })
