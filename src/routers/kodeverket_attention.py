"""Opt-in read-only Q-54 pilot. The queue citation is not approval."""
from __future__ import annotations

import asyncio
import os
import re
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from src.auth import get_principal

router = APIRouter()
_CHECKPOINT = "/repos/magtheo/dev-blueprint/contents/checkpoints/kodeverket.md"
_PR = "/repos/magtheo/platform-core/pulls/416"
_SOURCE_LINK = "https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/kodeverket.md#owner-queue"
_PR_LINK = "https://github.com/magtheo/platform-core/pull/416"
_REPO_URL = "https://api.github.com/repos/magtheo/platform-core"


def queue_entry(checkpoint: str) -> tuple[str | None, str | None]:
    """Return only the Q-54 decision and evidence citation, not later prose."""
    queue = re.findall(r"(?ms)^## Owner queue[ \t]*\r?\n(.*?)(?=^## |\Z)", checkpoint)
    if len(queue) != 1:
        return None, None
    entries = re.findall(r"(?ms)^(### Q-54[ \t].*?)(?=^### |\Z)", queue[0])
    if len(entries) != 1 or f"[PR #416]({_PR_LINK})" not in entries[0].splitlines()[0]:
        return None, None
    revisions = re.findall(r"\ball checks green at ([0-9a-f]{8,40})\.", entries[0], re.IGNORECASE)
    question = re.search(r"(?m)^(Merge PR #416 on [^\r\n?]{1,220}\?)", entries[0])
    return (revisions[0].lower() if len(revisions) == 1 else None,
            question[1] if question else None)


def observed_head(pr: dict) -> str | None:
    head = pr.get("head")
    base = pr.get("base")
    repo = base.get("repo") if isinstance(base, dict) else None
    sha = head.get("sha") if isinstance(head, dict) else None
    if (
        pr.get("number") != 416
        or pr.get("state") != "open"
        or not isinstance(repo, dict)
        or repo.get("url") != _REPO_URL
        or not isinstance(sha, str)
        or not re.fullmatch(r"[0-9a-f]{40}", sha, re.IGNORECASE)
    ):
        return None
    return sha.lower()


async def _read_sources(client: httpx.AsyncClient) -> tuple[str | None, str | None, str | None]:
    async def read(path: str, raw: bool = False) -> httpx.Response | None:
        try:
            response = await client.get(
                path,
                params={"ref": "state"} if raw else None,
                headers={"Accept": "application/vnd.github.raw+json"} if raw else None,
            )
            response.raise_for_status()
            return response
        except httpx.HTTPError:
            return None

    checkpoint, pr = await asyncio.gather(read(_CHECKPOINT, raw=True), read(_PR))
    cited, question = queue_entry(checkpoint.text) if checkpoint is not None else (None, None)
    try:
        result = pr.json() if pr is not None else None
    except ValueError:
        result = None
    observed = observed_head(result) if isinstance(result, dict) else None
    return cited, question, observed


@router.get("/pilots/kodeverket-attention")
async def kodeverket_attention(request: Request) -> JSONResponse:
    headers = {"Cache-Control": "no-store"}
    principal = get_principal(request)
    if not principal or principal.get("type") != "admin":
        return JSONResponse({"detail": "Admin access required"}, 403, headers=headers)
    token = os.environ.get("VAULT_KODEVERKET_READ_TOKEN")
    if not token:
        return JSONResponse({"status": "disabled"}, headers=headers)

    async with httpx.AsyncClient(
        base_url="https://api.github.com",
        timeout=4.0,
        follow_redirects=False,
        headers={"Authorization": f"Bearer {token}", "Cache-Control": "no-cache"},
    ) as client:
        try:
            cited, question, observed = await asyncio.wait_for(_read_sources(client), 6)
        except asyncio.TimeoutError:
            cited, question, observed = None, None
    status = "unknown"
    if cited and question and observed:
        status = "matches" if observed.startswith(cited) else "changed"
    return JSONResponse(
        {
            "status": status,
            "confirmed_actionable": int(status == "matches"),
            "cited_sha": cited,
            "recorded_question": question,
            "observed_sha": observed,
            "checked_at": datetime.now(timezone.utc).isoformat(),
            "checkpoint_url": _SOURCE_LINK,
            "pr_url": _PR_LINK,
        },
        headers=headers,
    )
