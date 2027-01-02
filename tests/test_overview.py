"""Overview as controller (M0): record parsing, unreachable handling, the
ack flip, and the comment-only write path. gh is faked; nothing is posted."""
from __future__ import annotations

import asyncio
import json
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from src import overview
from src.routers import overview as router_mod

SETTINGS = {
    "default_owner": "owner",
    "records": {"review": ["issue", "o/assets", 4]},
    "review": {"board_dir": "boards"},
    "rows": [
        {"title": "a", "record": "a"},
        {"title": "b", "record": "b", "evidence": ["e"]},
        {"title": "c", "record": "c"},
        {"title": "d", "record": "cycle", "planned": "next", "sub": "s"},
        {"title": "e", "record": "design", "planned": "last", "sub": "s"},
    ],
}


@pytest.fixture(autouse=True)
def settings(monkeypatch, tmp_path):
    path = tmp_path / "overview.json"
    path.write_text(json.dumps(SETTINGS))
    monkeypatch.setenv("VC_OVERVIEW_CONFIG", str(path))
    return path


T0 = "2026-12-30T12:00:00Z"
URL = "https://github.com/o/r/issues/11#issuecomment-1"


def comment(body, author="owner", at=T0, url="u"):
    return {"author": {"login": author}, "body": body, "createdAt": at, "url": url}


# ── ack flip ───────────────────────────────────────────────────────────

def test_ack_waits_with_no_later_comment():
    before = comment("earlier", author="lead-bot", at="2026-12-30T11:00:00Z")
    assert overview.ack_state([before, comment("mine")], T0, "owner") == {
        "state": "waiting", "same_account_later": 0}


def test_ack_ignores_the_deciders_own_later_comments():
    later = comment("follow-up", author="Owner", at="2026-12-30T13:00:00Z")
    assert overview.ack_state([later], T0, "owner") == {
        "state": "waiting", "same_account_later": 1}


def test_ack_flips_on_first_other_author():
    comments = [
        comment("second", author="other", at="2026-12-30T15:00:00Z"),
        comment("on it", author="fake-lead", at="2026-12-30T14:00:00Z", url="lead-url"),
    ]
    ack = overview.ack_state(comments, T0, "owner")
    assert (ack["state"], ack["author"], ack["url"]) == ("responded", "fake-lead", "lead-url")
    assert ack["at"] == "2026-12-30T14:00:00Z"


# ── record parsing ─────────────────────────────────────────────────────

def test_approval_comes_from_comment_record():
    comments = [comment("**Origin record**\n- waits for the owner' approval comment"),
                comment('**Owner approval, revision 3:** "I approve."', url="yes")]
    assert overview.find_owner_approval(comments)["url"] == "yes"
    assert overview.find_owner_approval(comments[:1]) is None


@pytest.mark.parametrize("body,expected", [
    ("## Owner approval recorded (stage 1 only)", True),
    ("## Owner ruling + approval recorded", True),
    ("## Owner decision for PR #2: scope", True),
    ("## Revision 2 — owner answers recorded", True),
    (f"**Owner decision: Reject**\n\n{overview.MARKER}", True),
    (f"free text only\n\n{overview.MARKER}", True),
    ("## Batch 1 ready for stage-2 review", False),
    ("**Origin record**\n- starts on the owner' approval", False),
])
def test_owner_decision_detection(body, expected):
    assert overview.is_owner_decision(body) is expected


def test_batches_and_acceptance():
    comments = [
        comment("## Batch 1 ready for stage-2 review (record)"),
        comment("## Batch 3 revision 2 ready for owner review\n\nNo stage-2 acceptance is recorded."),
    ]
    assert len(overview.batch_ready(comments)) == 1
    assert overview.stage2_acceptances(comments) == []
    comments.append(comment("## Stage-2 acceptance recorded: item 1", url="acc"))
    assert [c["url"] for c in overview.stage2_acceptances(comments)] == ["acc"]


