from django.urls import path
from .views import (SummaryView, TrendsView, CategoriesView, HeatmapView,
                    NetworkView, ForecastView)

urlpatterns = [
    path("analytics/summary", SummaryView.as_view(), name="analytics_summary"),
    path("analytics/trends", TrendsView.as_view(), name="analytics_trends"),
    path("analytics/categories", CategoriesView.as_view(), name="analytics_categories"),
    path("analytics/heatmap", HeatmapView.as_view(), name="analytics_heatmap"),
    path("analytics/network", NetworkView.as_view(), name="analytics_network"),
    path("analytics/forecast", ForecastView.as_view(), name="analytics_forecast"),
]
