"""Standalone overview server: the page and its API, nothing else.

No config file, database, scheduler or upstream services — only the local
``gh`` CLI. Run through ``scripts/overview.sh`` (binds 127.0.0.1).
"""
from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from src.overview import ConfigError
from src.routers import overview

DIST = Path(__file__).parent.parent / "frontend" / "dist"

app = FastAPI(title="Vault Coordinator — overview")
app.include_router(overview.router, prefix="/api")


@app.exception_handler(ConfigError)
async def config_error(request, exc):
    return JSONResponse({"detail": str(exc)}, status_code=503)


if DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(DIST / "assets")), name="assets")

    @app.get("/")
    async def root():
        return RedirectResponse("/overview")

    @app.get("/{path:path}")
    async def page(path: str):
        file = (DIST / path).resolve()
        if path and file.is_file() and file.is_relative_to(DIST.resolve()):
            return FileResponse(file)
        return FileResponse(DIST / "index.html")
