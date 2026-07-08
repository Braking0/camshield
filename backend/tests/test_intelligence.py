import pytest
from unittest.mock import patch
pytestmark = pytest.mark.django_db


def test_forecast_shape(analyst_client):
    r = analyst_client.get("/api/analytics/forecast?days=14&horizon=7")
    assert r.status_code == 200
    assert "history" in r.data and "forecast" in r.data
    assert len(r.data["forecast"]) == 7
    assert r.data["trend"] in ("rising", "falling", "stable")


def test_forecast_requires_role(auth_client):
    assert auth_client.get("/api/analytics/forecast").status_code == 403


def test_explain_requires_text(auth_client):
    r = auth_client.post("/api/scan/explain", {}, format="json")
    assert r.status_code == 400


@patch("scans.ml_client.explain_sms")
def test_explain_passthrough(mock_explain, auth_client):
    mock_explain.return_value = {
        "probability": 0.9,
        "contributions": [{"token": "pin", "contribution": 0.3, "direction": "fraud"}],
        "model": "baseline_tfidf_logreg",
    }
    r = auth_client.post("/api/scan/explain", {"text": "envoyez votre pin"}, format="json")
    assert r.status_code == 200
    assert r.data["contributions"][0]["token"] == "pin"
