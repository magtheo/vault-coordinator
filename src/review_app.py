"""Standalone review server: the page and its API, nothing else.

No database, scheduler or coordinator config — only the local ``gh`` CLI, the
local model gateway and the untracked review config. Run through
``scripts/review-preview.sh`` (binds 127.0.0.1).
"""
from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from src.review_service import ConfigError
from src.routers import review

DIST = Path(__file__).parent.parent / "frontend" / "dist-review"

app = FastAPI(title="Vault Coordinator — review", docs_url=None, redoc_url=None, openapi_url=None)
_EXTRA_HOSTS = [h for h in os.environ.get("VC_REVIEW_EXTRA_HOSTS", "").split(",") if h]
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", *_EXTRA_HOSTS])
app.include_router(review.router, prefix="/api")


@app.exception_handler(ConfigError)
async def config_error(request, exc):
    return JSONResponse({"detail": str(exc)}, status_code=503)


if DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(DIST / "assets")), name="assets")

    @app.get("/{path:path}")
    async def page(path: str):
        if path.startswith("api/"):
            raise HTTPException(404, "not found")
        return FileResponse(DIST / "review.html")
