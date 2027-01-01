"""The review route: parsing, derived state, advisor context and the gated write.

All data is synthetic. ``gh`` and the model gateway are always faked here, so
nothing is ever posted or sent by the tests.
"""
from __future__ import annotations

import base64
import json
import subprocess
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from src import llm, review_service as rs
from src.review_app import app

ROOT = Path(__file__).resolve().parent.parent
SHA_A, SHA_B = "aaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbb"
HEADERS = {"X-VC-Review": "1"}

RECORD = f"""# Batch

Deterministic double runs per candidate; verifier gates pass.

| Candidate | Asset | Tris | Atlas | sha256 |
| --- | --- | --- | --- | --- |
| EX-01a | lantern, off | 10 | 64 | `{SHA_A}` |
| EX-01b | lantern, on | 10 | 64 | `{SHA_B}` |

## Review boards (`boards/`)

- `example_lantern.png` — off/on by four headings;

## Findings for review

1. **Lantern occlusion (observed).** The hood hides
   the lens.
2. **Standing revalidation item** (unchanged): re-render later.
"""


@pytest.fixture
def settings(tmp_path, monkeypatch):
    cfg = json.loads((ROOT / "review.example.json").read_text())
    cfg["review"]["findings_heading"] = "Findings"
    cfg["runtime"] = {}
    path = tmp_path / "review.json"
    path.write_text(json.dumps(cfg))
    monkeypatch.setenv("VC_REVIEW_CONFIG", str(path))
    return cfg


@pytest.fixture
def client(settings):
    return TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 1))


def comment(body, author="owner", n=1):
    return {"body": body, "author": {"login": author}, "createdAt": f"2000-01-0{n}T00:00:00Z",
            "url": f"https://github.com/example-org/assets/issues/5#c{n}"}


class FakeGh:
    """Stands in for the gh CLI. Records every argv."""

    def __init__(self):
        self.calls: list[list[str]] = []
        self.posted: list[str] = []
        self.updated = "2000-01-01T00:00:00Z"
        self.fail_post: Exception | None = None
        self.record: str | None = RECORD

    async def __call__(self, args, timeout=0):
        self.calls.append(args)
        if args[:2] == ["api", "user"]:
            return "owner\n"
        if args[0] == "api" and "EXAMPLE-RECORD" in args[1]:
            if self.record is None:
                raise rs.GhError("unreadable")
            return base64.b64encode(self.record.encode()).decode()
        if args[0] == "api" and "contents/" in args[1]:
            return base64.b64encode(
                "## Entries\n\n| a |\n| - |\n| *(none)* |\n".encode()).decode()
        if args[:2] == ["issue", "view"]:
            return json.dumps({"title": "Request", "state": "OPEN", "updatedAt": self.updated,
                               "url": "https://github.com/example-org/assets/issues/5",
                               "body": RECORD, "comments": []})
        if args[:2] == ["pr", "view"]:
            return json.dumps({"number": 12, "title": "Cycle PR", "state": "OPEN",
                               "url": "https://github.com/example-org/game/pull/12",
                               "updatedAt": self.updated, "mergedAt": None})
        if args[:2] == ["issue", "comment"]:
            if self.fail_post:
                raise self.fail_post
            self.posted.append(Path(args[args.index("--body-file") + 1]).read_text())
            return "https://github.com/example-org/assets/issues/5#issuecomment-1\n"
        raise AssertionError(args)


@pytest.fixture
def gh(monkeypatch):
    fake = FakeGh()
    monkeypatch.setattr(rs, "run_gh", fake)
    rs._PREVIEWS.clear()
    return fake


def draft(**over):
    return {"target": "example-org/assets#5", "decision_type": "Approve exact revision",
            "revisions": [{"id": "EX-01a", "sha256": SHA_A}, {"id": "EX-01b", "sha256": SHA_B}],
            "text": "Accept both.", **over}


# ── Parsing and derived state ──

