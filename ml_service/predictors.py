"""
CamShield ML service — prediction logic.

Loads the trained SMS and URL models once at import time and exposes two
prediction functions that return a fraud probability, a label, a plain-language
explanation, and (for SMS) a heuristic fraud category.

The explanations are generated cheaply (keyword / feature inspection) rather
than running full SHAP per request, so the service stays well under the 2s
real-time target. SHAP can be run offline for the thesis analysis chapter.
"""

import os

import joblib
import pandas as pd

from text_clean import clean_text
from url_features import url_to_features

# --------------------------------------------------------------------------
# Model loading
# --------------------------------------------------------------------------

MODELS_DIR = os.environ.get("CAMSHIELD_MODELS_DIR", "models")

_sms_model = None
_url_bundle = None


def _load(name):
    path = os.path.join(MODELS_DIR, name)
    return joblib.load(path) if os.path.exists(path) else None


def load_models():
    """Load models into module globals. Safe to call more than once."""
    global _sms_model, _url_bundle
    if _sms_model is None:
        _sms_model = _load("baseline_sms.joblib")
    if _url_bundle is None:
        _url_bundle = _load("url_detector.joblib")
    return {"sms": _sms_model is not None, "url": _url_bundle is not None}


def models_status():
    return {"sms_loaded": _sms_model is not None,
            "url_loaded": _url_bundle is not None}


# --------------------------------------------------------------------------
# SMS prediction
# --------------------------------------------------------------------------

# Lightweight lexicons used ONLY to build the human-readable explanation /
# category. The model itself does the real classification.
_SMS_FLAGS = {
    "asks for PIN / secret code": ["pin", "code secret", "mot de passe", "password"],
    "asks for an OTP / verification code": ["otp", "code de verification", "verification code", "code a"],
    "creates urgency": ["urgent", "immediat", "maintenant", "now now", "vite", "today", "suspend", "bloque", "blocked"],
    "promises a prize / free money": ["gagne", "gagner", "felicitation", "won", "winner", "prize", "bonus", "gratuit", "free", "reclamer", "claim"],
    "contains a link to click": ["http", "www.", "cliquez", "click", "lien"],
    "impersonates an operator / bank": ["mtn", "orange", "momo", "afriland", "ecobank", "uba", "bank", "banque"],
}

_SMS_CATEGORY = [
    ("fake_otp",        ["otp", "code de verification", "verification code"]),
    ("account_block",   ["suspend", "bloque", "blocked", "verifier votre compte", "securite", "secure your"]),
    ("fake_promo",      ["gagne", "felicitation", "won", "prize", "bonus", "reclamer", "claim", "anniversaire"]),
    ("transfer_error",  ["erreur", "by mistake", "par erreur", "renvoie", "send it back", "send am back"]),
    ("fake_agent",      ["agent", "service client", "changez votre pin", "update your pin"]),
]


def _sms_explanation(text):
    low = text.lower()
    reasons = [label for label, kws in _SMS_FLAGS.items()
               if any(k in low for k in kws)]
    return reasons


def _sms_category(text):
    low = text.lower()
    for cat, kws in _SMS_CATEGORY:
        if any(k in low for k in kws):
            return cat
    return "generic_fraud"


def predict_sms(text: str, threshold: float = 0.5) -> dict:
    if _sms_model is None:
        raise RuntimeError("SMS model not loaded")

    cleaned = clean_text(text)
    proba = float(_sms_model.predict_proba([cleaned])[0][1])
    is_fraud = proba >= threshold

    reasons = _sms_explanation(text) if is_fraud else []
    category = _sms_category(text) if is_fraud else None

    if is_fraud:
        msg = "This message looks like a scam."
        if reasons:
            msg += " It " + "; it ".join(reasons) + "."
        msg += " Never share your PIN or OTP, and do not click unknown links."
    else:
        msg = "No strong fraud signals detected. Stay cautious with links and codes."

    return {
        "is_fraud": bool(is_fraud),
        "label": "fraud" if is_fraud else "legit",
        "probability": round(proba, 4),
        "fraud_category": category,
        "reasons": reasons,
        "explanation": msg,
        "model": "baseline_tfidf_logreg",
    }


