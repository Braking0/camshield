#!/usr/bin/env python3
"""
CamShield — SMS Preprocessing
=============================
Merges all SMS sources into one clean, labelled dataset and produces a
stratified train/test split ready for model training.

Sources handled:
  * UCI SMS Spam Collection   (English; several on-disk formats supported)
  * Synthetic Cameroonian SMS (generated locally; fr/en/pidgin/mixed)

Output (written to data/processed/):
  sms_train.csv, sms_test.csv
  columns: text, text_clean, label, is_fraud, language, fraud_type, source

Design notes:
  * `text`       = original message, accents preserved (reusable for CamemBERT)
  * `text_clean` = entity-normalised (urls/phones/amounts -> tokens) for the
                   TF-IDF baseline. Lower-casing & accent-stripping are left to
                   the vectoriser so CamemBERT can reuse the raw `text`.
  * Split is stratified on is_fraud so both classes appear in train & test.

Usage:
  python preprocess.py \
      --uci      data/raw/uci_sms_spam.csv \
      --synth    data/raw/synthetic_fraud_sms.csv \
      --out-dir  data/processed \
      --test-size 0.2
"""

import argparse
import os
import re
import sys

import pandas as pd
from sklearn.model_selection import train_test_split

# --------------------------------------------------------------------------
# Text cleaning
# --------------------------------------------------------------------------

URL_RE    = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
PHONE_RE  = re.compile(r"\b\d{8,12}\b")                 # CM numbers / long ids
AMOUNT_RE = re.compile(r"\b\d{1,3}(?:[ .,]\d{3})+\b")   # 50 000 / 1,000,000
NUM_RE    = re.compile(r"\b\d+\b")                       # any remaining digits
WS_RE     = re.compile(r"\s+")

def clean_text(text: str) -> str:
    """Entity-normalise a message for the baseline model.

    Replaces volatile tokens (links, phone numbers, money amounts, OTP codes)
    with stable placeholders so the model learns *patterns* rather than
    memorising specific numbers.
    """
    if not isinstance(text, str):
        return ""
    t = text
    t = URL_RE.sub(" <url> ", t)
    t = AMOUNT_RE.sub(" <amount> ", t)   # amounts before generic numbers
    t = PHONE_RE.sub(" <phone> ", t)
    t = NUM_RE.sub(" <num> ", t)
    t = WS_RE.sub(" ", t).strip()
    return t

# --------------------------------------------------------------------------
# Loaders
# --------------------------------------------------------------------------

def _resolve_path(path):
    """Return an existing path, trying common extension variants.

    Users often have the UCI file as .txt, .csv, or with no extension at all.
    Rather than silently skipping when the exact path is missing, look for the
    same basename with a different extension in the same folder.
    """
    if os.path.exists(path):
        return path
    base, _ = os.path.splitext(path)
    for alt in (base, base + ".txt", base + ".csv", base + ".tsv"):
        if os.path.exists(alt):
            print(f"  i Using {alt} (you passed {path})")
            return alt
    return path  # unchanged; caller will report "not found"


def _read_uci_raw(path):
    """Read the UCI file into a 2-column [label_raw, text] frame.

    Detects the on-disk format by inspecting the first line:
      * 'ham<TAB>...' / 'spam<TAB>...'  -> original tab-separated, no header
      * 'ham,...'      / 'spam,...'      -> comma-separated, no header
      * 'v1,v2,...'    (or similar)      -> Kaggle spam.csv with a header row
    Tabs are tried first because SMS messages frequently contain commas,
    which breaks naive comma parsing (this is what defeats delimiter sniffers).
    """
    # Peek at the first non-empty line, tolerating either encoding
    first = ""
    for enc in ("utf-8", "latin-1"):
        try:
            with open(path, encoding=enc) as f:
                for line in f:
                    if line.strip():
                        first = line
                        break
            break
        except UnicodeDecodeError:
            continue

    low = first.lower()
    starts_with_label = low.startswith(("ham\t", "spam\t", "ham,", "spam,"))
    sep = "\t" if "\t" in first else ","

    for enc in ("utf-8", "latin-1"):
        try:
            if starts_with_label:
                # No header row — first column is the label
                return pd.read_csv(path, encoding=enc, sep=sep, header=None,
                                   names=["label_raw", "text"],
                                   usecols=[0, 1], on_bad_lines="skip",
                                   quoting=3)  # QUOTE_NONE: keep quotes literal
            # Has a header (Kaggle variant): read normally, map columns after
            return pd.read_csv(path, encoding=enc, on_bad_lines="skip")
        except (UnicodeDecodeError, pd.errors.ParserError):
            continue
    raise IOError(f"Could not parse UCI file at {path}")

