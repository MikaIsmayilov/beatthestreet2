import warnings
import yfinance as yf
from fastapi import APIRouter
from fastapi.responses import JSONResponse

warnings.filterwarnings("ignore")
router = APIRouter()

TICKER_BAR = [
    "AAPL", "MSFT", "NVDA", "META", "TSLA",
    "AMZN", "JPM", "GOOG", "NFLX", "AMD",
]


@router.get("/quotes")
async def get_quotes(tickers: str | None = None):
    symbols = tickers.split(",") if tickers else TICKER_BAR
    symbols = [s.strip().upper() for s in symbols if s.strip()]

    results = []
    for sym in symbols:
        try:
            info = yf.Ticker(sym).fast_info
            price = getattr(info, "last_price", None)
            prev  = getattr(info, "previous_close", None)
            if price and prev and prev != 0:
                chg_pct = round((price - prev) / prev * 100, 2)
            else:
                chg_pct = None
            results.append({
                "ticker":  sym,
                "price":   round(float(price), 2) if price else None,
                "chg_pct": chg_pct,
            })
        except Exception:
            results.append({"ticker": sym, "price": None, "chg_pct": None})

    return JSONResponse(content={"quotes": results})