# --------------------------------------------------------------------------
# URL prediction
# --------------------------------------------------------------------------

def _risk_level(proba):
    if proba >= 0.70:
        return "red"
    if proba >= 0.35:
        return "amber"
    return "green"


def _url_reasons(feats):
    reasons = []
    if not feats["has_https"]:
        reasons.append("does not use a secure HTTPS connection")
    if feats["has_ip"]:
        reasons.append("uses a raw IP address instead of a domain name")
    if feats["suspicious_tld"]:
        reasons.append("uses a high-risk domain ending (e.g. .tk, .xyz)")
    if feats["brand_in_subdomain_or_path"]:
        reasons.append("places a bank/telecom brand name in the wrong part of the address")
    if feats["num_suspicious_words"] >= 1:
        reasons.append("contains words common in phishing (login, verify, gagner...)")
    if feats["num_hyphens"] >= 3:
        reasons.append("has an unusually high number of hyphens")
    if feats["has_at_symbol"]:
        reasons.append("contains an '@' symbol that can hide the real destination")
    if feats["has_punycode"]:
        reasons.append("uses punycode that can disguise the domain")
    if feats["is_shortener"]:
        reasons.append("is a shortened link hiding the true destination")
    return reasons


def predict_url(url: str, threshold: float = 0.5) -> dict:
    if _url_bundle is None:
        raise RuntimeError("URL model not loaded")

    model = _url_bundle["model"]
    cols = _url_bundle["feature_cols"]
    feats = url_to_features(url)
    X = pd.DataFrame([feats])[cols]
    proba = float(model.predict_proba(X)[0][1])
    is_phish = proba >= threshold
    level = _risk_level(proba)
    reasons = _url_reasons(feats)

    if level == "red":
        msg = "High risk: this link is very likely a phishing site. Do not enter any details."
    elif level == "amber":
        msg = "Caution: this link shows some phishing signals. Verify before entering details."
    else:
        msg = "Low risk: no strong phishing signals detected. Stay alert anyway."

    return {
        "is_phishing": bool(is_phish),
        "label": "phishing" if is_phish else "legit",
        "probability": round(proba, 4),
        "risk_level": level,
        "reasons": reasons,
        "explanation": msg,
        "model": "rf_xgb_ensemble",
    }


# --------------------------------------------------------------------------
# Explainability (linear-model contributions ≈ local SHAP)
# --------------------------------------------------------------------------

_sms_feature_names = None


def explain_sms(text: str, top_k: int = 8) -> dict:
    """Return the per-token contributions to the SMS verdict.

    For a linear model over TF-IDF features, each token's contribution is
    exactly tfidf_value * coefficient — the same quantity SHAP recovers for
    linear models. Positive pushes toward 'fraud', negative toward 'legit'.
    """
    global _sms_feature_names
    if _sms_model is None:
        raise RuntimeError("SMS model not loaded")

    features = _sms_model.named_steps["features"]
    clf = _sms_model.named_steps["clf"]
    if _sms_feature_names is None:
        _sms_feature_names = features.get_feature_names_out()

    cleaned = clean_text(text)
    X = features.transform([cleaned])
    coef = clf.coef_[0]
    contrib = X.multiply(coef).tocoo()

    seen = {}
    for col, val in zip(contrib.col, contrib.data):
        name = _sms_feature_names[col]
        if not name.startswith("word__"):
            continue
        token = name[len("word__"):]
        if " " in token or len(token) < 2:
            continue
        # keep the strongest signed value per token
        if token not in seen or abs(val) > abs(seen[token]):
            seen[token] = float(val)

    ranked = sorted(seen.items(), key=lambda kv: -abs(kv[1]))[:top_k]
    contributions = [
        {"token": t, "contribution": round(v, 4),
         "direction": "fraud" if v > 0 else "legit"}
        for t, v in ranked
    ]
    proba = float(_sms_model.predict_proba([cleaned])[0][1])
    return {
        "probability": round(proba, 4),
        "contributions": contributions,
        "model": "baseline_tfidf_logreg",
        "method": "linear tfidf*coef (local SHAP-equivalent)",
    }