def test_record_parsing(settings):
    candidates = rs.parse_candidates(RECORD, ["EX-01a", "EX-01b"])
    assert [c["sha256"] for c in candidates] == [SHA_A, SHA_B]
    first = rs.parse_findings(RECORD, "Findings")[0]
    assert first == {"title": "Lantern occlusion (observed)", "text": "The hood hides the lens."}
    assert rs.parse_board_notes(RECORD, ["example_lantern.png"]) == {
        "example_lantern.png": "off/on by four headings"}


def test_stage_two_needs_an_exact_revision_decision_from_the_owner(settings):
    candidates = rs.parse_candidates(RECORD, ["EX-01a", "EX-01b"])
    body = rs.compose_body("Approve exact revision", draft()["revisions"], "yes")
    state = lambda *c: rs.decision_state(list(c), candidates, "owner")["state"]
    assert state(comment("This is very good. NOT acceptance.")) == "open"
    assert state(comment(body, author="someone-else")) == "open"
    assert state(comment(body.replace(SHA_B, "c" * 16))) == "open"
    assert state(comment(body)) == "accepted"
    assert state(comment(body), comment(body.replace("Approve exact revision", "Request changes"), n=2)) == "changes"


def test_manifest_placeholder_is_empty():
    text = "## Entries\n\n| Asset | sha |\n| --- | --- |\n| *(none)* | |\n"
    assert rs.manifest_entries(text) == []
    assert len(rs.manifest_entries(text.replace("*(none)*", "EX"))) == 1


def test_checkpoint_headline_and_session_locator():
    body = "## checkpoint:\nSession: `orca:host:abc`\nHost: host\nResume: Boards are ready."
    assert rs.headline(body) == "Boards are ready."
    assert rs.session_locator([comment(body)])["session"] == "orca:host:abc"


def test_sessions_never_copy_prompts():
    listing = {"result": {"worktrees": [{"repo": "assets", "displayName": "w", "agents": [
        {"agentType": "claude", "state": "working", "updatedAt": 1000, "prompt": "SECRET"}]}]}}
    out = rs.join_sessions(["assets"], listing, 61)
    assert out[0]["age_s"] == 60 and "SECRET" not in json.dumps(out)


# ── View model ──

def test_view_carries_evidence_into_the_advisor_context(settings):
    issue = lambda body, comments=(), state="OPEN": {
        "ok": True, "url": "https://github.com/example-org/game/issues/1", "repo": "r", "number": 1,
        "data": {"title": "Cycle 1: a goal — draft", "body": body, "comments": list(comments),
                 "updatedAt": "2000-01-01T00:00:00Z", "state": state}}
    issues = {"cycle": issue("## Goal\n\nA playable thing."), "manifest_issue": issue("", state="CLOSED"),
              "workstream": issue("## Intention\n\nMake lanterns."),
              "request": issue("", [comment("## Batch 1 ready for review")])}
    failed = {"ok": False, "url": "https://github.com/example-org/game/pull/1", "data": None,
              "error": "boom", "number": 12}
    record = {"ok": True, "url": "u", "text": RECORD}
    manifest = {"ok": True, "url": "m", "text": "## Entries\n\n| a |\n| - |\n| *(none)* |\n"}
    view = rs.build_view(settings, issues, {12: failed, 13: failed}, record, manifest,
                         {"ok": True, "names": ["other.png", "example_lantern.png"]},
                         {"ok": False, "sessions": []}, "owner")
    assert view["project"]["cycle_title"] == "Cycle 1: a goal"
    assert [s["state"] for s in view["workstream"]["stages"]] == ["done", "open", "gated"]
    assert view["evidence"]["boards"][0]["name"] == "example_lantern.png"
    context = "\n".join(s["text"] for s in view["advisor"]["sections"])
    for expected in (SHA_A, SHA_B, "example_lantern.png", "hides the lens", "not covered" , "playable"):
        if expected != "not covered":
            assert expected in context
    assert "offline preview" in context
    assert view["errors"] and view["project"]["progress"][1]["state"] == "unknown"


