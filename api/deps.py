"""
Shared model artifacts — loaded once at startup, reused across all requests.
"""
import os, sys, json
import joblib
import numpy as np
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(__file__))
sys.path.insert(0, os.path.join(ROOT, "src"))

MODELS_DIR = os.path.join(ROOT, "models")
DATA_DIR   = os.path.join(ROOT, "data", "processed")

# Loaded at import time (FastAPI runs in a persistent process inside Docker)
_artifacts: dict | None = None
_features_df: pd.DataFrame | None = None


def get_artifacts() -> dict:
    global _artifacts
    if _artifacts is None:
        _artifacts = {
            "lgbm":         joblib.load(f"{MODELS_DIR}/lightgbm_model.joblib"),
            "lr":           joblib.load(f"{MODELS_DIR}/logistic_regression.joblib"),
            "imputer":      joblib.load(f"{MODELS_DIR}/imputer.joblib"),
            "scaler":       joblib.load(f"{MODELS_DIR}/scaler.joblib"),
            "le":           joblib.load(f"{MODELS_DIR}/label_encoder.joblib"),
            "win_low":      joblib.load(f"{MODELS_DIR}/win_low.joblib"),
            "win_high":     joblib.load(f"{MODELS_DIR}/win_high.joblib"),
            "feature_cols": joblib.load(f"{MODELS_DIR}/feature_cols.joblib"),
        }
    return _artifacts


def get_features_df() -> pd.DataFrame:
    global _features_df
    if _features_df is None:
        path = os.path.join(DATA_DIR, "features.csv")
        _features_df = pd.read_csv(path, low_memory=False)
        _features_df["rdq"] = pd.to_datetime(_features_df["rdq"], errors="coerce")
    return _features_df


class NumpyEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.floating):
            return None if np.isnan(float(obj)) else float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        if isinstance(obj, pd.Timestamp):
            return obj.isoformat()
        return super().default(obj)


def safe_float(v) -> float | None:
    try:
        f = float(v)
        return None if (np.isnan(f) or np.isinf(f)) else f
    except Exception:
        return None
