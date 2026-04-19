import warnings, sys, os
import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix, classification_report
from fastapi import APIRouter
from fastapi.responses import JSONResponse

warnings.filterwarnings("ignore")
router = APIRouter()

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from api.deps import get_artifacts, get_features_df

_cache: dict | None = None


def _build_results() -> dict:
    global _cache
    if _cache is not None:
        return _cache

    artifacts = get_artifacts()
    df = get_features_df().copy()

    FEATURE_COLS = artifacts["feature_cols"]
    le = artifacts["le"]

    df = df[df["rdq"].notna()].copy()
    df["year"] = df["rdq"].dt.year
    test_df = df[df["year"].between(2022, 2024)].copy()

    X = test_df[FEATURE_COLS].replace([np.inf, -np.inf], np.nan)
    X = X.clip(lower=artifacts["win_low"], upper=artifacts["win_high"], axis=1)
    X_imp = artifacts["imputer"].transform(X)

    y_true_raw = test_df["label"].str.lower() if "label" in test_df.columns else test_df["surprise_label"].str.lower()
    mask = y_true_raw.isin(le.classes_)
    X_imp = X_imp[mask]
    y_true_raw = y_true_raw[mask]
    y_true = le.transform(y_true_raw)

    # LightGBM
    lgbm_proba = artifacts["lgbm"].predict_proba(X_imp)
    lgbm_pred = np.argmax(lgbm_proba, axis=1)
    lgbm_acc = float(np.mean(lgbm_pred == y_true))

    # Logistic Regression
    X_scaled = artifacts["scaler"].transform(X_imp)
    lr_pred = artifacts["lr"].predict(X_scaled)
    lr_acc = float(np.mean(lr_pred == y_true))

    classes = list(le.classes_)

    # Confusion matrix (row-normalized)
    cm = confusion_matrix(y_true, lgbm_pred, labels=list(range(len(classes))))
    cm_norm = (cm / cm.sum(axis=1, keepdims=True)).round(4).tolist()
    cm_counts = cm.tolist()

    # Per-class metrics
    report = classification_report(y_true, lgbm_pred, target_names=classes, output_dict=True)
    class_metrics = [
        {
            "class": c,
            "precision": round(report[c]["precision"], 4),
            "recall":    round(report[c]["recall"], 4),
            "f1":        round(report[c]["f1-score"], 4),
            "support":   int(report[c]["support"]),
        }
        for c in classes
    ]

    # Quarterly accuracy
    test_df2 = test_df[mask].copy()
    test_df2["lgbm_pred"] = le.inverse_transform(lgbm_pred)
    test_df2["correct"] = test_df2["lgbm_pred"] == y_true_raw.values
    test_df2["quarter"] = test_df2["rdq"].dt.to_period("Q").astype(str)
    quarterly = (
        test_df2.groupby("quarter")["correct"]
        .mean()
        .reset_index()
        .rename(columns={"correct": "accuracy"})
    )
    quarterly["accuracy"] = quarterly["accuracy"].round(4)
    quarterly_list = quarterly.to_dict("records")

    _cache = {
        "accuracy": {"lgbm": round(lgbm_acc, 4), "lr": round(lr_acc, 4)},
        "n_test": int(len(y_true)),
        "classes": classes,
        "confusion_matrix": {"normalized": cm_norm, "counts": cm_counts},
        "class_metrics": class_metrics,
        "quarterly_accuracy": quarterly_list,
        "baselines": {"random": round(1 / len(classes), 4)},
    }
    return _cache


@router.get("/backtesting")
async def get_backtesting():
    return JSONResponse(content=_build_results())