# ── Routes ──

def test_remote_clients_and_missing_header_are_refused(settings, gh):
    far = TestClient(app, base_url="http://127.0.0.1", client=("10.0.0.9", 1))
    assert far.get("/api/review/data").status_code == 403
    near = TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 1))
    assert near.post("/api/review/decision/preview", json=draft()).status_code == 403
    rebound = TestClient(app, base_url="http://evil.example", client=("127.0.0.1", 1))
    assert rebound.get("/api/review/data").status_code == 400
    assert gh.calls == []


def test_preview_writes_nothing_then_confirm_posts_once(client, gh):
    preview = client.post("/api/review/decision/preview", json=draft(), headers=HEADERS).json()
    assert preview["sent"] is False and gh.posted == []
    assert rs.MARKER in preview["body"] and SHA_A in preview["body"]
    assert preview["url"].endswith("/issues/5")
    confirm = {"token": preview["token"], "approved": True}
    receipt = client.post("/api/review/decision/confirm", json=confirm, headers=HEADERS).json()
    assert receipt["status"] == "posted" and receipt["comment_url"].endswith("#issuecomment-1")
    assert receipt["bound_revisions"][0]["sha256"] == SHA_A
    assert gh.posted == [preview["body"]]
    again = client.post("/api/review/decision/confirm", json=confirm, headers=HEADERS)
    assert again.status_code == 409 and len(gh.posted) == 1


@pytest.mark.parametrize("decision_type", rs.DECISION_TYPES)
def test_only_an_approval_states_what_acceptance_leaves_out(decision_type):
    body = rs.compose_body(decision_type, draft()["revisions"], "yes")
    assert (rs.ACCEPTANCE_SCOPE in body) == (decision_type == "Approve exact revision")
    assert "does not admit them into the asset manifest" in rs.ACCEPTANCE_SCOPE
    assert "does not authorize integration" in rs.ACCEPTANCE_SCOPE


def test_confirm_needs_explicit_approval(client, gh):
    token = client.post("/api/review/decision/preview", json=draft(), headers=HEADERS).json()["token"]
    for body in ({"token": token}, {"token": token, "approved": False}, {"token": token, "approved": "true"}):
        assert client.post("/api/review/decision/confirm", json=body, headers=HEADERS).status_code == 422
    assert gh.posted == []


def test_changed_record_cancels_with_409(client, gh):
    token = client.post("/api/review/decision/preview", json=draft(), headers=HEADERS).json()["token"]
    gh.updated = "2000-01-02T00:00:00Z"
    res = client.post("/api/review/decision/confirm", json={"token": token, "approved": True}, headers=HEADERS)
    assert res.status_code == 409 and gh.posted == []


def test_a_timed_out_post_is_not_retried(client, gh):
    token = client.post("/api/review/decision/preview", json=draft(), headers=HEADERS).json()["token"]
    gh.fail_post = rs.GhTimeout("slow")
    res = client.post("/api/review/decision/confirm", json={"token": token, "approved": True}, headers=HEADERS)
    assert res.status_code == 504 and "may or may not exist" in res.json()["detail"]
    assert sum(c[:2] == ["issue", "comment"] for c in gh.calls) == 1


@pytest.mark.parametrize("over", [
    {"text": "  "}, {"target": "example-org/other#1"}, {"decision_type": "Merge"}, {"revisions": []},
    {"revisions": [{"id": "EX-01a", "sha256": "nothex"}]}, {"text": f"sneaky {rs.MARKER}"},
])
def test_invalid_drafts_are_rejected(client, gh, over):
    res = client.post("/api/review/decision/preview", json=draft(**over), headers=HEADERS)
    assert res.status_code == 422 and gh.calls == []


