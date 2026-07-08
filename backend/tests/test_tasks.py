from unittest.mock import patch, MagicMock

import pytest

pytestmark = pytest.mark.django_db

FAKE_URL = {"is_phishing": True, "label": "phishing", "probability": 0.9,
            "risk_level": "red", "explanation": "bad", "model": "m"}


def test_batch_task_processes_items(user):
    """The task itself: run it directly with a mocked ML client."""
    from scans.tasks import batch_scan
    from scans.models import ScanResult
    with patch("scans.ml_client.predict_url", return_value=FAKE_URL):
        result = batch_scan.run(user.id, "url",
                                ["http://a.tk", "http://b.tk", "http://c.tk"])
    assert result == {"processed": 3, "threats": 3, "errors": 0, "total": 3}
    assert ScanResult.objects.filter(user=user).count() == 3


def test_batch_endpoint_enqueues(auth_client):
    """The endpoint returns 202 + a task id (delay mocked)."""
    fake = MagicMock(); fake.id = "task-abc-123"
    with patch("scans.views.batch_scan.delay", return_value=fake) as m:
        resp = auth_client.post("/api/scan/batch",
                    {"scan_type": "url", "items": ["http://x.tk"]},
                    format="json")
    assert resp.status_code == 202
    assert resp.data["task_id"] == "task-abc-123"
    m.assert_called_once()


def test_batch_requires_auth(api_client):
    resp = api_client.post("/api/scan/batch",
                {"scan_type": "url", "items": ["http://x.tk"]}, format="json")
    assert resp.status_code == 401


def test_batch_rejects_empty_items(auth_client):
    resp = auth_client.post("/api/scan/batch",
                {"scan_type": "url", "items": []}, format="json")
    assert resp.status_code == 400


def test_task_status(auth_client):
    fake = MagicMock(); fake.state = "SUCCESS"
    fake.ready.return_value = True; fake.successful.return_value = True
    fake.result = {"processed": 2}
    with patch("scans.views.AsyncResult", return_value=fake):
        resp = auth_client.get("/api/scan/task/task-abc-123")
    assert resp.status_code == 200
    assert resp.data["state"] == "SUCCESS"
    assert resp.data["result"] == {"processed": 2}
