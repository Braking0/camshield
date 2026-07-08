"""Async scanning tasks.

Real-time single scans stay synchronous (they must return within 2s). These
tasks handle *bulk* work — e.g. an institution submitting hundreds of URLs —
without blocking the request cycle.
"""

from celery import shared_task
from django.contrib.auth import get_user_model

from . import ml_client
from .models import ScanResult, ScanType


@shared_task(bind=True)
def batch_scan(self, user_id, scan_type, items):
    """Scan a list of SMS messages or URLs, persisting each result."""
    User = get_user_model()
    user = User.objects.filter(id=user_id).first()

    processed, threats, errors = 0, 0, 0
    for item in items:
        try:
            if scan_type == ScanType.SMS:
                r = ml_client.predict_sms(item)
                is_threat = r["is_fraud"]
                ScanResult.objects.create(
                    user=user, scan_type=ScanType.SMS, payload=item,
                    is_threat=is_threat, label=r["label"],
                    probability=r["probability"],
                    category=r.get("fraud_category") or "",
                    explanation=r["explanation"])
            else:
                r = ml_client.predict_url(item)
                is_threat = r["is_phishing"]
                ScanResult.objects.create(
                    user=user, scan_type=ScanType.URL, payload=item,
                    is_threat=is_threat, label=r["label"],
                    probability=r["probability"],
                    risk_level=r.get("risk_level", ""),
                    explanation=r["explanation"])
            processed += 1
            threats += int(is_threat)
        except ml_client.MLServiceError:
            errors += 1

    return {"processed": processed, "threats": threats,
            "errors": errors, "total": len(items)}
