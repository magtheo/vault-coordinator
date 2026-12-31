"""Dashboard join and advisor seam, proven offline from recorded fixtures.

gh is replaced by a lookup into tests/fixtures/dashboard.json and spawning any
process from the Python side is forbidden, so nothing can reach GitHub.
"""
from __future__ import annotations

import asyncio
import copy
import json
import shutil
import subprocess
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from src import advisor, builders, dashboard, overview
from src.routers import overview as router_mod

ROOT = Path(__file__).parent.parent
FIXTURES = json.loads((ROOT / "tests" / "fixtures" / "dashboard.json").read_text())
HDR = {"X-VC-Overview": "1"}
PLAN_URL = "https://github.com/you/game/issues/2"


@pytest.fixture
def world(monkeypatch, tmp_path):
    """Settings on disk plus a fake gh. Mutate .gh / .settings per test."""
    class World:
        gh = copy.deepcopy(FIXTURES["gh"])
        settings = copy.deepcopy(FIXTURES["settings"])
        calls: list[list[str]] = []

        def save(self):
            (tmp_path / "overview.json").write_text(json.dumps(self.settings))

        def model(self):
            self.save()
            return asyncio.run(dashboard.load_dashboard())

    w = World()
    w.calls = []

    async def fake(args, timeout=overview.READ_TIMEOUT_S):
        w.calls.append(args)
        kind, verb = args[0], args[1]
        if verb == "list":
            key = f"{kind} list {args[args.index('-R') + 1]} {args[args.index('--state') + 1]}"
        else:
            assert verb == "view", f"the dashboard must only read, got {args}"
            key = f"{kind} view {args[args.index('-R') + 1]} {args[2]}"
        if key not in w.gh:
            raise overview.GhTimeout("gh timed out after 5 s")
        return json.dumps(w.gh[key])

    async def no_processes(*a, **k):
        raise AssertionError("offline test tried to spawn a process")

    monkeypatch.setattr(overview, "run_gh", fake)
    monkeypatch.setattr(asyncio, "create_subprocess_exec", no_processes)
    monkeypatch.setenv("VC_OVERVIEW_CONFIG", str(tmp_path / "overview.json"))
    w.save()
    return w


def titles(items):
    return [i["title"] for i in items]


def row_titles(ws, part):
    return [r["title"] for r in ws["timeline"][part]]


def everywhere(model):
    """Record URLs across needs-you, the timeline and the record list."""
    urls = [i["url"] for i in model["attention"] + model["records"] if i.get("group") != "gap"]
    urls += [r["source"]["url"] for w in model["workstreams"]
             for part in ("now", "next") for r in w["timeline"][part] if r["source"]]
    return [u.split("#")[0] for u in urls]


def test_every_section_joins_from_fixtures(world):
    m = world.model()
    game, system = m["workstreams"]
    assert m["complete"] and m["failures"] == []
    assert (game["needs_you"], system["needs_you"]) == (2, 0)
    assert [i["kind"] for i in m["attention"]] == ["review", "draft"]
    for need in m["attention"]:
        assert need["ask"] and need["blocks"]
    assert row_titles(game, "now") == [
        "Phase 1 — Render the area", "Phase 1b — Character trial", "Phase 2 — Real systems"]
    # The queued record that is waiting for the owner is listed there, not twice.
    assert row_titles(game, "next") == ["Phase 3 — Close the cycle"]
    assert [r["status"] for r in game["timeline"]["now"]] == ["done", "done", "doing"]
    assert row_titles(system, "now") == ["Queue reliability"]
    assert row_titles(system, "next") == ["Track: reliable checkpoints"]
    assert game["state"] == "1 open pull request"
    assert [(i["group"], i["title"]) for i in m["records"]] == [
        ("open", "Fix the queue reader"), ("draft", "Investigation notes")]
    for item in m["attention"] + m["records"]:
        assert item["url"].startswith("https://github.com/") and item["as_of"] and item["ok"]
        assert item["ws"] in ("game", "system")


def test_each_record_appears_once(world):
    urls = everywhere(world.model())
    # Phases without a pull request share the plan issue's link; nothing else repeats.
    repeats = {u for u in urls if urls.count(u) > 1}
    assert repeats <= {"https://github.com/you/game/issues/1"}


