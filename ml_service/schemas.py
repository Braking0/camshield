"""Request / response schemas for the CamShield ML service."""

from typing import List, Optional
from pydantic import BaseModel, Field


class SMSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000,
                      description="The SMS message body to analyse.")
    threshold: float = Field(0.5, ge=0.0, le=1.0)


class URLRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048,
                     description="The URL to analyse.")
    threshold: float = Field(0.5, ge=0.0, le=1.0)


class SMSResponse(BaseModel):
    is_fraud: bool
    label: str
    probability: float
    fraud_category: Optional[str] = None
    reasons: List[str] = []
    explanation: str
    model: str


class URLResponse(BaseModel):
    is_phishing: bool
    label: str
    probability: float
    risk_level: str
    reasons: List[str] = []
    explanation: str
    model: str


class HealthResponse(BaseModel):
    status: str
    sms_loaded: bool
    url_loaded: bool
