from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include


def health(_request):
    return JsonResponse({"status": "ok", "service": "camshield-api"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health", health),
    path("api/auth/", include("users.urls")),
    path("api/scan/", include("scans.urls")),
    path("api/", include("reports.urls")),
    path("api/", include("analytics.urls")),
    path("api/", include("threatintel.urls")),
]
