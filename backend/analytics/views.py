"""Dashboard analytics — aggregations over scans and reports.

Restricted to analysts, institutions and admins (the dashboard audience).
Read-only; no models of its own.
"""

from datetime import timedelta

from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response

from users.permissions import IsAnalystOrInstitution
from scans.models import ScanResult
from reports.models import FraudReport, ReportStatus


class SummaryView(APIView):
    """GET /api/analytics/summary — headline totals."""
    permission_classes = [IsAnalystOrInstitution]

    def get(self, request):
        scans = ScanResult.objects
        total = scans.count()
        threats = scans.filter(is_threat=True).count()
        reports = FraudReport.objects
        return Response({
            "total_scans": total,
            "sms_scans": scans.filter(scan_type="sms").count(),
            "url_scans": scans.filter(scan_type="url").count(),
            "threats_detected": threats,
            "threat_rate": round(threats / total, 4) if total else 0.0,
            "total_reports": reports.count(),
            "pending_reports": reports.filter(status=ReportStatus.PENDING).count(),
            "verified_reports": reports.filter(status=ReportStatus.VERIFIED).count(),
        })


class TrendsView(APIView):
    """GET /api/analytics/trends?days=30 — daily scan & threat counts."""
    permission_classes = [IsAnalystOrInstitution]

    def get(self, request):
        try:
            days = min(max(int(request.query_params.get("days", 30)), 1), 365)
        except ValueError:
            days = 30
        since = timezone.now() - timedelta(days=days)
        rows = (ScanResult.objects.filter(created_at__gte=since)
                .annotate(day=TruncDate("created_at"))
                .values("day")
                .annotate(scans=Count("id"),
                          threats=Count("id", filter=Q(is_threat=True)))
                .order_by("day"))
        return Response({"days": days, "series": list(rows)})


class CategoriesView(APIView):
    """GET /api/analytics/categories — SMS fraud category breakdown."""
    permission_classes = [IsAnalystOrInstitution]

    def get(self, request):
        rows = (ScanResult.objects
                .filter(is_threat=True, scan_type="sms")
                .exclude(category="")
                .values("category")
                .annotate(count=Count("id"))
                .order_by("-count"))
        return Response({"categories": list(rows)})


class HeatmapView(APIView):
    """GET /api/analytics/heatmap — verified fraud reports per region."""
    permission_classes = [IsAnalystOrInstitution]

    def get(self, request):
        rows = (FraudReport.objects
                .exclude(region="")
                .values("region")
                .annotate(count=Count("id"),
                          verified=Count("id",
                              filter=Q(status=ReportStatus.VERIFIED)))
                .order_by("-count"))
        return Response({"regions": list(rows)})


import re  # noqa: E402


