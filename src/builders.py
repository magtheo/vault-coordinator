"""Live builders: which agent sessions are on each workstream's projects.

Reads the local agent runtime's worktree listing (command from the untracked
config). Coordination level only: agent kind, task and workspace titles, linked pull
request, state and age. The listing also carries prompts and messages; those
fields are never copied.
"""
from __future__ import annotations

import json
import time

from src import overview as ov

# A finished session stays listed this long.
RECENT_DONE_S = 24 * 3600
# "working" with no activity for longer than this is shown as idle.
ACTIVE_S = 30 * 60


def _task(agent: dict) -> str | None:
    """The session's task title; never its prompt or messages."""
    for field in ("taskTitle", "displayName", "conversationName"):
        lines = str(agent.get(field) or "").strip().splitlines()
        if lines:
            return lines[0][:120]
    return None


def _phase(state: str, age: int | None) -> str:
    if state == "done":
        return "done"
    if age is None or age > ACTIVE_S:
        return "idle"
    return "active" if state == "working" else "waiting"


def _repos(ws: dict) -> set[str]:
    names = ws.get("runtime_repos") or [r.split("/")[-1] for r in ws.get("repos", [])]
    return {n.lower() for n in names}


def join_sessions(workstreams: list[dict], listing: dict, now: float) -> dict:
    """Runtime listing → sessions per workstream, newest activity first."""
    result = listing.get("result", listing)
    streams: dict[str, list[dict]] = {w["id"]: [] for w in workstreams}
    elsewhere = 0
    for tree in result.get("worktrees", []):
        repo = str(tree.get("repo") or "")
        owners = [w["id"] for w in workstreams if repo.lower() in _repos(w)]
        for agent in tree.get("agents") or []:
            state = str(agent.get("state") or "unknown")
            updated = agent.get("updatedAt")
            age = max(0, int(now - updated / 1000)) if updated is not None else None
            if state == "done" and (age is None or age > RECENT_DONE_S):
                continue
            if not owners:
                elsewhere += state != "done"
                continue
            for owner in owners:
                streams[owner].append({
                    "agent": str(agent.get("agentType") or "agent"),
                    "workspace": str(tree.get("displayName") or tree.get("branch") or repo),
                    "repo": repo, "state": state, "age_s": age,
                    "task": _task(agent), "phase": _phase(state, age),
                    "pr": (tree.get("linkedPR") or {}).get("number"),
                })
    for sessions in streams.values():
        rank = ("active", "waiting", "idle", "done")
        sessions.sort(key=lambda s: (rank.index(s["phase"]), s["age_s"] or 0))
    return {"workstreams": streams, "elsewhere_active": elsewhere,
            "truncated": bool(result.get("truncated"))}


async def load_builders() -> dict:
    settings = ov.load_settings()
    command = (settings.get("runtime") or {}).get("command")
    out = {"configured": bool(command), "ok": False, "error": None,
           "workstreams": {}, "elsewhere_active": 0, "truncated": False}
    if command:
        try:
            raw = await ov.run_command(list(command), ov.READ_TIMEOUT_S, "runtime")
            listing = json.loads(raw)
            if listing.get("ok") is False:
                raise ov.GhError("the runtime reported an error")
            out.update(join_sessions(settings.get("workstreams", []), listing, time.time()), ok=True)
        except (ov.GhError, ValueError, TypeError, AttributeError) as exc:
            out["error"] = str(exc)[:300]
    out["as_of"] = ov.now_iso()
    return out
