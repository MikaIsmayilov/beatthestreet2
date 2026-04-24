import warnings, sys, os, time
import numpy as np
import pandas as pd
import yfinance as yf
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from datetime import date, timedelta
from concurrent.futures import ThreadPoolExecutor, as_completed

warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from live_features import fetch_live_features, build_feature_df, FEATURE_COLS
from api.deps import get_artifacts, safe_float

router = APIRouter()

_cache: dict = {"data": None, "ts": 0}
CACHE_TTL = 3600  # 1 hour

WATCHLIST = [
    "AAPL", "MSFT", "GOOGL", "META", "AMZN", "NVDA", "TSLA", "NFLX",
    "JPM", "BAC", "GS", "MS",
    "JNJ", "PFE", "UNH",
    "XOM", "CVX",
    "WMT", "HD", "MCD",
    "BA", "CAT", "GE",
]


def _get_prediction(sym: str, artifacts: dict) -> dict | None:
    try:
        features, _ = fetch_live_features(sym)
        df = build_feature_df(features)
        df = df.replace([np.inf, -np.inf], np.nan)
        df = df.clip(lower=artifacts["win_low"], upper=artifacts["win_high"], axis=1)
        arr = artifacts["imputer"].transform(df)
        le = artifacts["le"]
        proba = artifacts["lgbm"].predict_proba(arr)[0]
        classes = le.classes_
        pred_idx = int(np.argmax(proba))
        return {
            "label": classes[pred_idx],
            "confidence": round(float(proba[pred_idx]), 4),
            "probabilities": {c: round(float(p), 4) for c, p in zip(classes, proba)},
        }
    except Exception:
        return None


def _to_naive(ts: pd.Timestamp) -> pd.Timestamp:
    return ts.tz_convert(None) if ts.tzinfo is not None else ts


def _next_earnings(t: yf.Ticker, today: pd.Timestamp, cutoff: pd.Timestamp) -> pd.Timestamp | None:
    # Primary: get_earnings_dates returns tz-aware index
    try:
        ed = t.get_earnings_dates(limit=4)
        if ed is not None and not ed.empty:
            for ts in ed.index:
                naive = _to_naive(pd.Timestamp(ts))
                if today <= naive <= cutoff:
                    return naive
    except Exception:
        pass

    # Fallback: t.calendar dict or DataFrame
    try:
        cal = t.calendar
        if cal is not None:
            if isinstance(cal, dict):
                dates = cal.get("Earnings Date", [])
                if dates:
                    naive = _to_naive(pd.Timestamp(dates[0]))
                    if today <= naive <= cutoff:
                        return naive
            elif not cal.empty and "Earnings Date" in cal.index:
                ed = cal.loc["Earnings Date"]
                raw = ed.iloc[0] if hasattr(ed, "iloc") else ed
                naive = _to_naive(pd.Timestamp(raw))
                if today <= naive <= cutoff:
                    return naive
    except Exception:
        pass

    return None


def _fetch_one(sym: str, artifacts: dict, today: pd.Timestamp, cutoff: pd.Timestamp) -> dict | None:
    try:
        t = yf.Ticker(sym)

        next_e = _next_earnings(t, today, cutoff)
        if next_e is None:
            return None

        # Use fast_info (single lightweight request) instead of t.info
        fi = t.fast_info
        price = safe_float(getattr(fi, "last_price", None))
        name = sym
        sector = "N/A"
        try:
            info = t.info
            name = info.get("shortName", sym)
            sector = info.get("sector", "N/A")
        except Exception:
            pass

        eps_est = None
        try:
            est = t.earnings_estimate
            if est is not None and not est.empty:
                for period in ["0q", "+1q"]:
                    if period in est.index:
                        avg = est.loc[period].get("avg")
                        if avg is not None and not pd.isna(avg):
                            eps_est = round(float(avg), 2)
                            break
        except Exception:
            pass

        pred = _get_prediction(sym, artifacts)

        return {
            "ticker": sym,
            "name": name,
            "sector": sector,
            "earnings_date": next_e.date().isoformat(),
            "price": price,
            "eps_estimate": eps_est,
            "prediction": pred,
        }
    except Exception as exc:
        print(f"[calendar] {sym} failed: {exc}", flush=True)
        return None


@router.get("/calendar")
async def get_calendar():
    if _cache["data"] and time.time() - _cache["ts"] < CACHE_TTL:
        return JSONResponse(content=_cache["data"])

    artifacts = get_artifacts()
    today = pd.Timestamp.now().normalize()
    cutoff = today + pd.Timedelta(days=30)

    rows = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(_fetch_one, sym, artifacts, today, cutoff): sym for sym in WATCHLIST}
        for fut in as_completed(futures):
            result = fut.result()
            if result:
                rows.append(result)

    # Group by calendar week
    rows.sort(key=lambda x: x["earnings_date"])
    weeks: dict[str, list] = {}
    for row in rows:
        dt = pd.Timestamp(row["earnings_date"])
        week_start = (dt - pd.Timedelta(days=dt.dayofweek)).date()
        week_end = week_start + timedelta(days=4)
        label = f"{week_start.strftime('%b %-d')} – {week_end.strftime('%b %-d')}"
        weeks.setdefault(label, []).append(row)

    payload = {
        "weeks": [{"label": lbl, "companies": cos} for lbl, cos in weeks.items()],
        "total": len(rows),
    }
    _cache["data"] = payload
    _cache["ts"] = time.time()
    return JSONResponse(content=payload)
