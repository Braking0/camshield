"""
CamShield — Intelligence Layer (FastAPI ML microservice)
========================================================
Internal service that the Django backend calls to score SMS and URLs.

Endpoints:
  GET  /health        liveness + which models are loaded
  POST /predict/sms   classify an SMS  -> fraud probability + explanation
  POST /predict/url   classify a URL   -> phishing probability + risk badge

Run locally:
  cd ml_service
  CAMSHIELD_MODELS_DIR=../models uvicorn main:app --reload --port 8001

Then open http://localhost:8001/docs for interactive Swagger docs.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse

import predictors
from schemas import (SMSRequest, URLRequest, SMSResponse, URLResponse,
                     HealthResponse)


@asynccontextmanager
async def lifespan(app: FastAPI):
    status = predictors.load_models()
    print(f"[startup] models loaded: {status}")
    yield
    print("[shutdown] bye")


app = FastAPI(
    title="CamShield ML Service",
    description="Intelligence layer: SMS fraud & URL phishing detection.",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/", include_in_schema=False)
def root():
    """Send visitors to the interactive API docs instead of a bare 404."""
    return RedirectResponse(url="/docs")


@app.get("/health", response_model=HealthResponse)
def health():
    s = predictors.models_status()
    ok = s["sms_loaded"] and s["url_loaded"]
    return {"status": "ok" if ok else "degraded", **s}


@app.post("/predict/sms", response_model=SMSResponse)
def predict_sms(req: SMSRequest):
    try:
        return predictors.predict_sms(req.text, req.threshold)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


@app.post("/predict/url", response_model=URLResponse)
def predict_url(req: URLRequest):
    try:
        return predictors.predict_url(req.url, req.threshold)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


@app.post("/explain/sms")
def explain_sms(req: SMSRequest):
    """Per-token contributions to the SMS verdict (explainable AI)."""
    try:
        return predictors.explain_sms(req.text)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