def records(fail=()):
    out = {}
    for num, key in enumerate(["cycle", "design", "later", "review", "a", "b", "c", "e"], 1):
        kind = "pull" if key in ("a", "b", "c", "e") else "issues"
        rec = {"repo": "o/r", "number": num, "url": f"https://github.com/o/r/{kind}/{num}",
               "fetched_at": T0, "ok": key not in fail, "data": None}
        if rec["ok"]:
            rec["data"] = (
                {"title": f"PR {num}", "state": "OPEN" if key == "c" else "MERGED",
                 "mergedAt": T0, "updatedAt": T0}
                if kind == "pull" else
                {"title": "awaiting approval", "state": "OPEN",
                 "body": "### Goal\n\nMake one game: playable.",
                 "comments": [comment("**Owner approval:** yes\n\nScope boundary: ends here.")]}
            )
        out[key] = rec
    return out


def test_rows_follow_live_state():
    model = overview.build_overview(SETTINGS, records())
    assert [r["status"] for r in model["rows"]] == ["done", "done", "doing", "todo", "todo"]
    assert model["cycle"]["approved_at"] == T0
    assert model["cycle"]["goal"] == "Make one game"
    assert model["design"]["boundary"] == "Scope boundary: ends here."


def test_unreachable_records_carry_no_data():
    model = overview.build_overview(SETTINGS, records(fail={"cycle", "c", "review"}))
    assert model["rows"][2]["status"] == "unknown" and model["rows"][2]["sub"] is None
    assert model["rows"][3]["status"] == "unknown"
    assert model["cycle"]["approved_at"] is None and not model["cycle"]["source"]["ok"]
    assert model["review"]["batches"] == [] and not model["review"]["source"]["ok"]


def test_gh_timeout_is_reported_not_raised(monkeypatch, tmp_path):
    fake = tmp_path / "gh"
    fake.write_text("#!/bin/sh\nexec sleep 5\n")
    fake.chmod(0o755)
    monkeypatch.setenv("PATH", f"{tmp_path}:/usr/bin:/bin")
    real = overview.run_gh
    monkeypatch.setattr(overview, "run_gh", lambda args, timeout=0: real(args, timeout=0.2))
    rec = asyncio.run(overview.fetch_record("issue", "o/r", 1))
    assert rec["ok"] is False and rec["data"] is None
    assert "timed out" in rec["error"] and rec["fetched_at"]


def test_read_timeout_is_five_seconds():
    assert overview.READ_TIMEOUT_S == 5.0


# ── write path ─────────────────────────────────────────────────────────

def test_parse_target():
    assert overview.parse_target("project#5") == ("owner/project", 5)
    assert overview.parse_target("a/b.c#7") == ("a/b.c", 7)
    for bad in ["", "#1", "repo", "repo#0", "-R#1", "a/b/c#1", "repo#1 --edit"]:
        with pytest.raises(ValueError):
            overview.parse_target(bad)


def test_compose_body():
    assert overview.compose_body("Approve", "go") == f"**Owner decision: Approve**\n\ngo\n\n{overview.MARKER}"
    assert overview.compose_body(None, " hi ") == f"hi\n\n{overview.MARKER}"
    with pytest.raises(ValueError):
        overview.compose_body(None, "  ")
    with pytest.raises(ValueError):
        overview.compose_body("Merge", "x")


@pytest.fixture
def gh(monkeypatch):
    """Fake gh recording every argv; captures the body file while it exists."""
    calls = []

    async def fake(args, timeout=overview.READ_TIMEOUT_S):
        calls.append(args)
        if args[:2] == ["api", "user"]:
            return "owner\n"
        if args[:2] == ["issue", "comment"]:
            with open(args[args.index("--body-file") + 1]) as fh:
                calls.append(["BODY", fh.read()])
            return URL + "\n"
        return json.dumps({"updatedAt": T0, "comments": [
            comment("mine", url=URL),
            comment("seen", author="fake-lead", at="2026-12-30T13:00:00Z"),
        ]})

    monkeypatch.setattr(overview, "run_gh", fake)
    return calls


def client(host="127.0.0.1", peer="127.0.0.1"):
    app = FastAPI()
    app.include_router(router_mod.router, prefix="/api")
    return TestClient(app, base_url=f"http://{host}", client=(peer, 5000))


HDR = {"X-VC-Overview": "1"}
DRAFT = {"target": "r#11", "text": "hello"}
SEEN = {"login": "owner", "revision": T0}


def test_preview_writes_nothing(gh):
    body = client().post("/api/overview/decision/preview", json=DRAFT, headers=HDR).json()
    assert body["login"] == "owner" and body["number"] == 11
    assert body["revision"] == T0
    assert [a[:2] for a in gh] == [["api", "user"], ["issue", "view"]]