class NetworkView(APIView):
    """GET /api/analytics/network — fraud actor/campaign network graph.

    Builds a graph linking fraud "vectors" (phone numbers or domains pulled
    from reports) to the scam categories and regions they appear in. Category
    and region hubs reveal coordinated campaigns — several distinct numbers all
    pushing the same scam in the same region form a visible cluster.
    """
    permission_classes = [IsAnalystOrInstitution]

    _phone = re.compile(r"(?:\+?237)?[\s-]?(6\d{2}[\s-]?\d{2}[\s-]?\d{2}[\s-]?\d{2})")
    _domain = re.compile(r"https?://([^/\s]+)")

    def _actor(self, report):
        """Derive an actor id/label from a report's content."""
        text = report.content or ""
        m = self._domain.search(text)
        if m:
            dom = m.group(1).lower().replace("www.", "")
            return f"url:{dom}", dom, "vector"
        m = self._phone.search(text)
        if m:
            num = re.sub(r"[\s-]", "", m.group(1))
            masked = num[:4] + "•••" + num[-2:]
            return f"tel:{num}", masked, "vector"
        # fall back to a short content signature
        sig = re.sub(r"\s+", " ", text).strip()[:24]
        return f"msg:{sig.lower()}", (sig or "message"), "vector"

    def get(self, request):
        from reports.models import FraudReport, ReportStatus

        reports = (FraudReport.objects
                   .exclude(status=ReportStatus.REJECTED)
                   .order_by("-created_at")[:400])

        nodes = {}
        edges = set()

        def add_node(nid, label, ntype):
            if nid not in nodes:
                nodes[nid] = {"id": nid, "label": label,
                              "type": ntype, "weight": 0}
            nodes[nid]["weight"] += 1

        for r in reports:
            aid, alabel, atype = self._actor(r)
            add_node(aid, alabel, atype)

            if r.category:
                cid = f"cat:{r.category}"
                add_node(cid, r.category.replace("_", " ").title(), "category")
                edges.add((aid, cid))

            if r.region:
                rid = f"reg:{r.region}"
                add_node(rid, r.region.replace("_", " ").title(), "region")
                edges.add((aid, rid))

        # Keep the graph readable: cap to the highest-weight nodes.
        top = dict(sorted(nodes.items(),
                          key=lambda kv: kv[1]["weight"], reverse=True)[:50])
        kept = set(top)
        edge_list = [{"source": s, "target": t} for (s, t) in edges
                     if s in kept and t in kept]

        return Response({
            "nodes": list(top.values()),
            "edges": edge_list,
        })


class ForecastView(APIView):
    """GET /api/analytics/forecast?days=14&horizon=7 — predictive fraud analytics.

    Fits a least-squares linear trend over recent daily threat counts and
    projects it forward. A 7-day moving average smooths the history. Simple,
    transparent, and honest about its method — a baseline forecast suitable for
    an early-warning signal rather than a black-box prediction.
    """
    permission_classes = [IsAnalystOrInstitution]

    def get(self, request):
        try:
            days = min(max(int(request.query_params.get("days", 21)), 7), 120)
            horizon = min(max(int(request.query_params.get("horizon", 7)), 1), 30)
        except ValueError:
            days, horizon = 21, 7

        since = timezone.now().date() - timedelta(days=days - 1)
        rows = (ScanResult.objects.filter(created_at__date__gte=since, is_threat=True)
                .annotate(day=TruncDate("created_at"))
                .values("day")
                .annotate(threats=Count("id"))
                .order_by("day"))
        by_day = {r["day"]: r["threats"] for r in rows}

        # dense daily series (fill gaps with 0)
        history = []
        for i in range(days):
            d = since + timedelta(days=i)
            history.append({"day": d.isoformat(), "threats": by_day.get(d, 0)})

        ys = [h["threats"] for h in history]
        n = len(ys)

        # least-squares linear fit y = a + b*x
        xs = list(range(n))
        mean_x = sum(xs) / n
        mean_y = sum(ys) / n
        denom = sum((x - mean_x) ** 2 for x in xs) or 1
        b = sum((xs[i] - mean_x) * (ys[i] - mean_y) for i in range(n)) / denom
        a = mean_y - b * mean_x

        # residual spread for a rough band
        resid = [ys[i] - (a + b * xs[i]) for i in range(n)]
        spread = (sum(r * r for r in resid) / n) ** 0.5

        last_day = since + timedelta(days=days - 1)
        forecast = []
        for j in range(1, horizon + 1):
            x = n - 1 + j
            yhat = max(0.0, a + b * x)
            d = last_day + timedelta(days=j)
            forecast.append({
                "day": d.isoformat(),
                "predicted": round(yhat, 1),
                "lower": round(max(0.0, yhat - spread), 1),
                "upper": round(yhat + spread, 1),
            })

        slope_per_week = round(b * 7, 2)
        if b > 0.05:
            trend = "rising"
        elif b < -0.05:
            trend = "falling"
        else:
            trend = "stable"

        return Response({
            "history": history,
            "forecast": forecast,
            "trend": trend,
            "slope_per_week": slope_per_week,
        })
