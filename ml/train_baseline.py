#!/usr/bin/env python3
"""
CamShield — SMS Fraud Classifier (Baseline)
==========================================
TF-IDF + Logistic Regression baseline for SMS fraud detection.

This is the BASELINE your CamemBERT model will be compared against
(Sub-Hypothesis 2). It trains in seconds and gives you the reference
F1 / precision / recall numbers for your results chapter.

Features: a union of word n-grams (1-2) and character n-grams (2-5).
Character n-grams matter here because Cameroonian fraud SMS mix French,
English and Pidgin with frequent misspellings — char features capture
sub-word patterns that word features miss.

Outputs:
  models/baseline_sms.joblib      trained pipeline (vectoriser + classifier)
  reports/baseline_metrics.txt    full text report
  reports/baseline_confusion.csv  confusion matrix

Usage:
  python train_baseline.py \
      --train data/processed/sms_train.csv \
      --test  data/processed/sms_test.csv
"""

import argparse
import os

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.metrics import (
    classification_report, confusion_matrix, roc_auc_score,
    f1_score, precision_score, recall_score, accuracy_score,
)

TEXT_COL = "text_clean"   # entity-normalised text from preprocess.py
LABEL_COL = "is_fraud"


def build_pipeline():
    """Word + char TF-IDF features feeding a logistic-regression classifier."""
    word_vec = TfidfVectorizer(
        analyzer="word", ngram_range=(1, 2),
        strip_accents="unicode", lowercase=True,
        min_df=2, sublinear_tf=True,
    )
    char_vec = TfidfVectorizer(
        analyzer="char_wb", ngram_range=(2, 5),
        strip_accents="unicode", lowercase=True,
        min_df=2, sublinear_tf=True,
    )
    features = FeatureUnion([("word", word_vec), ("char", char_vec)])
    clf = LogisticRegression(
        max_iter=2000, class_weight="balanced", C=4.0,
    )
    return Pipeline([("features", features), ("clf", clf)])


def grouped_f1(y_true, y_pred, groups, name):
    """F1 (fraud class) broken down by a grouping column (e.g. language)."""
    lines = [f"\n--- Fraud-class F1 by {name} ---"]
    df = pd.DataFrame({"y": y_true, "p": y_pred, "g": groups})
    for g, sub in df.groupby("g"):
        if sub["y"].nunique() < 2 and sub["y"].iloc[0] == 0:
            # group has only legit samples -> recall undefined for fraud
            lines.append(f"  {g:<16} n={len(sub):<5} (no fraud samples)")
            continue
        f1 = f1_score(sub["y"], sub["p"], zero_division=0)
        rec = recall_score(sub["y"], sub["p"], zero_division=0)
        lines.append(f"  {g:<16} n={len(sub):<5} F1={f1:.3f}  recall={rec:.3f}")
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--train", default="data/processed/sms_train.csv")
    ap.add_argument("--test",  default="data/processed/sms_test.csv")
    ap.add_argument("--model-dir",  default="models")
    ap.add_argument("--report-dir", default="reports")
    args = ap.parse_args()

    train = pd.read_csv(args.train)
    test  = pd.read_csv(args.test)
    for col in (TEXT_COL, LABEL_COL):
        train[col] = train[col].fillna("") if col == TEXT_COL else train[col]
        test[col]  = test[col].fillna("")  if col == TEXT_COL else test[col]

    X_train, y_train = train[TEXT_COL].astype(str), train[LABEL_COL].astype(int)
    X_test,  y_test  = test[TEXT_COL].astype(str),  test[LABEL_COL].astype(int)

    print(f"Training on {len(X_train)} samples, testing on {len(X_test)}...")
    pipe = build_pipeline()
    pipe.fit(X_train, y_train)

    y_pred  = pipe.predict(X_test)
    y_proba = pipe.predict_proba(X_test)[:, 1]

    # ---- Metrics ----------------------------------------------------------
    acc  = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec  = recall_score(y_test, y_pred, zero_division=0)
    f1   = f1_score(y_test, y_pred, zero_division=0)
    try:
        auc = roc_auc_score(y_test, y_proba)
    except ValueError:
        auc = float("nan")

    report = []
    report.append("CamShield — SMS Baseline (TF-IDF + Logistic Regression)")
    report.append("=" * 56)
    report.append(f"Accuracy : {acc:.4f}")
    report.append(f"Precision: {prec:.4f}   (fraud class)")
    report.append(f"Recall   : {rec:.4f}   (fraud class)")
    report.append(f"F1 score : {f1:.4f}   (fraud class)   <-- baseline to beat")
    report.append(f"ROC-AUC  : {auc:.4f}")
    report.append("\nFull classification report:")
    report.append(classification_report(
        y_test, y_pred, target_names=["legit", "fraud"], zero_division=0))

    cm = confusion_matrix(y_test, y_pred)
    report.append("Confusion matrix:")
    report.append("              pred_legit  pred_fraud")
    report.append(f"true_legit       {cm[0,0]:>8}   {cm[0,1]:>9}")
    report.append(f"true_fraud       {cm[1,0]:>8}   {cm[1,1]:>9}")

    if "language" in test.columns:
        report.append(grouped_f1(y_test.values, y_pred,
                                 test["language"].values, "language"))
    if "fraud_type" in test.columns:
        report.append(grouped_f1(y_test.values, y_pred,
                                 test["fraud_type"].values, "fraud_type"))

    text_report = "\n".join(report)
    print("\n" + text_report)

    # ---- Save -------------------------------------------------------------
    os.makedirs(args.model_dir, exist_ok=True)
    os.makedirs(args.report_dir, exist_ok=True)
    joblib.dump(pipe, os.path.join(args.model_dir, "baseline_sms.joblib"))
    with open(os.path.join(args.report_dir, "baseline_metrics.txt"), "w") as f:
        f.write(text_report + "\n")
    pd.DataFrame(cm,
                 index=["true_legit", "true_fraud"],
                 columns=["pred_legit", "pred_fraud"]
                 ).to_csv(os.path.join(args.report_dir, "baseline_confusion.csv"))

    print(f"\nSaved model  -> {args.model_dir}/baseline_sms.joblib")
    print(f"Saved report -> {args.report_dir}/baseline_metrics.txt")


if __name__ == "__main__":
    main()