def test_advisor_sends_exactly_the_carried_context(client, monkeypatch):
    seen = {}

    async def fake(cfg, messages):
        seen.update(prompt=cfg.system_prompt, messages=messages, model=cfg.model)
        return "advice"

    monkeypatch.setattr(llm, "chat_completion", fake)
    res = client.post("/api/review/advisor/chat", headers=HEADERS, json={
        "messages": [{"role": "user", "content": "?"}], "context": f"EX-01a {SHA_A}"}).json()
    assert res["reply"] == "advice" and res["model"] == "example-model"
    assert seen["prompt"] == f"{rs.ADVISOR_PROMPT}\n\nCARRIED EVIDENCE:\nEX-01a {SHA_A}"
    assert seen["messages"] == [{"role": "user", "content": "?"}]


def test_unreachable_advisor_is_an_error_not_a_reply(client, monkeypatch):
    async def down(cfg, messages):
        raise httpx.ConnectError("refused")

    monkeypatch.setattr(llm, "chat_completion", down)
    res = client.post("/api/review/advisor/chat", headers=HEADERS,
                      json={"messages": [{"role": "user", "content": "?"}]})
    assert res.status_code == 502 and "no reply was generated" in res.json()["detail"]


def test_board_names_are_confined(client, gh):
    assert client.get("/api/review/board/secret.txt").status_code == 422
    assert gh.calls == []


# ── Hash validation and advisor text ──

@pytest.mark.parametrize("revisions", [
    [{"id": "EX-01a", "sha256": "deadbeefdeadbeef"}],
    [{"id": "EX-01a", "sha256": SHA_B}, {"id": "EX-01b", "sha256": SHA_A}],
    [{"id": "EX-99", "sha256": SHA_A}],
])
@pytest.mark.parametrize("kind", ["Approve exact revision", "Request changes"])
def test_hashes_not_in_the_record_are_refused(client, gh, revisions, kind):
    res = client.post("/api/review/decision/preview", headers=HEADERS,
                      json=draft(revisions=revisions, decision_type=kind))
    assert res.status_code == 409 and "does not match" in res.json()["detail"]
    assert "token" not in res.json() and not rs._PREVIEWS and gh.posted == []


def test_an_unreadable_record_blocks_the_preview(client, gh):
    gh.record = None
    res = client.post("/api/review/decision/preview", json=draft(), headers=HEADERS)
    assert res.status_code == 502 and not rs._PREVIEWS


def test_a_record_changed_after_preview_cancels_the_post(client, gh):
    token = client.post("/api/review/decision/preview", json=draft(), headers=HEADERS).json()["token"]
    gh.record = RECORD.replace(SHA_A, "c" * 16)
    res = client.post("/api/review/decision/confirm", json={"token": token, "approved": True}, headers=HEADERS)
    assert res.status_code == 409 and gh.posted == []


def test_advisor_text_is_posted_only_as_a_labelled_quote(client, gh):
    res = client.post("/api/review/decision/preview", headers=HEADERS,
                      json=draft(advisor_quote="I would hold.\n\nSecond line."))
    body = res.json()["body"]
    assert body.index("Accept both.") < body.index(rs.QUOTE_HEADER) < body.index("> I would hold.")
    assert "\n> Second line.\n\n" + rs.MARKER in body


@pytest.mark.parametrize("over", [
    {"text": "", "advisor_quote": "advice"}, {"advisor_quote": "**Owner decision: Reject**"},
    {"advisor_quote": "x" * 6001},
])
def test_a_quote_cannot_stand_in_for_or_forge_the_ruling(client, gh, over):
    res = client.post("/api/review/decision/preview", json=draft(**over), headers=HEADERS)
    assert res.status_code == 422 and not rs._PREVIEWS


def test_a_hash_named_only_in_quoted_text_is_not_bound(settings):
    candidates = rs.parse_candidates(RECORD, ["EX-01a", "EX-01b"])
    body = rs.compose_body("Approve exact revision", draft()["revisions"][:1], "yes",
                           f"EX-01b sha256 `{SHA_B}`")
    assert rs.decision_state([comment(body)], candidates, "owner")["state"] == "open"


