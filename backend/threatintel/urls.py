from django.urls import path
from .views import BlocklistView, ThreatCheckView, ThreatIntelView

urlpatterns = [
    path("threat/blocklist", BlocklistView.as_view(), name="threat_blocklist"),
    path("threat/check", ThreatCheckView.as_view(), name="threat_check"),
    path("threat/intel", ThreatIntelView.as_view(), name="threat_intel"),
]