def test_project_rows_replace_plan_phase_names(world):
    world.settings["rows"] = [
        {"title": "Real systems", "record": "live"},
        {"title": "The ending", "record": "plan", "planned": "next", "sub": "s"}]
    world.settings["records"]["live"] = ["pr", "you/game", 12]
    world.gh["pr view you/game 12"] = world.gh["pr list you/game all"][0]
    world.settings["later_text"] = "Someday."
    game = world.model()["workstreams"][0]
    assert row_titles(game, "now") == ["Real systems"]
    assert row_titles(game, "next") == ["The ending"]
    assert game["timeline"]["later"] == "Someday. Transport, in a later cycle."
    assert not any(t.startswith("Phase") for t in row_titles(game, "now") + row_titles(game, "next"))


def draft(number, title, body="Status: awaiting owner approval.", comments=()):
    return {"number": number, "title": title, "state": "OPEN", "body": body,
            "url": f"https://github.com/you/game/issues/{number}",
            "updatedAt": "2030-01-03T10:00:00Z",
            "comments": [{"author": {"login": "owner"}, "body": c,
                          "createdAt": "2030-01-04T00:00:00Z", "url": "c"} for c in comments]}


def test_superseded_and_settled_drafts_are_never_asked_for(world):
    world.settings["workstreams"][0]["plan"]["phase_pr_pattern"] = "Cycle 4 Phase {n}"
    world.gh["pr list you/game all"].append(
        {**world.gh["pr list you/game all"][0], "number": 41, "state": "CLOSED"})
    world.gh["issue list you/game open"] += [
        draft(30, "Discovery cycle 3: darkness (DRAFT)"),
        draft(31, "Contract for PR #41 (DRAFT)"),
        draft(32, "Representation study (DRAFT)", comments=["**Approval record (rev 2)**"]),
        draft(33, "Another study (DRAFT)", comments=["Approval record pending"])]
    m = world.model()
    asked = titles(m["attention"])
    assert "Another study" in asked
    groups = {i["title"]: (i["group"], i["note"]) for i in m["records"]}
    assert groups["Discovery cycle 3: darkness"] == (
        "superseded", "superseded: cycle 4 is approved and current")
    assert groups["Contract for PR #41"][0] == "superseded"
    assert groups["Representation study"][0] == "approved"
    for title in groups:
        assert title not in asked


@pytest.mark.parametrize("body,expected", [
    ("> **Status: DRAFT.** It authorizes no implementation. Nothing is changed until this is approved.",
     "Nothing is changed until this is approved."),
    ("Approving records intent, so PR #5 can merge.", "Approving records intent, so PR #5 can merge."),
    ("Just notes.", None),
])
def test_what_waits_is_quoted_from_the_record(body, expected):
    assert dashboard.blocks_line(body) == expected


def test_reads_retry_once(world, monkeypatch):
    real, seen = overview.run_gh, []

    async def flaky(args, timeout=overview.READ_TIMEOUT_S):
        seen.append(tuple(args))
        if seen.count(tuple(args)) == 1:
            raise overview.GhTimeout("gh timed out after 5 s")
        return await real(args, timeout)

    monkeypatch.setattr(overview, "run_gh", flaky)
    assert world.model()["complete"]


def test_phase_number_does_not_match_its_sibling(world):
    world.gh["pr list you/game all"] = [
        p for p in world.gh["pr list you/game all"] if p["number"] != 10]
    assert "Phase 1 — Render the area" in row_titles(world.model()["workstreams"][0], "next")


def test_unapproved_plan_starts_nothing(world):
    world.gh["issue view you/game 1"]["comments"] = []
    m = world.model()
    assert not [t for t in row_titles(m["workstreams"][0], "next") if t.startswith("Phase")]
    assert "plan has no owner approval" in m["workstreams"][0]["state"]


def test_accepted_review_needs_nothing(world):
    world.gh["issue view you/assets 5"]["comments"].append(
        {"author": {"login": "owner"}, "body": "## Stage-2 acceptance recorded",
         "createdAt": "2030-01-05T00:00:00Z", "url": "u"})
    assert [i["kind"] for i in world.model()["attention"]] == ["draft"]


