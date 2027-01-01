"""Overview as controller (M0): live GitHub records → view model, plus one
write path (a decision comment).

Everything goes through the local ``gh`` CLI, which owns authentication; no
token is read or handled here. Nothing is cached: each call reads the live
record or reports it unreachable. The only write is ``gh issue comment``.
"""
from __future__ import annotations

import asyncio
import json
import os
import re
import tempfile
from datetime import datetime, timezone
from pathlib import Path

READ_TIMEOUT_S = 5.0
POST_TIMEOUT_S = 30.0

TEMPLATES = ("Approve", "Request changes", "Reject")
MARKER = "<!-- vc-decision -->"
MAX_BODY_CHARS = 20_000

_ISSUE_FIELDS = "number,title,state,url,updatedAt,body,comments"
_PR_FIELDS = "number,title,state,url,updatedAt,mergedAt"
_TARGET_RE = re.compile(
    r"^(?:([A-Za-z0-9][A-Za-z0-9-]*)/)?([A-Za-z0-9_][A-Za-z0-9._-]*)#([1-9]\d{0,8})$"
)


class ConfigError(RuntimeError):
    pass


def load_settings() -> dict:
    """What the page shows: repos, issue numbers and labels.

    Kept out of the repository (it may describe private projects). See
    overview.example.json.
    """
    override = os.environ.get("VC_OVERVIEW_CONFIG")
    paths = [Path(override)] if override else [
        Path(__file__).resolve().parent.parent / "overview.local.json",
        Path.home() / ".config" / "vault-coordinator" / "overview.json",
    ]
    for path in paths:
        if path.is_file():
            try:
                return json.loads(path.read_text(encoding="utf-8"))
            except ValueError as exc:
                raise ConfigError(f"{path} is not valid JSON: {exc}") from exc
    raise ConfigError(
        f"no overview config: copy overview.example.json to {paths[-1]} and edit it"
    )


class GhError(RuntimeError):
    pass
    pass


class GhTimeout(GhError):
    pass


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


async def run_command(argv: list[str], timeout: float, name: str) -> str:
    env = {**os.environ, "GH_PROMPT_DISABLED": "1"}
    try:
        proc = await asyncio.create_subprocess_exec(
            *argv,
            stdin=asyncio.subprocess.DEVNULL,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            env=env,
        )
    except OSError as exc:
        raise GhError(f"cannot run {name}: {exc}") from exc
    try:
        out, err = await asyncio.wait_for(proc.communicate(), timeout)
    except asyncio.TimeoutError:
        proc.kill()
        await proc.wait()
        raise GhTimeout(f"{name} timed out after {timeout:g} s")
    if proc.returncode != 0:
        raise GhError(err.decode(errors="replace").strip()[:300] or f"{name} failed")
    return out.decode(errors="replace")


async def run_gh(args: list[str], timeout: float = READ_TIMEOUT_S) -> str:
    return await run_command(["gh", *args], timeout, "gh")


async def read_gh(args: list[str]) -> str:
    """A read, retried once: GitHub is occasionally slow or returns a 5xx.
    Never used for the comment post, which must not be repeated."""
    try:
        return await run_gh(args)
    except GhError:
        return await run_gh(args)


def read_error(exc: Exception) -> str:
    """One line a person can act on."""
    if isinstance(exc, GhTimeout):
        return f"GitHub timed out after {READ_TIMEOUT_S:g} s (tried twice)"
    lines = str(exc).strip().splitlines()
    return f"GitHub could not be read (tried twice): {lines[0][:160] if lines else 'no detail'}"


async def fetch_record(kind: str, repo: str, number: int) -> dict:
    """One live record. Never raises: failure is a value the page renders."""
    fields = _PR_FIELDS if kind == "pr" else _ISSUE_FIELDS
    path = "pull" if kind == "pr" else "issues"
    rec = {
        "repo": repo,
        "number": number,
        "url": f"https://github.com/{repo}/{path}/{number}",
    }
    try:
        raw = await read_gh([kind, "view", str(number), "-R", repo, "--json", fields])
        rec.update(ok=True, data=json.loads(raw))
    except (GhError, ValueError) as exc:
        rec.update(ok=False, data=None, error=read_error(exc))
    rec["fetched_at"] = now_iso()
    return rec