def test_post_only_comments(gh):
    res = client().post("/api/overview/decision", json={**DRAFT, **SEEN}, headers=HDR)
    assert res.json()["url"] == URL
    post = gh[2]
    assert post[:5] == ["issue", "comment", "11", "-R", "owner/r"]
    assert post[5] == "--body-file" and len(post) == 7
    assert gh[3] == ["BODY", f"hello\n\n{overview.MARKER}"]


def test_post_guards(gh):
    c = client()
    assert c.post("/api/overview/decision", json={**DRAFT, **SEEN}).status_code == 403
    for stale in ({"login": "x"}, {"revision": "2020-01-01T00:00:00Z"}):
        res = c.post("/api/overview/decision", json={**DRAFT, **SEEN, **stale}, headers=HDR)
        assert res.status_code == 409
    assert client(host="evil.example").get("/api/overview").status_code == 403
    assert client(peer="10.0.0.9").get("/api/overview").status_code == 403
    assert not any(a[:2] == ["issue", "comment"] for a in gh)


def test_post_timeout_says_outcome_unknown(monkeypatch):
    async def fake(args, timeout=0):
        if args[0] == "api":
            return "owner"
        if args[1] == "view":
            return json.dumps({"updatedAt": T0})
        raise overview.GhTimeout("slow")

    monkeypatch.setattr(overview, "run_gh", fake)
    res = client().post("/api/overview/decision", json={**DRAFT, **SEEN}, headers=HDR)
    assert res.status_code == 504 and "may or may not" in res.json()["detail"]


def test_ack_route_flips(gh):
    res = client().get("/api/overview/ack", params={
        "target": "r#11", "comment_url": URL, "login": "owner"}).json()
    assert res["ack"]["state"] == "responded" and res["ack"]["author"] == "fake-lead"


# ── images, config, tracked issues ──────────────────────────────────────

def test_board_links_are_restricted_to_the_configured_folder():
    good = "https://github.com/o/assets/blob/main/boards/one.png"
    comments = [comment(f"[x]({good}) again {good} https://github.com/o/r/blob/m/boards/a.png")]
    assert [b["url"] for b in overview.board_links(comments, "o/assets", "boards")] == [good]
    for ref, path in [("m", "../../secret.png"), ("a&x=1", "boards/a.png")]:
        with pytest.raises(ValueError):
            asyncio.run(overview.load_board(ref, path))


def test_missing_config_names_the_fix(settings):
    settings.unlink()
    with pytest.raises(overview.ConfigError, match="overview.example.json"):
        overview.load_settings()


def test_config_missing_fixed_records_names_them(settings, monkeypatch):
    """F7: build_overview indexes cycle/design/review/later — a config
    without them must fail with a readable ConfigError (the project view
    calls this path), never KeyError mid-build."""
    broken = dict(SETTINGS, records={"plan": ["issue", "o/game", 1]})
    path = settings.parent / "broken.json"
    path.write_text(json.dumps(broken))
    monkeypatch.setenv("VC_OVERVIEW_CONFIG", str(path))
    with pytest.raises(overview.ConfigError, match=r"cycle, design, review, later"):
        asyncio.run(overview.load_overview())


def test_example_config_builds_a_page(monkeypatch):
    monkeypatch.setenv("VC_OVERVIEW_CONFIG", str(Path(__file__).parent.parent / "overview.example.json"))
    example = overview.load_settings()
    recs = {key: {"repo": repo, "number": n, "url": f"https://github.com/{repo}/issues/{n}",
                  "fetched_at": T0, "ok": False, "data": None}
            for key, (_, repo, n) in example["records"].items()}
    assert len(overview.build_overview(example, recs)["rows"]) == len(example["rows"])


def test_tracked_item_latest_comment():
    rec = {"number": 6, "url": "https://github.com/o/r/issues/6", "ok": True, "fetched_at": T0,
           "data": {"title": "t", "state": "OPEN",
                    "comments": [comment("a", at="2026-12-29T00:00:00Z"), comment("b")]}}
    assert overview.tracked_item(rec)["latest_at"] == T0
    assert overview.tracked_item({**rec, "ok": False, "data": None})["title"] is None
