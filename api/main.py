"""
BeatTheStreet — FastAPI backend
Serves the React SPA from /static and exposes all ML + data endpoints under /api.
"""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from api.deps import get_artifacts, get_features_df
from api.routes import predict, chart, calendar, backtesting, sector, quotes


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Pre-load everything at startup so first requests aren't slow
    get_artifacts()
    get_features_df()
    sector._build_results()
    backtesting._build_results()
    yield


app = FastAPI(title="BeatTheStreet API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes
app.include_router(predict.router,     prefix="/api")
app.include_router(chart.router,       prefix="/api")
app.include_router(calendar.router,    prefix="/api")
app.include_router(backtesting.router, prefix="/api")
app.include_router(sector.router,      prefix="/api")
app.include_router(quotes.router,      prefix="/api")

# Serve React build — must come after API routes
STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static_build")
if os.path.isdir(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(STATIC_DIR, "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str):
        index = os.path.join(STATIC_DIR, "index.html")
        return FileResponse(index)
