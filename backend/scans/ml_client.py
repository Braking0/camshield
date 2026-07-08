"""Thin HTTP client for the FastAPI Intelligence Layer (ml_service).

Keeps all knowledge of the ML service in one place so views stay clean and
the service URL is configurable via the CAMSHIELD_ML_URL environment variable.
"""

import os
import httpx

ML_URL = os.environ.get("CAMSHIELD_ML_URL", "http://localhost:8001")
TIMEOUT = float(os.environ.get("CAMSHIELD_ML_TIMEOUT", "5.0"))


class MLServiceError(Exception):
    """Raised when the ML service is unreachable or returns an error."""


def _post(path, payload):
    try:
        resp = httpx.post(f"{ML_URL}{path}", json=payload, timeout=TIMEOUT)
        resp.raise_for_status()
        return resp.json()
    except (httpx.HTTPError, httpx.TimeoutException) as e:
        raise MLServiceError(f"ML service call failed: {e}") from e


def predict_sms(text, threshold=0.5):
    return _post("/predict/sms", {"text": text, "threshold": threshold})


def predict_url(url, threshold=0.5):
    return _post("/predict/url", {"url": url, "threshold": threshold})


def explain_sms(text):
    return _post("/explain/sms", {"text": text})
