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
        raw = await ov.read_gh([kind, "list", "-R", repo, "--state", state,
                                "--limit", str(LIST_LIMIT), "--json", _LIST_FIELDS[kind]])
        rec.update(ok=True, data=json.loads(raw))
    except (ov.GhError, ValueError) as exc:
        rec.update(ok=False, data=[], error=ov.read_error(exc))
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
        if ws.get("project"):
            for row in settings.get("rows", []):
                keys += [row["record"], *row.get("evidence", [])]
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


def _record_url(url: str) -> str:
    return url.split("#")[0]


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


# ── Drafts: what is being asked, what waits on it, is it still current ───

def recorded_approval(comments: list[dict]) -> dict | None:
    """An owner approval, or an 'Approval record' comment, by its headline."""
    if found := ov.find_owner_approval(comments):
        return found
    for c in reversed(comments):
        line = ov.headline(c.get("body", ""))
        if re.search(r"\bapproval record\b", line, re.I) \
                and not re.search(r"\b(no|not|await\w*|pending)\b", line, re.I):
            return c
    return None


# Sentences in which a record says what its approval holds up, best first.
_BLOCKS = [re.compile(p, re.I) for p in (
    r"\bso (?:PR|issue) #\d+ can\b",
    r"\bnothing\b.*\buntil\b|\bstarts? only on\b|\bnot\b.*\buntil\b.*\bapprov",
    r"\bauthori[sz]es no\b",
)]


def blocks_line(body: str) -> str | None:
    """Quoted from the record itself; None when it does not say."""
    text = re.sub(r"^\s*(?:>|[-*] |#+ .*$)\s*", "", body or "", flags=re.M)
    sentences = [ov.plain(s) for p in re.split(r"\n\s*\n", text)
                 for s in re.split(r"(?<=[.!?])[*_]*\s+", " ".join(p.split()))]
    for pattern in _BLOCKS:
        for sentence in sentences:
            if pattern.search(sentence):
                return sentence if len(sentence) <= 220 else sentence[:217].rstrip() + "…"
    return None


def superseded_by(title: str, cycle: int | None, pr_states: dict[int, str]) -> str | None:
    """Why a draft is no longer current, or None."""
    number = re.search(r"\bcycle[ -](\d+)\b", title, re.I)
    if cycle and number and int(number.group(1)) < cycle:
        return f"cycle {cycle} is approved and current"
    contract = re.search(r"\bcontract for PR #(\d+)", title, re.I)
    if contract and pr_states.get(int(contract.group(1))) in ("CLOSED", "MERGED"):
        state = pr_states[int(contract.group(1))].lower()
        return f"the pull request it covers (#{contract.group(1)}) is {state}"
    return None


def _latest_owner_word(comments: list[dict]) -> str:
    for c in reversed(comments):
        if ov.is_owner_decision(c.get("body", "")):
            line = ov.headline(c.get("body", ""))
            line = line if len(line) <= 100 else line[:99].rstrip() + "…"
            return f"Your last recorded word ({c['createdAt'][:10]}): “{line}” No approval is recorded."
    return ""


def _need(item: dict, ask: str, blocks: str | None, links: list | None = None) -> dict:
    return {**item, "ask": ask, "links": links or [],
            "blocks": blocks or "The record does not say what waits on this."}


def _newest(items: list[dict]) -> list[dict]:
    return sorted(items, key=lambda i: i["at"] or "", reverse=True)


def _row(status: str, title: str, *, sub: str | None = None, source: dict | None = None) -> dict:
    return {"status": status, "title": title, "sub": sub, "source": source,
            "when": None, "when_label": None, "evidence": []}


