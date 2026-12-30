"""Advisor seam: question → proposed action → owner confirmation.

No model is wired. There is no provider client in this repository, and
PROVIDERS is empty, so no code path can call a model. The seam exists so the
flow can be tested with a fake provider and wired later.

An advisor can only *propose*. A proposal becomes a comment solely through the
recorder's preview-and-confirm routes, driven by the owner.
"""
from __future__ import annotations

import re
from typing import Awaitable, Callable

from src import overview as ov

# name → async (model, question, context) -> {"answer": str, "proposals": [...]}
Provider = Callable[[str, str, str], Awaitable[dict]]
PROVIDERS: dict[str, Provider] = {}

MAX_QUESTION_CHARS = 4_000


class AdvisorUnavailable(RuntimeError):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


def status(settings: dict) -> dict:
    cfg = settings.get("advisor") or {}
    provider, model = cfg.get("provider") or "", cfg.get("model") or ""
    enabled = cfg.get("enabled") is True
    return {"enabled": enabled, "provider": provider, "model": model,
            "ready": enabled and bool(model) and provider in PROVIDERS}


def checked_proposals(raw: list, context: str) -> list[dict]:
    """Keep only well-formed proposals aimed at a record that was shared."""
    out = []
    for p in raw or []:
        try:
            repo, number = ov.parse_target(p["target"])
            template, text = p.get("template"), p.get("text", "")
            ov.compose_body(template, text)
        except (KeyError, TypeError, ValueError, AttributeError):
            continue
        shared = rf"https://github\.com/{repo}/(?:issues|pull)/{number}(?!\d)"
        if re.search(shared, context):
            out.append({"target": f"{repo}#{number}", "template": template, "text": text,
                        "why": str(p.get("why", ""))[:500]})
    return out


async def ask(settings: dict, question: str, context: str) -> dict:
    state = status(settings)
    if not state["enabled"]:
        raise AdvisorUnavailable(409, "the advisor is disabled")
    if not state["ready"]:
        raise AdvisorUnavailable(501, "no model is wired for this provider")
    question = question.strip()
    if not question or len(question) > MAX_QUESTION_CHARS:
        raise AdvisorUnavailable(422, "write a shorter, non-empty question")
    reply = await PROVIDERS[state["provider"]](state["model"], question, context)
    return {"answer": str(reply.get("answer", "")),
            "proposals": checked_proposals(reply.get("proposals"), context)}
