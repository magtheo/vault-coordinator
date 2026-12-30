"""Operator dashboard: join live records into workstreams, tasks, planning,
build order and open questions.

Nothing here is stored. Every item keeps the link to the record it came from
and the time that record was read; a failed read is listed as a failure and
marks its workstream incomplete (unknown is never shown as zero).
"""
from __future__ import annotations

import asyncio
import json
import re

from src import overview as ov

LIST_LIMIT = 100
_LIST_FIELDS = {
    "pr": "number,title,state,url,updatedAt,mergedAt,isDraft,body",
    "issue": "number,title,state,url,updatedAt,body,comments",
}
_DRAFT_RE = re.compile(r"\bdraft\b|awaiting (?:owner )?approval", re.I)
_ASKS_RE = re.compile(r"awaiting (?:owner )?approval", re.I)
# Attribution written on the records themselves.
_BUILT_RE = re.compile(r"^(?:Implemented|Built) by:?\s+(.+)", re.I)
_DRAFTED_RE = re.compile(r"^(?:[-*]\s*)?Drafted by:?\s+(.+)", re.I)
# The name ends where the model id, runtime or a sentence begins.
_NAME_END_RE = re.compile(r"\s*\(|\s+under\s|\s+on the\s|,|;|\.(?:\s|$)")
_PHASE_RE = re.compile(r"^\*\*Phase (\w+)\s*[—–:-]\s*([^*\n]+?)\.?\*\*", re.M)


# ── Reads ──────────────────────────────────────────────────────────────

async def fetch_list(kind: str, repo: str, state: str = "open") -> dict:
    """One live list. Like fetch_record, failure is a value, never an exception."""
    rec = {"repo": repo, "kind": kind,
           "url": f"https://github.com/{repo}/{'pulls' if kind == 'pr' else 'issues'}"}
    try:
        raw = await ov.run_gh([kind, "list", "-R", repo, "--state", state,
                               "--limit", str(LIST_LIMIT), "--json", _LIST_FIELDS[kind]])
        rec.update(ok=True, data=json.loads(raw))
    except (ov.GhError, ValueError) as exc:
        rec.update(ok=False, data=[], error=str(exc))
    rec["fetched_at"] = ov.now_iso()
    return rec


def _wanted(settings: dict) -> dict[tuple, object]:
    """Every read the dashboard needs, deduplicated, as key → coroutine factory."""
    wanted: dict[tuple, object] = {}

    def record(kind, repo, number):
        wanted[("record", repo, number)] = lambda: ov.fetch_record(kind, repo, number)

    records = settings["records"]
    for ws in settings["workstreams"]:
        for repo in ws.get("repos", []):
            for kind in ("pr", "issue"):
                wanted[(kind, repo, "open")] = lambda k=kind, r=repo: fetch_list(k, r)
        keys = list(ws.get("reviews", [])) + [q["record"] for q in ws.get("queue", [])]
        if plan := ws.get("plan"):
            keys.append(plan["record"])
            repo = records[plan["record"]][1]
            wanted[("pr", repo, "all")] = lambda r=repo: fetch_list("pr", r, "all")
        for key in keys:
            record(*records[key])
    for target, _label in settings["targets"]:
        record("issue", *ov.parse_target(target))
    return wanted


async def load_dashboard() -> dict:
    settings = ov.load_settings()
    if not settings.get("workstreams"):
        raise ov.ConfigError("no workstreams declared: see overview.example.json")
    wanted = _wanted(settings)
    results = await asyncio.gather(*(make() for make in wanted.values()))
    return build_dashboard(settings, dict(zip(wanted, results)))


# ── Join ───────────────────────────────────────────────────────────────

def _short(repo: str) -> str:
    return repo.split("/")[-1]


def _item(ws: str | None, kind: str, title: str, source: dict, *, note: str = "",
          url: str | None = None, number: int | None = None, at: str | None = None) -> dict:
    repo = source["repo"]
    number = number if number is not None else source.get("number")
    label = f"{_short(repo)} #{number}" if number else f"{_short(repo)} list"
    return {"ws": ws, "kind": kind, "title": title, "note": note, "at": at,
            "url": url or source["url"], "label": label,
            "ok": source["ok"], "as_of": source["fetched_at"]}


def attribution(pattern: re.Pattern, *texts: str) -> str | None:
    for text in texts:
        for line in (text or "").splitlines():
            if found := pattern.search(ov.plain(line)):
                if name := _NAME_END_RE.split(found.group(1))[0].strip()[:60]:
                    return name
    return None


