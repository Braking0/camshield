from rest_framework import serializers
from .models import ScanResult


class SMSScanRequest(serializers.Serializer):
    text = serializers.CharField(max_length=2000)
    threshold = serializers.FloatField(min_value=0.0, max_value=1.0,
                                       required=False, default=0.5)


class URLScanRequest(serializers.Serializer):
    url = serializers.CharField(max_length=2048)
    threshold = serializers.FloatField(min_value=0.0, max_value=1.0,
                                       required=False, default=0.5)


class ScanResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScanResult
        fields = ["id", "scan_type", "payload", "is_threat", "label",
                  "probability", "risk_level", "category", "explanation",
                  "created_at"]


class BatchScanRequest(serializers.Serializer):
    scan_type = serializers.ChoiceField(choices=["sms", "url"])
    items = serializers.ListField(
        child=serializers.CharField(max_length=2048),
        min_length=1, max_length=100)
