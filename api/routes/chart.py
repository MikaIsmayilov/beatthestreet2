import warnings
import yfinance as yf
import pandas as pd
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse

warnings.filterwarnings("ignore")
router = APIRouter()

VALID_PERIODS   = {"1d", "5d", "1mo", "3mo", "6mo", "ytd", "1y", "2y", "5y", "max"}
VALID_INTERVALS = {"1m", "2m", "5m", "15m", "30m", "60m", "90m", "1h", "1d", "5d", "1wk", "1mo"}


@router.get("/chart")
async def get_chart(ticker: str, period: str = "3mo", interval: str = "1d"):
    if period not in VALID_PERIODS:
        raise HTTPException(status_code=400, detail=f"Invalid period: {period}")
    if interval not in VALID_INTERVALS:
        raise HTTPException(status_code=400, detail=f"Invalid interval: {interval}")

    try:
        t = yf.Ticker(ticker.upper())
        hist = t.history(period=period, interval=interval)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    if hist is None or hist.empty:
        raise HTTPException(status_code=404, detail=f"No price data for {ticker}")

    hist = hist.reset_index()
    date_col = "Datetime" if "Datetime" in hist.columns else "Date"

    ohlcv = []
    for _, row in hist.iterrows():
        dt = row[date_col]
        if hasattr(dt, "tz_localize"):
            ts = int(dt.timestamp()) if hasattr(dt, "timestamp") else None
        else:
            ts = int(pd.Timestamp(dt).timestamp())

        ohlcv.append({
            "time": ts,
            "open":   round(float(row["Open"]),   4),
            "high":   round(float(row["High"]),   4),
            "low":    round(float(row["Low"]),    4),
            "close":  round(float(row["Close"]),  4),
            "volume": int(row["Volume"]) if not pd.isna(row["Volume"]) else 0,
        })

    info = t.info
    return JSONResponse(content={
        "ticker":   ticker.upper(),
        "period":   period,
        "interval": interval,
        "currency": info.get("currency", "USD"),
        "name":     info.get("shortName", ticker.upper()),
        "ohlcv":    ohlcv,
    })