def test_unreachable_is_never_zero(world):
    del world.gh["issue list you/game open"]
    m = world.model()
    game, system = m["workstreams"]
    assert not m["complete"] and not game["complete"] and system["complete"]
    assert "some records unreachable" in game["state"]
    assert [f["url"] for f in m["failures"]] == ["https://github.com/you/game/issues"]
    assert not [i for i in m["attention"] if i["kind"] == "draft"]
    assert m["failures"][0]["title"] == (
        "Game development: drafts and approvals from game may be missing")
    assert "tried twice" in m["failures"][0]["note"]


def test_truncated_list_is_a_gap(world):
    world.gh["issue list you/system open"] *= dashboard.LIST_LIMIT
    assert "Issue list is truncated" in titles(world.model()["records"])


def render(model, scope=None, builders=None) -> str:
    node = shutil.which("node")
    if not node or not (ROOT / "frontend" / "node_modules").is_dir():
        pytest.skip("frontend dependencies not installed (npm ci in frontend/)")
    return subprocess.run(
        [node, "scripts/render-dashboard.mjs"], cwd=ROOT / "frontend", check=True,
        input=json.dumps({"model": model, "scope": scope, "builders": builders}), capture_output=True,
        text=True, timeout=60).stdout


def section(html: str, name: str) -> str:
    """One top-level section, up to the next one."""
    return html.split(f'<section id="{name}"')[1].split('<section id="')[0]


def test_workstream_is_read_in_order(world):
    world.settings["workstreams"][0]["purpose"] = "Why the game exists"
    model = world.model()
    html = section(render(model), "ws-game")  # node only reads the model handed to it
    order = ["Why the game exists", ">NOW<", ">NEXT<", ">NEEDS YOU<", ">BUILDERS<", ">ALL OTHER RECORDS<"]
    positions = [html.index(mark) for mark in order]
    assert positions == sorted(positions)
    assert "Direction: transport" in html and "Asked of you:" in html and "Waits on it:" in html
    assert "Project: Example" in html and "as of " in html and "unreachable" not in html
    assert "Fix the queue reader" in section(render(model), "ws-system")


def test_workstream_view_and_outage_render(world):
    del world.gh["issue list you/game open"]
    html = render(world.model(), scope="game")
    assert "Fix the queue reader" not in html
    assert "may be missing" in section(html, "failures")
    assert "at least 1 need you" in section(html, "ws-game")
    assert "Incomplete: some records were unreachable." in section(html, "ws-game")


def test_example_config_is_generic_and_complete(world):
    world.settings = json.loads((ROOT / "overview.example.json").read_text())
    assert [w["name"] for w in world.settings["workstreams"]] == ["Game development", "Development system"]
    assert world.settings["advisor"] == {"enabled": False, "provider": "", "model": ""}
    for repo in ("your-login/game", "your-login/assets", "your-login/system"):
        assert repo in json.dumps(world.settings)
    m = world.model()  # every read fails here: placeholders, all marked unreachable
    assert len(m["workstreams"]) == 2 and not m["complete"]


# ── advisor ────────────────────────────────────────────────────────────

def client():
    app = FastAPI()
    app.include_router(router_mod.router, prefix="/api")
    return TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 5000))


def ask(question="why is this waiting?"):
    return client().post("/api/overview/advisor/ask", headers=HDR,
                         json={"question": question, "refs": [PLAN_URL]})


@pytest.fixture
def provider(monkeypatch):
    seen = []

    async def fake(model, question, context):
        seen.append((model, question, context))
        return {"answer": "It awaits you.", "proposals": [
            {"target": "you/game#2", "template": "Approve", "text": "go", "why": "w"},
            {"target": "you/game#999", "text": "not shared"},
            {"target": "you/game#2", "template": "Merge", "text": "x"},
        ]}

    monkeypatch.setitem(advisor.PROVIDERS, "fake", fake)
    return seen


def test_no_provider_ships():
    assert advisor.PROVIDERS == {}