def build_dashboard(settings: dict, sources: dict[tuple, dict]) -> dict:
    records = settings["records"]
    attention, listed, workstreams = [], [], []
    repo_ws: dict[str, str] = {}

    def source(key: str) -> dict:
        _, repo, number = records[key]
        return sources[("record", repo, number)]

    for ws in settings["workstreams"]:
        wid = ws["id"]
        used: list[dict] = []
        mine: list[dict] = []      # needs-you items
        now: list[dict] = []
        later_rows: list[str] = []
        nexts: list[dict] = []
        state_bits: list[str] = []
        open_prs = 0
        cycle = None
        pr_states: dict[int, str] = {}
        project_repos = list(ws.get("repos", []))
        rows = settings.get("rows", []) if ws.get("project") else []
        built: list[dict] = []     # records naming who built them

        plan = ws.get("plan")
        if plan:
            rec = source(plan["record"])
            all_prs = sources[("pr", rec["repo"], "all")]
            used += [rec, all_prs]
            pr_states = {p["number"]: p["state"] for p in all_prs["data"]}
            approval = recorded_approval(rec["data"]["comments"]) if rec["ok"] else None
            number = re.search(r"cycle\D{0,3}(\d+)", plan["phase_pr_pattern"], re.I)
            if approval and number:
                cycle = int(number.group(1))
            if rec["ok"] and not approval:
                state_bits.append("plan has no owner approval")
            if all_prs["ok"]:
                if len(all_prs["data"]) >= LIST_LIMIT:
                    listed.append({**_item(wid, "gap", "Pull request history is truncated", all_prs,
                                           note="phase progress may be incomplete"), "group": "gap"})
                for pr in all_prs["data"]:
                    if pr["state"] == "MERGED" and (agent := attribution(_BUILT_RE, pr.get("body"))):
                        built.append(_item(wid, "built", f"last built by {agent}", all_prs,
                                           url=pr["url"], number=pr["number"], at=pr["mergedAt"]))
            # The project's own rows name the phases; only without them do we.
            if approval and not rows:
                for n, title in plan_phases(rec["data"]["body"]):
                    status, pr = _phase_state(all_prs, plan["phase_pr_pattern"], n)
                    link = {"label": f"PR #{pr['number']}", "url": pr["url"]} if pr else \
                           {"label": f"#{rec['number']}", "url": rec["url"]}
                    row = _row(status, f"Phase {n} — {title}",
                               source={**link, "ok": all_prs["ok"], "as_of": all_prs["fetched_at"]},
                               sub=None if pr else "approved, no pull request tracked")
                    (nexts if status == "todo" else now).append(row)

        if rows:
            wanted = {k: source(k) for row in rows for k in [row["record"], *row.get("evidence", [])]}
            used += list(wanted.values())
            for row in ov.build_rows(settings, wanted):
                (nexts if row["status"] == "todo" else now).append(row)

        for focus in ws.get("focus", []) if not now else []:
            now.append(_row("focus", focus))

        for repo in project_repos:
            repo_ws.setdefault(repo, wid)
            prs, issues = sources[("pr", repo, "open")], sources[("issue", repo, "open")]
            used += [prs, issues]
            for pr in prs["data"]:
                open_prs += 1
                if agent := attribution(_BUILT_RE, pr.get("body")):
                    built.append(_item(wid, "built", f"last built by {agent}", prs, url=pr["url"],
                                       number=pr["number"], at=pr["updatedAt"]))
                listed.append({**_item(wid, "pr", pr["title"], prs, url=pr["url"],
                                       number=pr["number"], at=pr["updatedAt"],
                                       note="draft pull request" if pr.get("isDraft")
                                       else "open pull request"), "group": "open"})
            for issue in issues["data"]:
                body = issue.get("body") or ""
                head = f"{issue['title']}\n{body[:300]}"
                if not _DRAFT_RE.search(head):
                    continue
                approval = recorded_approval(issue["comments"])
                title = re.sub(r"\s*\((?:DRAFT|draft)[^)]*\)\s*$", "", issue["title"])
                old = superseded_by(title, cycle, pr_states)
                if old:
                    group, note = "superseded", f"superseded: {old}"
                elif approval:
                    group, note = "approved", "approval recorded"
                elif _ASKS_RE.search(head):
                    group, note = "awaiting", "awaiting your approval"
                else:
                    group, note = "draft", "draft; no approval found"
                drafter = attribution(_DRAFTED_RE, body, *(c.get("body") for c in issue["comments"]))
                if drafter:
                    note += f" · drafted by {drafter}"
                item = _item(wid, "draft", title, issues, note=note, number=issue["number"],
                             url=approval["url"] if approval else issue["url"],
                             at=approval["createdAt"] if approval else issue["updatedAt"])
                if group == "awaiting":
                    item["note"] = _latest_owner_word(issue["comments"])
                    mine.append(_need(item, "Approve, reject or ask for changes to this draft.",
                                      blocks_line(body)))
                else:
                    listed.append({**item, "group": group})

        for entry in ws.get("queue", []):
            rec = source(entry["record"])
            used.append(rec)
            title = entry.get("title") or (rec["data"]["title"] if rec["ok"] else "Queued item")
            link = {"label": f"#{rec['number']}", "url": rec["url"], "ok": rec["ok"],
                    "as_of": rec["fetched_at"]}
            if rows:
                later_rows.append(title)
            elif not any(_record_url(i["url"]) == rec["url"] for i in mine):
                nexts.append(_row("todo" if rec["ok"] else "unknown", title, source=link))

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
            lead = (settings.get("review") or {}).get("lead", "Review the delivered batches").rstrip(".")
            item = _item(wid, "review", lead, rec, at=batches[-1]["at"],
                         note="No stage-2 acceptance comment is recorded.")
            count = f"{len(batches)} batch{'es' if len(batches) != 1 else ''}"
            mine.append(_need(
                item, f"Look at the {count} marked ready, then accept or ask for changes.",
                blocks_line(rec["data"].get("body")),
                [{"title": b["headline"].split(" (")[0], "url": b["url"]} for b in batches]))

        for repo in project_repos:
            for kind, what, lost in (("pr", "Pull request", "tasks"), ("issue", "Issue", "drafts")):
                listing = sources[(kind, repo, "open")]
                if len(listing["data"]) >= LIST_LIMIT:
                    listed.append({**_item(wid, "gap", f"{what} list is truncated", listing,
                                           note=f"{lost} may be missing"), "group": "gap"})

        attention += _newest(mine)
        complete = all(s["ok"] for s in used)
        if open_prs:
            state_bits.append(f"{open_prs} open pull request{'s' if open_prs != 1 else ''}")
        if not complete:
            state_bits.append("some records unreachable")
        later = " ".join(filter(None, [
            settings.get("later_text") if rows else ws.get("later"),
            *(f"{t}." for t in later_rows)]))
        workstreams.append({
            "id": wid,
            "name": ws["name"],
            "purpose": ws.get("purpose") or "",
            "state": " · ".join(state_bits),
            "timeline": {"now": now, "next": nexts, "later": later or None},
            "needs_you": len(mine),
            "complete": complete,
            "project": bool(ws.get("project")),
            "built": _newest(built)[0] if built else None,
        })

    # One record, one place: needs-you, then the timeline, then the list.
    shown = {_record_url(i["url"]): i for i in attention}
    rows_by_url = {_record_url(r["source"]["url"]): r for w in workstreams
                   for part in ("now", "next") for r in w["timeline"][part] if r["source"]}
    records_out: list[dict] = []
    order = ("open", "draft", "approved", "waiting", "gap", "superseded")
    for item in sorted(_newest(listed), key=lambda i: order.index(i["group"])):
        key = _record_url(item["url"])
        if item["group"] == "gap":
            records_out.append(item)
        elif key not in shown and key not in rows_by_url:
            shown[key] = item
            records_out.append(item)

    for target, _label in settings["targets"]:
        repo, number = ov.parse_target(target)
        card = ov.last_owner_decision(sources[("record", repo, number)])
        if not (card["decision"] and card["ack"]["state"] == "waiting"):
            continue
        rec = sources[("record", repo, number)]
        key = _record_url(rec["url"])
        note = "your last decision has no reply from another account"
        if key in shown:
            shown[key]["note"] = " · ".join(filter(None, [shown[key]["note"], note]))
        elif key in rows_by_url:
            row = rows_by_url[key]
            row["sub"] = " · ".join(filter(None, [row["sub"], note]))
        else:
            item = {**_item(repo_ws.get(repo), "waiting", card["decision"]["headline"], rec,
                            url=card["decision"]["url"], at=card["decision"]["at"], note=note),
                    "group": "waiting"}
            shown[key] = item
            records_out.append(item)

    failures = [_failure(settings, key, s) for key, s in sources.items() if not s["ok"]]
    return {
        "generated_at": ov.now_iso(),
        "complete": not failures,
        "failures": failures,
        "workstreams": workstreams,
        "attention": attention,
        "records": records_out,
        "titles": _titles(sources),
    }


