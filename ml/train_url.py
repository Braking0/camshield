#!/usr/bin/env python3
"""
CamShield — URL Phishing Detector (Random Forest + XGBoost ensemble)
====================================================================
Trains the URL phishing detector on the PhishTank dataset and reports the
metrics your proposal targets (AUC >= 0.97).

Input  : a labelled URL file. Tab- or comma-separated, two columns
         [label, url] with no header, where label is
         'phishing'/'legitimate' (PhishTank export) or 'bad'/'good',
         '1'/'0', 'phish'/'legit'.

Models : RandomForest and XGBoost trained on the lexical features from
         url_features.py, combined with soft-voting (probability average).
         The ensemble is usually a touch more robust than either alone.

Outputs:
  models/url_detector.joblib        trained ensemble + feature column order
  reports/url_metrics.txt           full text report
  reports/url_confusion.csv         confusion matrix
  reports/url_feature_importance.csv feature importances (for your thesis)

Usage:
  python train_url.py --data data/raw/phishtank_urls.txt
"""

import argparse
import os

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, VotingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report, confusion_matrix, roc_auc_score,
    f1_score, precision_score, recall_score, accuracy_score,
)
from xgboost import XGBClassifier

from url_features import extract_features

PHISH_LABELS = {"phishing", "phish", "bad", "malicious", "1", "spam", "fraud"}
LEGIT_LABELS = {"legitimate", "legit", "good", "benign", "0", "ham", "safe"}


def load_url_data(path):
    """Load a [label, url] file, auto-detecting tab vs comma separation."""
    if not os.path.exists(path):
        raise FileNotFoundError(f"URL data not found at {path}")

    # Peek to choose separator
    with open(path, encoding="utf-8", errors="replace") as f:
        first = next((ln for ln in f if ln.strip()), "")
    sep = "\t" if "\t" in first else ","

    df = pd.read_csv(path, sep=sep, header=None, names=["label", "url"],
                     usecols=[0, 1], on_bad_lines="skip", quoting=3,
                     encoding="utf-8", encoding_errors="replace",
                     dtype=str)
    df["label"] = df["label"].astype(str).str.strip().str.lower()

    def to_int(lbl):
        if lbl in PHISH_LABELS:
            return 1
        if lbl in LEGIT_LABELS:
            return 0
        return np.nan

    df["is_phish"] = df["label"].map(to_int)
    dropped = df["is_phish"].isna().sum()
    if dropped:
        print(f"  i Dropped {dropped} rows with unrecognised labels.")
    df = df.dropna(subset=["is_phish", "url"])
    df["is_phish"] = df["is_phish"].astype(int)
    df = df[df["url"].str.strip().str.len() > 0]
    df = df.drop_duplicates(subset=["url"]).reset_index(drop=True)
    return df


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="data/raw/phishtank_urls.txt")
    ap.add_argument("--model-dir",  default="models")
    ap.add_argument("--report-dir", default="reports")
    ap.add_argument("--test-size", type=float, default=0.2)
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()

    print("Loading URLs...")
    df = load_url_data(args.data)
    print(f"  {len(df)} unique URLs  "
          f"(phishing={int(df['is_phish'].sum())}, "
          f"legit={int((df['is_phish']==0).sum())})")

    print("Extracting features...")
    X = extract_features(df["url"])
    y = df["is_phish"].values
    feature_cols = list(X.columns)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=args.test_size, random_state=args.seed, stratify=y)

    print(f"Training ensemble on {len(X_train)} URLs...")
    rf = RandomForestClassifier(
        n_estimators=300, max_depth=None, min_samples_leaf=2,
        class_weight="balanced", random_state=args.seed, n_jobs=-1)
    xgb = XGBClassifier(
        n_estimators=400, max_depth=6, learning_rate=0.1,
        subsample=0.9, colsample_bytree=0.9, eval_metric="logloss",
        random_state=args.seed, n_jobs=-1, tree_method="hist")
    ensemble = VotingClassifier(
        estimators=[("rf", rf), ("xgb", xgb)], voting="soft", n_jobs=-1)
    ensemble.fit(X_train, y_train)

    y_pred  = ensemble.predict(X_test)
    y_proba = ensemble.predict_proba(X_test)[:, 1]

    # ---- Metrics ----------------------------------------------------------
    acc  = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec  = recall_score(y_test, y_pred, zero_division=0)
    f1   = f1_score(y_test, y_pred, zero_division=0)
    auc  = roc_auc_score(y_test, y_proba)

    report = []
    report.append("CamShield — URL Phishing Detector (RF + XGBoost ensemble)")
    report.append("=" * 58)
    report.append(f"Accuracy : {acc:.4f}")
    report.append(f"Precision: {prec:.4f}   (phishing class)")
    report.append(f"Recall   : {rec:.4f}   (phishing class)")
    report.append(f"F1 score : {f1:.4f}   (phishing class)")
    report.append(f"ROC-AUC  : {auc:.4f}   <-- target >= 0.97")
    report.append("\nFull classification report:")
    report.append(classification_report(
        y_test, y_pred, target_names=["legit", "phishing"], zero_division=0))

    cm = confusion_matrix(y_test, y_pred)
    report.append("Confusion matrix:")
    report.append("              pred_legit  pred_phish")
    report.append(f"true_legit       {cm[0,0]:>8}   {cm[0,1]:>9}")
    report.append(f"true_phish       {cm[1,0]:>8}   {cm[1,1]:>9}")

    # ---- Feature importance (from the RF member) --------------------------
    rf_fitted = ensemble.named_estimators_["rf"]
    imp = (pd.DataFrame({"feature": feature_cols,
                         "importance": rf_fitted.feature_importances_})
             .sort_values("importance", ascending=False)
             .reset_index(drop=True))
    report.append("\nTop 12 features (Random Forest importance):")
    for _, r in imp.head(12).iterrows():
        report.append(f"  {r['feature']:<28} {r['importance']:.4f}")

    text_report = "\n".join(report)
    print("\n" + text_report)

    # ---- Save -------------------------------------------------------------
    os.makedirs(args.model_dir, exist_ok=True)
    os.makedirs(args.report_dir, exist_ok=True)
    joblib.dump({"model": ensemble, "feature_cols": feature_cols},
                os.path.join(args.model_dir, "url_detector.joblib"))
    with open(os.path.join(args.report_dir, "url_metrics.txt"), "w") as f:
        f.write(text_report + "\n")
    pd.DataFrame(cm, index=["true_legit", "true_phish"],
                 columns=["pred_legit", "pred_phish"]
                 ).to_csv(os.path.join(args.report_dir, "url_confusion.csv"))
    imp.to_csv(os.path.join(args.report_dir, "url_feature_importance.csv"),
               index=False)

    print(f"\nSaved model  -> {args.model_dir}/url_detector.joblib")
    print(f"Saved report -> {args.report_dir}/url_metrics.txt")


if __name__ == "__main__":
    main()