def plan_phases(body: str) -> list[tuple[str, str]]:
    """('2', title) for each '**Phase 2 — title.**' line of an approved plan."""
    return [(n, ov.plain(re.sub(r"\s*\([^)]*\)\s*$", "", title).rstrip(".")))
            for n, title in _PHASE_RE.findall(body or "")]


def _phase_state(prs: dict, pattern: str, n: str) -> tuple[str, dict | None]:
    """done / doing / todo / unknown, from the PR titles that name the phase."""
    if not prs["ok"]:
        return "unknown", None
    matcher = re.compile(pattern.replace("{n}", re.escape(n) + r"\b"), re.I)
    found = [p for p in prs["data"] if matcher.search(p["title"])]
    for state, word in (("OPEN", "doing"), ("MERGED", "done")):
        for pr in found:
            if pr["state"] == state:
                return word, pr
    return "todo", None


def _newest(items: list[dict]) -> list[dict]:
    return sorted(items, key=lambda i: i["at"] or "", reverse=True)


def build_dashboard(settings: dict, sources: dict[tuple, dict]) -> dict:
    records = settings["records"]
    attention, tasks, planning, build, questions, workstreams = [], [], [], [], [], []
    repo_ws: dict[str, str] = {}

    def source(key: str) -> dict:
        _, repo, number = records[key]
        return sources[("record", repo, number)]

    for ws in settings["workstreams"]:
        wid = ws["id"]
        used: list[dict] = []
        mine: list[dict] = []      # needs-you items
        recent: list[dict] = []
        state_bits: list[str] = []
        phases_open: list[str] = []
        open_prs = 0
        project_repos = list(ws.get("repos", []))
        built: list[dict] = []     # records naming who built them

        for repo in project_repos:
            repo_ws.setdefault(repo, wid)
            prs, issues = sources[("pr", repo, "open")], sources[("issue", repo, "open")]
            used += [prs, issues]
            for pr in prs["data"]:
                open_prs += 1
                if agent := attribution(_BUILT_RE, pr.get("body")):
                    built.append(_item(wid, "built", f"last built by {agent}", prs, url=pr["url"],
                                       number=pr["number"], at=pr["updatedAt"]))
                item = _item(wid, "pr", pr["title"], prs, url=pr["url"], number=pr["number"],
                             at=pr["updatedAt"],
                             note="draft pull request" if pr.get("isDraft") else "open pull request")
                tasks.append(item)
                recent.append({**item, "note": "pull request updated"})
            for issue in issues["data"]:
                head = f"{issue['title']}\n{(issue.get('body') or '')[:300]}"
                if not _DRAFT_RE.search(head):
                    continue
                approval = ov.find_owner_approval(issue["comments"])
                title = re.sub(r"\s*\((?:DRAFT|draft)[^)]*\)\s*$", "", issue["title"])
                status = "approved" if approval else "awaiting" if _ASKS_RE.search(head) else "draft"
                note = {"approved": "owner approval recorded",
                        "awaiting": "awaiting your approval",
                        "draft": "draft; no owner approval found"}[status]
                drafter = attribution(_DRAFTED_RE, issue.get("body"),
                                      *(c.get("body") for c in issue["comments"]))
                if drafter:
                    note += f" · drafted by {drafter}"
                item = _item(wid, "draft", title, issues, note=note,
                             url=approval["url"] if approval else issue["url"],
                             number=issue["number"],
                             at=approval["createdAt"] if approval else issue["updatedAt"])
                item["status"] = status
                planning.append(item)
                if status == "awaiting":
                    mine.append(item)

        if plan := ws.get("plan"):
            rec = source(plan["record"])
            all_prs = sources[("pr", rec["repo"], "all")]
            used += [rec, all_prs]
            if rec["ok"]:
                approval = ov.find_owner_approval(rec["data"]["comments"])
                if not approval:
                    state_bits.append("plan has no owner approval")
                for n, title in plan_phases(rec["data"]["body"]) if approval else []:
                    status, pr = _phase_state(all_prs, plan["phase_pr_pattern"], n)
                    label = f"Phase {n} — {title}"
                    if status != "done":
                        phases_open.append(label)
                    if status == "doing":
                        state_bits.append(f"Phase {n} in progress (PR #{pr['number']})")
                    elif status == "todo":
                        item = _item(wid, "phase", label, rec,
                                     note="approved, no pull request tracked")
                        build.append(item)
                        tasks.append({**item, "note": "approved, not started"})
                        questions.append({**item, "kind": "gap",
                                          "note": "planned phase with no pull request tracked"})
                    elif status == "unknown":
                        build.append(_item(wid, "phase", label, all_prs,
                                           note="progress unknown"))
                if all_prs["ok"]:
                    if len(all_prs["data"]) >= LIST_LIMIT:
                        questions.append(_item(wid, "gap", "Pull request history is truncated",
                                               all_prs, note="phase progress may be incomplete"))
                    for pr in all_prs["data"]:
                        if pr["state"] == "MERGED":
                            if agent := attribution(_BUILT_RE, pr.get("body")):
                                built.append(_item(wid, "built", f"last built by {agent}", all_prs,
                                                   url=pr["url"], number=pr["number"],
                                                   at=pr["mergedAt"]))
                            recent.append(_item(wid, "pr", pr["title"], all_prs, url=pr["url"],
                                                number=pr["number"], at=pr["mergedAt"],
                                                note="pull request merged"))

        for entry in ws.get("queue", []):
            rec = source(entry["record"])
            used.append(rec)
            title = entry.get("title") or (rec["data"]["title"] if rec["ok"] else "Queued item")
            build.append(_item(wid, "queued", title, rec, note="queued"))

        for key in ws.get("reviews", []):
            rec = source(key)
            used.append(rec)
            repo_ws.setdefault(rec["repo"], wid)
            if not rec["ok"]:
                continue
            comments = rec["data"]["comments"]
            batches = ov.batch_ready(comments)
            if not batches or ov.stage2_acceptances(comments):
                continue
            for batch in batches:
                tasks.append(_item(wid, "batch", batch["headline"].split(" (")[0], rec,
                                   url=batch["url"], at=batch["at"],
                                   note="awaiting your acceptance"))
            mine.append(_item(wid, "review", f"{len(batches)} asset batches await acceptance", rec,
                              at=batches[-1]["at"], note="no stage-2 acceptance comment"))

        for repo in project_repos:
            for kind, what, lost in (("pr", "Pull request", "tasks"), ("issue", "Issue", "drafts")):
                listing = sources[(kind, repo, "open")]
                if len(listing["data"]) >= LIST_LIMIT:
                    questions.append(_item(wid, "gap", f"{what} list is truncated", listing,
                                           note=f"{lost} may be missing"))

        attention += mine
        complete = all(s["ok"] for s in used)
        if open_prs:
            state_bits.append(f"{open_prs} open pull request{'s' if open_prs != 1 else ''}")
        if not complete:
            state_bits.append("some records unreachable")
        seen: set[str] = set()
        workstreams.append({
            "id": wid,
            "name": ws["name"],
            "focus": ws.get("focus") or phases_open,
            "state": " · ".join(state_bits) or "nothing open in the tracked records",
            "needs_you": len(mine),
            "complete": complete,
            "project": bool(ws.get("project")),
            "built": _newest(built)[0] if built else None,
            # At most three, newest first, one per record.
            "recent": [r for r in _newest(recent)
                       if not (r["url"] in seen or seen.add(r["url"]))][:3],
        })

    for target, _label in settings["targets"]:
        repo, number = ov.parse_target(target)
        card = ov.last_owner_decision(sources[("record", repo, number)])
        if card["decision"] and card["ack"]["state"] == "waiting":
            rec = sources[("record", repo, number)]
            questions.append(_item(repo_ws.get(repo), "waiting", card["decision"]["headline"], rec,
                                   url=card["decision"]["url"], at=card["decision"]["at"],
                                   note="your decision, no response from another account"))

    failures = [_item(None, "failure", "Record unreachable", s, note=s.get("error", ""))
                for s in sources.values() if not s["ok"]]
    order = {"awaiting": 0, "draft": 1, "approved": 2}
    return {
        "generated_at": ov.now_iso(),
        "complete": not failures,
        "failures": failures,
        "workstreams": workstreams,
        "attention": _newest(attention),
        # Waiting batches and unstarted phases first; pull requests newest first.
        "tasks": sorted(_newest(tasks), key=lambda i: ("batch", "phase", "pr").index(i["kind"])),
        "planning": sorted(_newest(planning), key=lambda i: order[i["status"]]),
        "build": build,          # config order, then plan order
        "questions": questions,
    }


def context_text(model: dict, refs: list[str]) -> str:
    """Exactly what an advisor would be given: the selected items, nothing else."""
    seen: set[tuple] = set()
    lines = []
    for section in ("attention", "tasks", "planning", "build", "questions"):
        for i in model[section]:
            key = (i["url"], i["title"])
            if i["url"] in refs and key not in seen:
                seen.add(key)
                stamp = "as of" if i["ok"] else "UNREACHABLE at"
                lines.append(f"- {i['title']} — {i['note']} [{i['label']}] {i['url']} "
                             f"({stamp} {i['as_of']})")
    return "\n".join(lines)
