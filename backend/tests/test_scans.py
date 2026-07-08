from unittest.mock import patch

import pytest

pytestmark = pytest.mark.django_db

FAKE_URL_RESULT = {
    "is_phishing": True, "label": "phishing", "probability": 0.93,
    "risk_level": "red", "reasons": ["no https"],
    "explanation": "High risk.", "model": "rf_xgb_ensemble",
}
FAKE_SMS_RESULT = {
    "is_fraud": True, "label": "fraud", "probability": 0.99,
    "fraud_category": "fake_promo", "reasons": ["prize"],
    "explanation": "Looks like a scam.", "model": "baseline_tfidf_logreg",
}


def test_scan_url_requires_auth(api_client):
    resp = api_client.post("/api/scan/url", {"url": "http://x.tk"}, format="json")
    assert resp.status_code == 401


@patch("scans.ml_client.predict_url", return_value=FAKE_URL_RESULT)
def test_scan_url_ok(mock_pred, auth_client):
    resp = auth_client.post("/api/scan/url",
                            {"url": "http://mtn-momo.verify.tk/login"},
                            format="json")
    assert resp.status_code == 201
    assert resp.data["label"] == "phishing"
    assert resp.data["risk_level"] == "red"
    mock_pred.assert_called_once()


@patch("scans.ml_client.predict_sms", return_value=FAKE_SMS_RESULT)
def test_scan_sms_ok(mock_pred, auth_client):
    resp = auth_client.post("/api/scan/sms",
                            {"text": "Vous avez gagne 50000 FCFA"},
                            format="json")
    assert resp.status_code == 201
    assert resp.data["label"] == "fraud"
    assert resp.data["category"] == "fake_promo"


@patch("scans.ml_client.predict_url",
       side_effect=__import__("scans.ml_client", fromlist=["MLServiceError"]).MLServiceError("down"))
def test_scan_url_service_down(mock_pred, auth_client):
    resp = auth_client.post("/api/scan/url", {"url": "http://x.tk"}, format="json")
    assert resp.status_code == 503


@patch("scans.ml_client.predict_sms", return_value=FAKE_SMS_RESULT)
def test_history_lists_user_scans(mock_pred, auth_client):
    auth_client.post("/api/scan/sms", {"text": "test scam"}, format="json")
    resp = auth_client.get("/api/scan/history")
    assert resp.status_code == 200
    assert len(resp.data) == 1
    assert resp.data[0]["scan_type"] == "sms"
