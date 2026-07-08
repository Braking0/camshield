from django.contrib import admin
from .models import BlocklistEntry


@admin.register(BlocklistEntry)
class BlocklistEntryAdmin(admin.ModelAdmin):
    list_display = ("value", "indicator_type", "report_count", "category", "verified")
    list_filter = ("indicator_type", "verified", "category")
    search_fields = ("value",)
