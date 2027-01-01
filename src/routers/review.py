"""/api/review — one review route: live records, advisor chat, gated decision.

Receipt limitation (INV5/F6, owner waiver): the gh credential is shared on
this host, so a receipt means the decision is on the record against other
GitHub accounts — under the shared credential, the owner verifies the
thread. See RECEIPT_CONTRACT in src/review_service.py; signed receipts are
deferred to the service-identity work (Q6).
"""
from __future__ import annotations

import time
from typing import Literal

import httpx
import ipaddress
import os
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field, StrictBool

from src import llm, review_service as rs
from src.auth import is_admin

LOOPBACK = {"127.0.0.1", "localhost", "::1"}
TAILNET = ipaddress.ip_network("100.64.0.0/10")  # Tailscale's CGNAT range: only tailnet members
TRUSTED_NAMES = {h for h in os.environ.get("VC_REVIEW_EXTRA_HOSTS", "").split(",") if h}
MAX_CONTEXT_CHARS = 40_000


def local_or_admin(request: Request) -> None:
    """These routes act with the owner's gh login and local gateway.

    The coordinator's admin principal is enough; otherwise only requests
    from loopback or a tailnet member addressed to a loopback or trusted
    serve name are served (defeats DNS rebinding; trusted names come from
    the environment, so no machine-specific value enters the repo).
    """
    if is_admin(request):
        return
    client = request.client.host if request.client else ""
    try:
        tailnet_client = ipaddress.ip_address(client) in TAILNET
    except ValueError:
        tailnet_client = False
    if (client not in LOOPBACK and not tailnet_client) or request.url.hostname not in LOOPBACK | TRUSTED_NAMES:
        raise HTTPException(403, "local access or the coordinator token required")


def loopback_posting(request: Request) -> None:
    """The live post must not fire from a trusted serve name: judging and
    drafting may happen anywhere on the tailnet, posting only from the
    machine that owns the gh login (or with the coordinator token). The
    Host header is the client's to choose, so the peer address must be
    loopback too, and a request that came through a proxy (any forwarded
    header) is never loopback, whatever its Host."""
    if is_admin(request):
        return
    refused = HTTPException(403, "posting is loopback-only; open http://127.0.0.1:8656/ to post")
    if request.url.hostname not in LOOPBACK:
        raise refused
    peer = request.client.host if request.client else ""
    forwarded = any(h in request.headers for h in ("X-Forwarded-For", "X-Forwarded-Host"))
    if peer not in LOOPBACK or forwarded:
        raise refused


def own_page(request: Request) -> None:
    """A custom header forces a CORS preflight, so other sites cannot post."""
    if request.headers.get("X-VC-Review") != "1":
        raise HTTPException(403, "missing X-VC-Review header")


router = APIRouter(prefix="/review", dependencies=[Depends(local_or_admin)])


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12_000)


class Chat(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=40)
    context: str = Field(default="", max_length=MAX_CONTEXT_CHARS)


class Revision(BaseModel):
    id: str
    sha256: str


class Draft(BaseModel):
    target: str
    decision_type: str
    revisions: list[Revision] = Field(default_factory=list, max_length=12)
    text: str = ""
    advisor_quote: str = Field(default="", max_length=rs.MAX_QUOTE_CHARS)
    request_id: str = Field(default="", max_length=128)


class Confirm(BaseModel):
    token: str
    approved: StrictBool = False


@router.get("/data")
async def data() -> dict:
    return await rs.load_view()


@router.get("/board/{name}")
async def board(name: str) -> Response:
    try:
        png = await rs.load_board(name)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    except rs.GhError as exc:
        raise HTTPException(502, str(exc)[:200])
    return Response(png, media_type="image/png", headers={"Cache-Control": "private, max-age=60"})


@router.post("/advisor/chat", dependencies=[Depends(own_page)])
async def advisor_chat(chat: Chat) -> dict:
    settings = rs.load_settings()
    status = rs.advisor_status(settings)
    if not status["ready"]:
        raise HTTPException(503, "the advisor is not configured")
    cfg = settings["advisor"]
    context = chat.context.strip() or "(the owner shared no evidence)"
    config = llm.LlmConfig(
        base_url=cfg["base_url"], model=cfg["model"], api_key=cfg.get("api_key"),
        timeout_s=float(cfg.get("timeout_s", 150)),
        system_prompt=rs.ADVISOR_PROMPT,
    )
    started = time.monotonic()
    try:
        # The carried evidence is owner-supplied data, so it travels as a
        # labelled user message, and client turns are forced to user too: a
        # forged assistant role never rides to the model (N6, row 11). The
        # advisor's own earlier replies are labelled unverified (INV5/S3).
        reply = await llm.chat_completion(
            config,
            [{"role": "user", "content": f"{rs.EVIDENCE_HEADER}\n\n{context}"},
             *[{"role": "user",
                "content": m.content if m.role == "user"
                else f"{rs.EARLIER_REPLY_HEADER}\n\n{m.content}"}
               for m in chat.messages]])
    except (httpx.HTTPError, RuntimeError, ValueError) as exc:
        raise HTTPException(502, f"The advisor could not be reached; no reply was generated "
                                 f"({type(exc).__name__}: {str(exc)[:160]})")
    return {"reply": reply, "mode": "live", "model": status["model"], "label": status["label"],
            "elapsed_ms": int((time.monotonic() - started) * 1000)}


@router.post("/decision/preview", dependencies=[Depends(own_page)])
async def preview(draft: Draft) -> dict:
    try:
        return await rs.preview_decision(
            draft.target, draft.decision_type, [r.model_dump() for r in draft.revisions], draft.text,
            draft.advisor_quote, draft.request_id)
    except rs.DecisionError as exc:
        raise HTTPException(exc.status, str(exc))


@router.post("/decision/confirm", dependencies=[Depends(own_page), Depends(loopback_posting)])
async def confirm(body: Confirm) -> dict:
    try:
        return await rs.confirm_decision(body.token, body.approved)
    except rs.DecisionError as exc:
        raise HTTPException(exc.status, str(exc))
