import warnings, sys, os
import numpy as np
import pandas as pd
from fastapi import APIRouter
from fastapi.responses import JSONResponse

warnings.filterwarnings("ignore")
router = APIRouter()

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "src"))
from api.deps import get_features_df

_cache: dict | None = None


def _build_results() -> dict:
    global _cache
    if _cache is not None:
        return _cache

    df = get_features_df().copy()
    label_col = "label" if "label" in df.columns else "surprise_label"
    df[label_col] = df[label_col].str.lower()
    df = df[df[label_col].isin(["beat", "meet", "miss"])].copy()
    df["year"] = df["rdq"].dt.year

    # Totals
    totals = df[label_col].value_counts(normalize=True).round(4).to_dict()

    # Yearly rates
    yearly = (
        df.groupby("year")[label_col]
        .value_counts(normalize=True)
        .unstack(fill_value=0)
        .round(4)
        .reset_index()
    )
    for col in ["beat", "meet", "miss"]:
        if col not in yearly.columns:
            yearly[col] = 0.0
    yearly_list = yearly[["year", "beat", "meet", "miss"]].to_dict("records")

    # Top consistent beaters / missers (min 20 quarters)
    ticker_col = "ticker" if "ticker" in df.columns else "tic"
    name_col = "conm" if "conm" in df.columns else None

    if ticker_col in df.columns:
        grp = df.groupby(ticker_col)
        counts = grp.size()
        eligible = counts[counts >= 20].index

        sub = df[df[ticker_col].isin(eligible)].copy()
        beat_rates = sub.groupby(ticker_col)[label_col].apply(
            lambda x: (x == "beat").mean()
        ).round(4)
        miss_rates = sub.groupby(ticker_col)[label_col].apply(
            lambda x: (x == "miss").mean()
        ).round(4)
        n_qtrs = sub.groupby(ticker_col).size()

        def build_list(rates, n=10):
            top = rates.nlargest(n)
            return [
                {"ticker": t, "rate": float(r), "n_quarters": int(n_qtrs[t])}
                for t, r in top.items()
            ]

        top_beaters = build_list(beat_rates)
        top_missers = build_list(miss_rates)
    else:
        top_beaters, top_missers = [], []

    _cache = {
        "totals": {
            "n_earnings": len(df),
            "beat_rate": totals.get("beat", 0),
            "meet_rate": totals.get("meet", 0),
            "miss_rate": totals.get("miss", 0),
        },
        "yearly_rates": yearly_list,
        "top_beaters": top_beaters,
        "top_missers": top_missers,
    }
    return _cache


@router.get("/sector")
async def get_sector():
    return JSONResponse(content=_build_results())
