#!/usr/bin/env python3
"""
CamShield — URL Feature Extraction
==================================
Turns a raw URL string into a vector of lexical / structural features for
the phishing detector. All features are computed from the URL text alone —
no network requests — so extraction is fast, reproducible, and works even on
phishing URLs that have already been taken offline (the common case, since
Cameroonian phishing sites live only 24-72h).

Public API:
    url_to_features(url: str) -> dict
    extract_features(urls: Iterable[str]) -> pandas.DataFrame

The feature set combines well-established phishing indicators (length,
special-character counts, IP-as-host, suspicious TLDs, domain entropy) with
CamShield-specific signals: detection of local bank / telecom brand names
appearing in the sub-domain or path, a classic spoofing trick in the
Cameroonian context (e.g. "mtn-momo.verify-xyz.tk").
"""

import math
import re
from urllib.parse import urlparse

import pandas as pd

# --------------------------------------------------------------------------
# Lexicons
# --------------------------------------------------------------------------

SUSPICIOUS_WORDS = [
    "login", "signin", "verify", "verification", "secure", "account",
    "update", "confirm", "bank", "banking", "password", "credential",
    "free", "bonus", "gift", "win", "winner", "prize", "claim", "reward",
    "gagner", "reclamer", "compte", "verifier", "securite", "cadeau",
    "urgent", "suspend", "blocked", "limited", "alert", "ebay", "paypal",
]

# Local brands frequently spoofed in Cameroon
LOCAL_BRANDS = [
    "mtn", "momo", "orange", "orangemoney", "afriland", "ecobank", "uba",
    "express union", "expressunion", "camtel", "nexttel", "sgbc", "bicec",
]

SUSPICIOUS_TLDS = {
    "tk", "ml", "ga", "cf", "gq", "xyz", "top", "club", "online", "info",
    "work", "click", "link", "loan", "win", "bid", "stream", "country",
}

SHORTENERS = {
    "bit.ly", "tinyurl.com", "goo.gl", "t.co", "ow.ly", "is.gd", "buff.ly",
    "adf.ly", "cutt.ly", "rebrand.ly", "shorturl.at", "rb.gy",
}

IPV4_RE = re.compile(r"^\d{1,3}(?:\.\d{1,3}){3}$")
HEX_IP_RE = re.compile(r"^0x[0-9a-fA-F]+$")


def shannon_entropy(s: str) -> float:
    """Shannon entropy of a string — high values flag random-looking domains."""
    if not s:
        return 0.0
    freq = {}
    for ch in s:
        freq[ch] = freq.get(ch, 0) + 1
    n = len(s)
    return -sum((c / n) * math.log2(c / n) for c in freq.values())


def url_to_features(url: str) -> dict:
    """Extract a feature dict from a single URL string."""
    if not isinstance(url, str):
        url = ""
    url = url.strip()

    # Ensure urlparse sees a scheme so the host lands in netloc
    parse_target = url if "://" in url else "http://" + url
    parts = urlparse(parse_target)
    host = parts.netloc.split("@")[-1].split(":")[0].lower()  # strip auth/port
    path = parts.path or ""
    query = parts.query or ""
    full = url.lower()

    host_labels = host.split(".") if host else []
    tld = host_labels[-1] if len(host_labels) >= 2 else ""
    registered = host_labels[-2] if len(host_labels) >= 2 else host

    digits = sum(c.isdigit() for c in url)

    feats = {
        # --- length features ---
        "url_length": len(url),
        "host_length": len(host),
        "path_length": len(path),
        "query_length": len(query),
        # --- count features ---
        "num_dots": url.count("."),
        "num_hyphens": url.count("-"),
        "num_at": url.count("@"),
        "num_question": url.count("?"),
        "num_ampersand": url.count("&"),
        "num_equal": url.count("="),
        "num_underscore": url.count("_"),
        "num_percent": url.count("%"),
        "num_slash": url.count("/"),
        "num_digits": digits,
        "digit_ratio": digits / len(url) if url else 0.0,
        "num_subdomains": max(len(host_labels) - 2, 0),
        # --- boolean structural flags ---
        "has_ip": int(bool(IPV4_RE.match(host)) or bool(HEX_IP_RE.match(host))),
        "has_https": int(parts.scheme == "https"),
        "has_port": int(":" in parts.netloc),
        "has_at_symbol": int("@" in url),
        "has_punycode": int("xn--" in host),
        "double_slash_in_path": int("//" in path),
        # --- lexical / semantic flags ---
        "suspicious_tld": int(tld in SUSPICIOUS_TLDS),
        "is_shortener": int(host in SHORTENERS),
        "num_suspicious_words": sum(w in full for w in SUSPICIOUS_WORDS),
        "brand_in_subdomain_or_path": int(
            any(b in lbl for lbl in host_labels[:-2] for b in LOCAL_BRANDS) or
            any(b in path.lower() for b in LOCAL_BRANDS)
        ),
        # --- entropy ---
        "host_entropy": round(shannon_entropy(host), 4),
        "registered_entropy": round(shannon_entropy(registered), 4),
    }
    return feats


def extract_features(urls) -> pd.DataFrame:
    """Vectorised extraction: list/Series of URLs -> feature DataFrame."""
    return pd.DataFrame([url_to_features(u) for u in urls])


# Quick self-test
if __name__ == "__main__":
    samples = [
        "http://mtn-momo.verify-account.tk/login?id=123",
        "https://www.afrilandfirstbank.com/personal/accounts",
        "http://192.168.10.5/secure/orange-money/confirm",
        "https://bit.ly/3xYz",
    ]
    df = extract_features(samples)
    import pandas as pd
    pd.set_option("display.max_columns", None, "display.width", 160)
    print(df.to_string())
