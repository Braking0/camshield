"""Text normalisation for the SMS model — mirrors ml/preprocess.py clean_text
so the service feeds the model exactly the representation it was trained on."""

import re

URL_RE    = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
PHONE_RE  = re.compile(r"\b\d{8,12}\b")
AMOUNT_RE = re.compile(r"\b\d{1,3}(?:[ .,]\d{3})+\b")
NUM_RE    = re.compile(r"\b\d+\b")
WS_RE     = re.compile(r"\s+")


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    t = URL_RE.sub(" <url> ", text)
    t = AMOUNT_RE.sub(" <amount> ", t)
    t = PHONE_RE.sub(" <phone> ", t)
    t = NUM_RE.sub(" <num> ", t)
    return WS_RE.sub(" ", t).strip()