def _titles(sources: dict[tuple, dict]) -> dict[str, str]:
    """'owner/repo#n' → title, so the recorder can name what is being answered."""
    out = {}
    for key, s in sources.items():
        if not s["ok"]:
            continue
        for d in (s["data"] if isinstance(s["data"], list) else [s["data"]]):
            if d.get("number") and d.get("title"):
                out[f"{s['repo']}#{d['number']}"] = d["title"]
    return out


def _failure(settings: dict, key: tuple, s: dict) -> dict:
    """A failed read, naming the part of the page it leaves incomplete."""
    repo = s["repo"]
    owners = [w["name"] for w in settings["workstreams"]
              if repo in w.get("repos", [])
              or any(settings["records"][k][1] == repo for k in w.get("reviews", []))]
    where = " and ".join(owners) or "the decision records"
    if key[0] == "record":
        lost = f"anything read from {_short(repo)} #{key[2]}"
    elif key[0] == "issue":
        lost = f"drafts and approvals from {_short(repo)}"
    else:
        lost = f"pull requests from {_short(repo)}" + (" and phase progress" if key[2] == "all" else "")
    return _item(None, "failure", f"{where}: {lost} may be missing", s, note=s.get("error", ""))


def context_text(model: dict, refs: list[str]) -> str:
    """Exactly what an advisor would be given: the selected items, nothing else."""
    lines = []
    seen: set[str] = set()
    for i in [*model["attention"], *model["records"]]:
        if i["url"] in refs and i["url"] not in seen:
            seen.add(i["url"])
            stamp = "as of" if i["ok"] else "UNREACHABLE at"
            what = f"{i['ask']} {i['blocks']}" if "ask" in i else i["note"]
            lines.append(f"- {i['title']} — {what} [{i['label']}] {i['url']} "
                         f"({stamp} {i['as_of'][:16]}Z)")
    return "\n".join(lines)
