from rest_framework import serializers
from .models import BlocklistEntry


class BlocklistEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = BlocklistEntry
        fields = ["value", "indicator_type", "category", "region",
                  "report_count", "verified", "first_seen", "last_seen"]