def load_uci(path):
    """Load the UCI SMS Spam Collection regardless of which variant it is.

    Recognised variants:
      * Original 'SMSSpamCollection' : tab-separated, no header [label, text]
      * Kaggle 'spam.csv'            : cols v1 (label), v2 (text) + junk cols
      * Generic                      : cols [label/Category, text/Message]
    """
    path = _resolve_path(path)
    if not os.path.exists(path):
        print(f"  ! UCI file not found at {path} — skipping.")
        return pd.DataFrame()

    df = _read_uci_raw(path)

    # If we already have the canonical 2 columns, use them directly
    if list(df.columns) == ["label_raw", "text"]:
        out = df.copy()
    else:
        cols = {str(c).lower(): c for c in df.columns}
        label_col = next((cols[k] for k in ("label", "v1", "category", "class")
                          if k in cols), df.columns[0])
        text_col  = next((cols[k] for k in ("text", "v2", "message", "sms")
                          if k in cols), df.columns[1])
        out = df[[label_col, text_col]].copy()
        out.columns = ["label_raw", "text"]
    out["label_raw"] = out["label_raw"].astype(str).str.strip().str.lower()
    out = out[out["label_raw"].isin(["spam", "ham"])]
    out["is_fraud"] = (out["label_raw"] == "spam").astype(int)
    out["label"] = out["is_fraud"].map({1: "fraud", 0: "legit"})
    out["language"] = "en"
    out["fraud_type"] = out["is_fraud"].map({1: "uci_spam", 0: "ham_uci"})
    out["source"] = "uci"
    return out[["text", "label", "is_fraud", "language", "fraud_type", "source"]]

def load_synthetic(path):
    """Load the locally generated Cameroonian SMS dataset."""
    path = _resolve_path(path)
    if not os.path.exists(path):
        print(f"  ! Synthetic file not found at {path} — skipping.")
        return pd.DataFrame()

    df = pd.read_csv(path)
    # Ensure expected columns exist; fill sensible defaults if missing
    for col, default in [("language", "unknown"), ("fraud_type", "unknown")]:
        if col not in df.columns:
            df[col] = default
    if "is_fraud" not in df.columns and "label" in df.columns:
        df["is_fraud"] = (df["label"].str.lower() == "fraud").astype(int)
    df["label"] = df["is_fraud"].map({1: "fraud", 0: "legit"})
    df["source"] = "synthetic"
    return df[["text", "label", "is_fraud", "language", "fraud_type", "source"]]

# --------------------------------------------------------------------------
# Pipeline
# --------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--uci",      default="data/raw/uci_sms_spam.txt")
    ap.add_argument("--synth",    default="data/raw/synthetic_fraud_sms.csv")
    ap.add_argument("--out-dir",  default="data/processed")
    ap.add_argument("--test-size", type=float, default=0.2)
    ap.add_argument("--seed",     type=int, default=42)
    args = ap.parse_args()

    print("Loading sources...")
    frames = [load_uci(args.uci), load_synthetic(args.synth)]
    frames = [f for f in frames if not f.empty]
    if not frames:
        sys.exit("No data loaded. Check your --uci / --synth paths.")

    df = pd.concat(frames, ignore_index=True)

    # Basic hygiene
    df["text"] = df["text"].astype(str).str.strip()
    df = df[df["text"].str.len() > 0]
    before = len(df)
    df = df.drop_duplicates(subset=["text"]).reset_index(drop=True)
    print(f"Merged {before} rows -> {len(df)} after de-duplication.")

    # Entity-normalised column for the baseline
    df["text_clean"] = df["text"].apply(clean_text)

    # Stratified split on the fraud label
    train, test = train_test_split(
        df, test_size=args.test_size, random_state=args.seed,
        stratify=df["is_fraud"],
    )

    os.makedirs(args.out_dir, exist_ok=True)
    cols = ["text", "text_clean", "label", "is_fraud", "language",
            "fraud_type", "source"]
    train[cols].to_csv(os.path.join(args.out_dir, "sms_train.csv"), index=False)
    test[cols].to_csv(os.path.join(args.out_dir, "sms_test.csv"), index=False)

    # Report
    print("\n=== Dataset summary ===")
    print(f"Total: {len(df)}  |  train: {len(train)}  |  test: {len(test)}")
    print("\nClass balance (full):")
    print(df["label"].value_counts().to_string())
    print("\nBy source:")
    print(df["source"].value_counts().to_string())
    print("\nBy language:")
    print(df["language"].value_counts().to_string())
    print(f"\nWrote -> {args.out_dir}/sms_train.csv  &  sms_test.csv")

if __name__ == "__main__":
    main()
