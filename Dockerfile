# ── Stage 1: Build React frontend ────────────────────────────────────────────
FROM node:20-alpine AS frontend-builder

WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build
# Output lands in /build/static_build (vite.config.ts: outDir: "../static_build")

# ── Stage 2: Python runtime ───────────────────────────────────────────────────
FROM python:3.11-slim

# LightGBM requires libgomp (OpenMP)
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*

# HuggingFace Spaces requires non-root user 1000
RUN useradd -m -u 1000 appuser

WORKDIR /app

# Install Python deps first (layer cache)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY src/       ./src/
COPY api/       ./api/
COPY models/    ./models/
COPY data/processed/ ./data/processed/

# Copy built React app from Stage 1
COPY --from=frontend-builder /build/static_build ./static_build

RUN chown -R appuser:appuser /app
USER appuser

EXPOSE 7860

CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "7860", "--workers", "1"]