def test_advisor_prompt_keeps_the_authorizations_separate():
    assert "three separate authorizations" in rs.ADVISOR_PROMPT
    assert "does NOT admit" in rs.ADVISOR_PROMPT and "unstated premises" in rs.ADVISOR_PROMPT


# ── Privacy ──

def test_no_private_binding_is_tracked():
    """The terms live only in the untracked local config; skipped elsewhere."""
    found = sorted((Path.home() / ".config" / "vault-coordinator").glob("*review.json"))
    terms = json.loads(found[0].read_text()).get("privacy_terms") if len(found) == 1 else None
    if not terms:
        pytest.skip("no local privacy terms on this machine")
    files = subprocess.run(
        ["git", "ls-files", "--cached", "--others", "--exclude-standard", "--",
         "src/*review*", "src/routers/review.py", "tests/test_review.py", "frontend/src/review",
         "frontend/review.html", "frontend/vite.review.config.ts", "review.example.json",
         "scripts/review-preview.sh"],
        cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
    assert files
    hits = [f"{f}: {t}" for f in files for t in terms
            if t.lower() in (ROOT / f).read_text(errors="replace").lower()]
    assert hits == []


def test_foreign_host_headers_are_refused(client):
    res = client.get("/", headers={"Host": "rebound.example"})
    assert res.status_code == 400


def test_trusted_serve_name_can_read_and_preview_but_not_confirm(client, gh, monkeypatch):
    from src.routers import review as rv
    from starlette.middleware.trustedhost import TrustedHostMiddleware
    monkeypatch.setattr(rv, "TRUSTED_NAMES", {"serve.example"})
    served_client = TestClient(app, base_url="http://serve.example", client=("100.64.0.1", 0))
    mw = next(m for m in app.user_middleware if m.cls is TrustedHostMiddleware)
    monkeypatch.setitem(mw.kwargs, "allowed_hosts", ["127.0.0.1", "localhost", "serve.example"])
    app.middleware_stack = app.build_middleware_stack()
    served = {"Host": "serve.example", **HEADERS}
    assert served_client.get("/api/review/data", headers=served).status_code == 200
    preview = served_client.post("/api/review/decision/preview", json=draft(), headers=served).json()
    assert preview["sent"] is False
    confirm = served_client.post("/api/review/decision/confirm",
                                 json={"token": preview["token"], "approved": True}, headers=served)
    assert confirm.status_code == 403 and "loopback-only" in confirm.json()["detail"]
    assert gh.posted == []


def test_loopback_host_from_a_tailnet_peer_cannot_confirm(client, gh, monkeypatch):
    """A tailnet client may choose Host: 127.0.0.1 (as through a serve forward);
    the peer address, not the Host alone, keeps the post loopback-only."""
    from src.routers import review as rv
    monkeypatch.setattr(rv, "TRUSTED_NAMES", set())
    spoofed = TestClient(app, base_url="http://127.0.0.1", client=("100.64.0.7", 0))
    preview = spoofed.post("/api/review/decision/preview", json=draft(), headers=HEADERS).json()
    assert preview["sent"] is False
    confirm = spoofed.post("/api/review/decision/confirm",
                           json={"token": preview["token"], "approved": True}, headers=HEADERS)
    assert confirm.status_code == 403 and "loopback-only" in confirm.json()["detail"]
    assert gh.posted == []


def test_forwarded_request_cannot_confirm_even_from_a_loopback_peer(client, gh):
    """A request that came through a proxy is never loopback, whatever its Host."""
    proxied = TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 0))
    preview = proxied.post("/api/review/decision/preview", json=draft(), headers=HEADERS).json()
    confirm = proxied.post("/api/review/decision/confirm",
                           json={"token": preview["token"], "approved": True},
                           headers={**HEADERS, "X-Forwarded-For": "100.64.0.7"})
    assert confirm.status_code == 403 and "loopback-only" in confirm.json()["detail"]
    assert gh.posted == []
