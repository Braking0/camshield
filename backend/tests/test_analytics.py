from unittest.mock import patch

import pytest

pytestmark = pytest.mark.django_db

FAKE_SMS = {"is_fraud": True, "label": "fraud", "probability": 0.99,
            "fraud_category": "fake_promo", "reasons": [],
            "explanation": "scam", "model": "m"}


def test_analytics_requires_role(auth_client):
    # ordinary 'user' role is denied
    assert auth_client.get("/api/analytics/summary").status_code == 403


def test_summary_ok_for_analyst(analyst_client):
    resp = analyst_client.get("/api/analytics/summary")
    assert resp.status_code == 200
    for key in ("total_scans", "threats_detected", "threat_rate",
                "total_reports", "pending_reports"):
        assert key in resp.data


def test_institution_can_view_analytics(api_client, institution):
    api_client.force_authenticate(user=institution)
    assert api_client.get("/api/analytics/summary").status_code == 200


@patch("scans.ml_client.predict_sms", return_value=FAKE_SMS)
def test_summary_counts_scans(mock_pred, auth_client, analyst_client):
    auth_client.post("/api/scan/sms", {"text": "gagne 50000"}, format="json")
    resp = analyst_client.get("/api/analytics/summary")
    assert resp.data["total_scans"] == 1
    assert resp.data["threats_detected"] == 1


def test_trends_and_categories_and_heatmap(analyst_client):
    assert analyst_client.get("/api/analytics/trends?days=7").status_code == 200
    assert analyst_client.get("/api/analytics/categories").status_code == 200
    assert analyst_client.get("/api/analytics/heatmap").status_code == 200
