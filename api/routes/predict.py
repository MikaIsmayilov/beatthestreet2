import warnings, sys, os
import numpy as np
import pandas as pd
import shap
import yfinance as yf
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from live_features import fetch_live_features, get_company_info, build_feature_df, FEATURE_COLS
from api.deps import get_artifacts, safe_float

router = APIRouter()

FEATURE_LABELS = {
    "meanest": "Mean Analyst EPS Estimate", "numest": "# Analyst Estimates",
    "est_dispersion": "Analyst Estimate Dispersion", "sue_lag1": "Earnings Surprise (1q ago)",
    "sue_lag2": "Earnings Surprise (2q ago)", "revenue_growth": "Revenue Growth (QoQ)",
    "roa": "Return on Assets", "accruals": "Accruals", "current_ratio": "Current Ratio",
    "asset_growth": "Asset Growth (QoQ)", "op_margin": "Operating Margin",
    "ret_1m": "1-Month Return", "ret_3m": "3-Month Return", "ret_6m": "6-Month Return",
    "vol_ratio": "Volume Ratio", "prc": "Stock Price",
    "oil_1m_ret": "Oil Change (1M)", "oil_3m_ret": "Oil Change (3M)",
    "vix_level": "VIX Level", "vix_1m_chg": "VIX Change (1M)",
    "gs10_level": "10-Yr Treasury", "gs10_1m_chg": "Treasury Change (1M)",
    "hy_spread": "HY Credit Spread", "hy_spread_chg": "Credit Spread Change",
    "gdp_growth": "GDP Growth", "unrate": "Unemployment Rate", "unrate_chg": "Unemployment Change",
}

_explainer = None


def _get_explainer(model):
    global _explainer
    if _explainer is None:
        _explainer = shap.TreeExplainer(model)
    return _explainer


def _preprocess(features: dict, artifacts: dict):
    df = build_feature_df(features)
    df = df.replace([np.inf, -np.inf], np.nan)
    df = df.clip(lower=artifacts["win_low"], upper=artifacts["win_high"], axis=1)
    arr = artifacts["imputer"].transform(df)
    return arr, df


def _resolve_ticker(query: str) -> str:
    raw = query.strip()
    if raw.startswith("$"):
        return raw.lstrip("$").strip().upper()
    if raw == raw.upper() and len(raw) <= 5 and " " not in raw:
        return raw.upper()
    try:
        results = yf.Search(raw, max_results=10).quotes
        us_exchanges = {"NMS", "NYQ", "NGM", "NCM", "ASE", "PCX", "NASDAQ", "NYSE"}
        equities = [r for r in results
                    if r.get("quoteType", "").upper() == "EQUITY"
                    and r.get("exchange", "") in us_exchanges]
        if not equities:
            equities = [r for r in results if r.get("quoteType", "").upper() == "EQUITY"]
        if equities:
            return equities[0]["symbol"].upper()
    except Exception:
        pass
    return raw.upper()


def _compute_shap(arr, pred_label: str, artifacts: dict) -> list:
    explainer = _get_explainer(artifacts["lgbm"])
    shap_vals = explainer.shap_values(arr)
    le = artifacts["le"]
    class_idx = list(le.classes_).index(pred_label)
    if isinstance(shap_vals, np.ndarray) and shap_vals.ndim == 3:
        vals = shap_vals[0, :, class_idx]
    else:
        vals = shap_vals[class_idx][0]
    return [
        {
            "feature": col,
            "label": FEATURE_LABELS.get(col, col),
            "value": safe_float(arr[0, i]),
            "shap_value": safe_float(vals[i]),
        }
        for i, col in enumerate(FEATURE_COLS)
    ]


def _fetch_news(ticker: str) -> list:
    sia = SentimentIntensityAnalyzer()
    try:
        news = yf.Ticker(ticker).news or []
    except Exception:
        return []
    results = []
    for item in news[:20]:
        content = item.get("content", item)
        title = content.get("title", "")
        if not title:
            continue
        compound = sia.polarity_scores(title)["compound"]
        sentiment = "positive" if compound >= 0.05 else ("negative" if compound <= -0.05 else "neutral")
        provider = content.get("provider", {})
        publisher = provider.get("displayName", "") if isinstance(provider, dict) else item.get("publisher", "")
        # URL: new yfinance wraps under content.canonicalUrl or clickThroughUrl, old builds use item["link"]
        url = (
            content.get("canonicalUrl", {}).get("url")
            or content.get("clickThroughUrl", {}).get("url")
            or item.get("link")
            or ""
        )
        results.append({"title": title, "compound": round(compound, 3),
                        "sentiment": sentiment, "publisher": publisher, "url": url})
    return results


@router.get("/predict")
async def predict_ticker(ticker: str, q: str | None = None):
    symbol = _resolve_ticker(q or ticker)
    artifacts = get_artifacts()

    try:
        info = get_company_info(symbol)
        features, debug = fetch_live_features(symbol)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    if info["current_price"] is None and all(
        isinstance(v, float) and np.isnan(v) for v in features.values()
    ):
        raise HTTPException(status_code=404, detail=f"No data found for {symbol}")

    arr, df_raw = _preprocess(features, artifacts)
    le = artifacts["le"]
    proba = artifacts["lgbm"].predict_proba(arr)[0]
    classes = le.classes_
    pred_idx = int(np.argmax(proba))
    pred_label = classes[pred_idx]
    probabilities = {c: round(float(p), 4) for c, p in zip(classes, proba)}

    shap_data = _compute_shap(arr, pred_label, artifacts)
    news = _fetch_news(symbol)

    next_e = info.get("next_earnings")
    result = {
        "ticker": symbol,
        "matched_query": q,
        "company": {
            "name": info["name"],
            "sector": info["sector"],
            "market_cap": info["market_cap"],
            "current_price": info["current_price"],
            "currency": info.get("currency", "USD"),
            "next_earnings": next_e.isoformat() if next_e else None,
        },
        "prediction": {
            "label": pred_label,
            "confidence": round(float(proba[pred_idx]), 4),
            "probabilities": probabilities,
        },
        "shap": sorted(shap_data, key=lambda x: abs(x["shap_value"] or 0), reverse=True),
        "features": {col: safe_float(features.get(col)) for col in FEATURE_COLS},
        "debug": debug,
        "news": news,
    }
    return JSONResponse(content=result)