def test_disabled_advisor_reads_and_calls_nothing(world, provider):
    world.settings["advisor"] = {"enabled": False, "provider": "fake", "model": "m"}
    world.save()
    assert ask().status_code == 409
    assert provider == [] and world.calls == []
    assert client().get("/api/overview/advisor").json()["ready"] is False


def test_enabled_without_a_wired_model(world):
    world.settings["advisor"] = {"enabled": True, "provider": "", "model": ""}
    world.save()
    assert ask().status_code == 501 and world.calls == []


def test_proposals_are_limited_to_shared_records_and_post_nothing(world, provider):
    world.settings["advisor"] = {"enabled": True, "provider": "fake", "model": "m"}
    world.save()
    body = ask().json()
    assert body["proposals"] == [
        {"target": "you/game#2", "template": "Approve", "text": "go", "why": "w"}]
    context = provider[0][2]
    assert PLAN_URL in context and "Fix the queue reader" not in context
    assert all(a[1] in ("list", "view") for a in world.calls)


def test_context_preview_is_what_would_be_shared(world):
    text = client().post("/api/overview/advisor/context", headers=HDR,
                         json={"refs": [PLAN_URL]}).json()["text"]
    assert "Direction: transport" in text and "queue reader" not in text
    assert client().post("/api/overview/advisor/context", json={"refs": []}).status_code == 403


# ── live builders and attribution ──────────────────────────────────────

def joined(world, now=1100.0):
    return builders.join_sessions(world.settings["workstreams"], FIXTURES["runtime"], now)


def test_runtime_join_groups_by_workstream_repo(world):
    out = joined(world)
    game, system = out["workstreams"]["game"], out["workstreams"]["system"]
    assert [(s["agent"], s["state"], s["age_s"]) for s in game] == [
        ("claude", "working", 100), ("codex", "done", 1100)]
    assert [s["agent"] for s in system] == ["opencode"]
    assert out["elsewhere_active"] == 1
    assert "SECRET" not in json.dumps(out)


def test_old_finished_sessions_drop_off(world):
    out = joined(world, now=1100.0 + builders.RECENT_DONE_S)
    assert [s["agent"] for s in out["workstreams"]["game"]] == ["claude"]


def test_runtime_outage_is_reported(world, monkeypatch):
    async def down(argv, timeout, name):
        assert argv[0] == "fake-runtime" and timeout == 5.0
        raise overview.GhTimeout("runtime timed out after 5 s")

    monkeypatch.setattr(overview, "run_command", down)
    out = client().get("/api/overview/builders").json()
    assert out["configured"] and not out["ok"] and out["workstreams"] == {} and out["as_of"]


def test_quiet_working_session_is_idle_and_carries_its_task(world):
    out = joined(world)
    assert out["workstreams"]["game"][0]["phase"] == "active"
    assert out["workstreams"]["game"][0]["task"] == "Build phase two"
    late = joined(world, now=1000.0 + 10 * 3600)
    assert late["workstreams"]["game"][0]["phase"] == "idle"


def test_builders_render_and_filter_by_workstream(world):
    model = world.model()
    floor = {"configured": True, "ok": True, "as_of": "2030-01-01T00:00:00Z", **joined(world)}
    home = render(model, builders=floor)
    assert "Build phase two" in section(home, "ws-game") and "queue fix" in section(home, "ws-system")
    drill = render(model, "system", floor)
    assert "queue fix" in drill and "Build phase two" not in drill
    assert "Asking the runtime" in render(model)
    assert "Runtime unreachable at " in render(model, builders={**floor, "ok": False})
    late = {**floor, **joined(world, now=1000.0 + 10 * 3600)}
    html = section(render(model, builders=late), "ws-game")
    assert "Nobody is actively building" in html and "idle · quiet for 10 h" in html


def test_attribution_comes_from_the_records(world):
    m = world.model()
    built = m["workstreams"][0]["built"]
    assert built["title"] == "last built by Some Model 2.5" and built["url"].endswith("/pull/12")
    world.gh["issue list you/game open"][2]["body"] = "Drafted by the planning lead under Orca."
    assert any("drafted by the planning lead" in i["note"] for i in world.model()["records"])