async def gh_login() -> str:
    login = (await run_gh(["api", "user", "--jq", ".login"])).strip()
    if not login:
        raise GhError("gh returned no login")
    return login


# ── Pure record parsing ────────────────────────────────────────────────

def _time(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def plain(text: str) -> str:
    """Markdown emphasis/links/heading markers stripped for one-line display."""
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[*`]|^\s*[#>\-]+\s*", "", text)
    return text.strip()


def headline(body: str) -> str:
    for line in body.splitlines():
        if plain(line) and not line.lstrip().startswith("<!--"):
            return plain(line)
    return ""


def _comment(c: dict) -> dict:
    return {
        "author": (c.get("author") or {}).get("login") or "unknown",
        "at": c["createdAt"],
        "url": c["url"],
        "headline": headline(c.get("body", ""))[:200],
    }


def find_owner_approval(comments: list[dict]) -> dict | None:
    """Latest comment whose headline records an owner approval."""
    for c in reversed(comments):
        if re.search(r"\bowner\b[^.]*\bapproval\b", headline(c.get("body", "")), re.I):
            return c
    return None


def is_owner_decision(body: str) -> bool:
    return MARKER in body or bool(
        re.search(r"\bowner(?:'s)? (?:approval|decision|ruling|answers)\b|\bowner ruling\b",
                  headline(body), re.I)
    )


def find_line(body: str, pattern: str) -> str | None:
    for line in body.splitlines():
        if re.search(pattern, line, re.I):
            return plain(line)
    return None


def cycle_goal(body: str) -> str | None:
    """First clause of the paragraph under the '### Goal' heading."""
    m = re.search(r"^#+\s*Goal\s*\n+(.+)$", body or "", re.M)
    if not m:
        return None
    return plain(re.split(r"[:.](?:\s|$)", m.group(1), maxsplit=1)[0]) or None


def batch_ready(comments: list[dict]) -> list[dict]:
    out = []
    for c in comments:
        if re.match(r"Batch \d+ ready\b", headline(c.get("body", ""))):
            out.append(_comment(c))
    return out


def stage2_acceptances(comments: list[dict]) -> list[dict]:
    """Comments whose headline records a stage-2 acceptance.

    'Batch N ready for stage-2 review' and 'no stage-2 acceptance' are not
    acceptances.
    """
    out = []
    for c in comments:
        line = headline(c.get("body", ""))
        if re.search(r"\b(stage[- ]2 accept|acceptance recorded|owner accept)", line, re.I) \
                and not re.search(r"\b(no|not|ready|await\w*)\b", line, re.I):
            out.append(_comment(c))
    return out


def ack_state(comments: list[dict], decided_at: str, decider: str) -> dict:
    """'responded' once any *other* author comments after the decision.

    Later comments from the decider's own account are counted but never
    treated as a response.
    """
    since = _time(decided_at)
    later = sorted(
        (c for c in comments if _time(c["createdAt"]) > since),
        key=lambda c: _time(c["createdAt"]),
    )
    same = 0
    for c in later:
        info = _comment(c)
        if info["author"].lower() != decider.lower():
            return {"state": "responded", "author": info["author"], "at": info["at"],
                    "url": info["url"], "same_account_later": same}
        same += 1
    return {"state": "waiting", "same_account_later": same}


def last_owner_decision(rec: dict) -> dict:
    out = {k: rec[k] for k in ("repo", "number", "url", "ok", "fetched_at")}
    out.update(decision=None, ack=None)
    if not rec["ok"]:
        return out
    comments = rec["data"]["comments"]
    for c in reversed(comments):
        if is_owner_decision(c.get("body", "")):
            info = _comment(c)
            out["decision"] = info
            out["ack"] = ack_state(comments, info["at"], info["author"])
            break
    return out


# Images linked from the review issue: only its repo and the configured folder.
def _board_path(board_dir: str) -> str:
    return re.escape(board_dir) + r"/[A-Za-z0-9_-]+\.png"


def board_links(comments: list[dict], repo: str, board_dir: str) -> list[dict]:
    pattern = (rf"https://github\.com/{re.escape(repo)}/blob/"
               rf"([A-Za-z0-9_-][A-Za-z0-9._-]*)/({_board_path(board_dir)})")
    found = {}
    for c in comments:
        for m in re.finditer(pattern, c.get("body", "")):
            found[m.group(0)] = {
                "url": m.group(0), "ref": m.group(1), "path": m.group(2),
                "name": m.group(2).rsplit("/", 1)[1].removesuffix(".png"),
            }
    return list(found.values())


async def load_board(ref: str, path: str) -> str:
    """One private image (≤1 MB) as base64, read through gh."""
    settings = load_settings()
    repo = settings["records"]["review"][1]
    if not re.fullmatch(_board_path(settings["review"]["board_dir"]), path) \
            or not re.fullmatch(r"[A-Za-z0-9._-]+", ref):
        raise ValueError("not a review image")
    content = "".join((await read_gh(
        ["api", f"repos/{repo}/contents/{path}?ref={ref}", "--jq", ".content"])).split())
    if not content:
        raise GhError("image too large to preview")
    return content


# ── Tracked issues ──────────────────────────────────────────────────

def tracked_item(rec: dict) -> dict:
    item = {"source": _source(rec), "title": None, "state": None, "latest_at": None}
    if rec["ok"]:
        data = rec["data"]
        item.update(
            title=data["title"],
            state=data["state"].lower(),
            latest_at=max((c["createdAt"] for c in data["comments"]), key=_time, default=None),
        )
    return item


async def load_tracking() -> list[dict]:
    tracking = load_settings()["tracking"]
    records = await asyncio.gather(
        *(fetch_record("issue", tracking["repo"], n) for n in tracking["issues"]))
    return [tracked_item(r) for r in records]


# ── View model ─────────────────────────────────────────────────────────

def _source(rec: dict) -> dict:
    prefix = "PR " if "/pull/" in rec["url"] else ""
    return {
        "label": f"{prefix}#{rec['number']}",
        "url": rec["url"],
        "ok": rec["ok"],
        "as_of": rec["fetched_at"],
    }


def _pr_row(title: str, rec: dict, evidence: list[dict] | None = None) -> dict:
    row = {"title": title, "source": _source(rec), "status": "unknown", "sub": None,
           "when_label": None, "when": None, "evidence": []}
    if rec["ok"]:
        pr = rec["data"]
        row["sub"] = pr["title"]
        if pr["state"] == "MERGED":
            row.update(status="done", when_label="merged", when=pr["mergedAt"])
        elif pr["state"] == "OPEN":
            row.update(status="doing", when_label="open · updated", when=pr["updatedAt"])
        else:
            row.update(status="todo", when_label="closed unmerged", when=pr["updatedAt"])
    for ev in evidence or []:
        item = _source(ev)
        item["state"] = ev["data"]["state"].lower() if ev["ok"] else None
        row["evidence"].append(item)
    return row


def _plan_row(title: str, sub: str, when_label: str, rec: dict) -> dict:
    return {"title": title, "sub": sub, "source": _source(rec),
            "status": "todo" if rec["ok"] else "unknown",
            "when_label": when_label if rec["ok"] else None, "when": None, "evidence": []}


def build_rows(settings: dict, r: dict[str, dict]) -> list[dict]:
    """The project's done / doing / next rows, shared by every page."""
    return [
        _plan_row(row["title"], row["sub"], row["planned"], r[row["record"]])
        if "planned" in row else
        _pr_row(row["title"], r[row["record"]], [r[k] for k in row.get("evidence", [])])
        for row in settings.get("rows", [])
    ]


def build_overview(settings: dict, r: dict[str, dict]) -> dict:
    """Settings + one record per settings["records"] key → page model."""
    i40, i50, f35 = r["cycle"], r["design"], r["review"]

    cycle = {"source": _source(i40), "approved_at": None, "approval_url": None, "goal": None}
    if i40["ok"]:
        # Status comes from the approval comment, never the (stale) title.
        approval = find_owner_approval(i40["data"]["comments"])
        if approval:
            cycle.update(approved_at=approval["createdAt"], approval_url=approval["url"])
        cycle["goal"] = cycle_goal(i40["data"]["body"])

    rows = build_rows(settings, r)

    review = {"source": _source(f35), "state": None, "batches": [], "latest": None,
             "acceptances": [], "boards": []}
    if f35["ok"]:
        comments = f35["data"]["comments"]
        review.update(
            state=f35["data"]["state"].lower(),
            batches=batch_ready(comments),
            latest=_comment(comments[-1]) if comments else None,
            acceptances=stage2_acceptances(comments),
            boards=board_links(comments, f35["repo"], settings["review"]["board_dir"]),
        )

    design = {"source": _source(i50), "approved_at": None, "approval_url": None,
              "approved": None, "limit": None, "boundary": None}
    if i50["ok"]:
        approval = find_owner_approval(i50["data"]["comments"])
        if approval:
            body = approval["body"]
            design.update(
                approved_at=approval["createdAt"],
                approval_url=approval["url"],
                approved=find_line(body, r"^\s*The owner approved:"),
                limit=find_line(body, r"approves design direction only"),
                boundary=find_line(body, r"scope boundary"),
            )

    return {
        "generated_at": now_iso(),
        "cycle": cycle,
        "rows": rows,
        "review": review,
        "design": design,
        "later": {"source": _source(r["later"])},
        "decisions": [last_owner_decision(rec) for rec in (i50, i40, r["later"], f35)],
    }


async def load_overview() -> dict:
    settings = load_settings()
    # The page model indexes fixed record keys; a config missing any of
    # them must name them here (a readable ConfigError → 503) instead of
    # KeyError-ing mid-build — the project view calls this path, so the
    # dashboard would render while the drill-down failed.
    missing = [k for k in ("cycle", "design", "review", "later")
               if k not in settings.get("records", {})]
    if missing:
        raise ConfigError(
            "records is missing " + ", ".join(missing)
            + " — add them under records in the overview config (see overview.example.json)"
        )
    wanted = settings["records"]
    records = await asyncio.gather(*(fetch_record(*spec) for spec in wanted.values()))
    return build_overview(settings, dict(zip(wanted, records)))


async def load_ack(repo: str, number: int, comment_url: str, login: str) -> dict:
    rec = await fetch_record("issue", repo, number)
    out = {"ok": False, "fetched_at": rec["fetched_at"], "ack": None, "error": rec.get("error")}
    if not rec["ok"]:
        return out
    comments = rec["data"]["comments"]
    mine = next((c for c in comments if c["url"] == comment_url), None)
    if mine is None:
        out["error"] = "the posted comment is no longer on the record"
        return out
    out.update(ok=True, ack=ack_state(comments, mine["createdAt"], login))
    return out


# ── The one write path ─────────────────────────────────────────────────

def parse_target(value: str) -> tuple[str, int]:
    """'repo#n' or 'owner/repo#n' → ('owner/repo', n)."""
    m = _TARGET_RE.match(value.strip())
    if not m:
        raise ValueError("target must look like repo#number or owner/repo#number")
    owner, name, number = m.groups()
    if not owner:
        owner = load_settings()["default_owner"]
    return f"{owner}/{name}", int(number)


def compose_body(template: str | None, text: str) -> str:
    text = (text or "").strip()
    if template and template not in TEMPLATES:
        raise ValueError("unknown template")
    if template == "Approve" and not text:
        raise ValueError("say what you are approving: an approval needs text")
    if not template and not text:
        raise ValueError("choose a template or write something")
    parts = [f"**Owner decision: {template}**" if template else "", text, MARKER]
    body = "\n\n".join(p for p in parts if p)
    if len(body) > MAX_BODY_CHARS:
        raise ValueError("comment is too long")
    return body


async def post_comment(repo: str, number: int, body: str) -> str:
    """Post one issue comment; returns its URL. Comments only."""
    with tempfile.NamedTemporaryFile("w", suffix=".md", encoding="utf-8") as fh:
        fh.write(body)
        fh.flush()
        out = await run_gh(
            ["issue", "comment", str(number), "-R", repo, "--body-file", fh.name],
            timeout=POST_TIMEOUT_S,
        )
    url = next((w for w in out.split() if w.startswith("https://github.com/")), None)
    if not url:
        raise GhError("gh reported success but printed no comment URL")
    return url
