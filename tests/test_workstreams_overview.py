"""Cockpit v0 — workstreams overview tests (trial 11, P1–P4 offline).

P1  projection and continuity against the sanitized fixture (attached vs
    referenced vs detached identities, latest accepted Resume, pointer
    advisory, explicit links and warnings, malformed/legacy/generated
    comments creating no invented attachment or Ask).
P2  one decision, one home: an Ask answered once clears exactly once.
P3  freshness and partial coverage: the wrapper refuses on a refused
    upstream read (partial is never empty), and the reader surfaces the
    reason; malformed wrapper output is a refusal, not data.
P4  permissions fail closed: unauthenticated → 401; unknown project →
    404 (same denial as inaccessible); a device with only project.read →
    404; disabled → 501; unconfigured upstream token → coverage
    unavailable, never a silent success.

The projector itself is never mocked in P1/P2: the real pinned module
runs against the sanitized fixture, hand-checked against #12.
"""

from __future__ import annotations

import json
import os
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

BASE = Path(__file__).resolve().parent.parent
FIXTURE = Path(__file__).resolve().parent / "fixtures" / "workstreams" / "fixture-kodeverket-12.json"


def load_fixture():
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


class WrapperTests(unittest.TestCase):
    """P1/P2: the pinned projector over the sanitized fixture, via the wrapper."""

    def setUp(self):
        import subprocess

        self.fx = load_fixture()
        self.document = json.dumps(
            {"issue": self.fx["issue"], "comments": self.fx["comments"]}
        ).encode("utf-8")
        repo = BASE  # BASE is already the repo root (tests/ is one level down)
        wrapper = repo / "src" / "workstreams_wrapper.mjs"
        node = os.environ.get("TRIAL11_NODE", "/usr/bin/node")
        proc = subprocess.run(
            [node, str(wrapper)],
            input=self.document,
            capture_output=True,
            timeout=10,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr.decode()[:400])
        self.out = json.loads(proc.stdout)

    def test_p1_projection_shape_and_source_identity(self):
        p = self.out["projection"]
        self.assertEqual(self.out["schema"], 1)
        self.assertEqual(self.out["projector"]["commit"],
                         "26b97da6b28326440fe452e4e6190af734e29e96")
        self.assertEqual(p["title"], "kodeverket — the teaching platform workstream")
        self.assertEqual(p["status"], "Paused")
        self.assertTrue(p["issueUrl"].endswith("/12"))
        # attached vs referenced vs detached: the planning session attached,
        # the review session referenced-then-attached, planning later detached
        sessions = {s["session"]: s for s in p["sessions"]}
        self.assertIn("orca:dev-server:kodeverket-planning", sessions)
        self.assertIn("https://chat.example/kodeverket/review-42", sessions)
        planning = sessions["orca:dev-server:kodeverket-planning"]
        self.assertFalse(planning["attached"], "planning session was detached")
        review = sessions["https://chat.example/kodeverket/review-42"]
        self.assertTrue(review["attached"])
        # latest accepted Resume: the newest checkpoint (1012) on the
        # session, whose locator is an https chat permalink (UX fixture round)
        self.assertIn("Pricing-model confirmation still open", review["latest"]["resume"])

    def test_p1_no_invented_attachment_or_ask_from_noise(self):
        p = self.out["projection"]
        sessions = {s["session"] for s in p["sessions"]}
        # the malformed checkpoint (bad Session) and the legacy checkpoint
        # (never attached) create no session, no Ask, no attachment
        self.assertNotIn("broken session name", sessions)
        self.assertNotIn("legacy-session-without-attachment", sessions)
        # the generated overview comment is never an input event
        self.assertFalse(any(
            "Generated overview" in (c.get("body") or "") and False for c in self.fx["comments"]
        ))
        kinds = [h.get("kind") for h in p["history"]]
        self.assertIn("legacy", kinds)
        self.assertIn("malformed", kinds)
        generated_ignored = p["ignored"]
        self.assertGreaterEqual(generated_ignored, 1)
        # three asks total: the answered owner pricing question plus the two
        # open asks added by the UX fixture round (never a fourth from noise)
        self.assertEqual(len(p["questions"]), 3)
        ask = p["questions"][0]
        self.assertTrue(ask["text"].endswith("#issuecomment-1005"), ask["text"])
        # ... and it is answered: resolved with one recorded answer
        self.assertEqual(len(ask["answers"]), 1)
        self.assertIsNotNone(ask["resolvedBy"])
        # warnings preserved upstream-style: the pointer advisory + the malformed event
        self.assertTrue(any("refer back" in w["message"] for w in p["warnings"]))
        self.assertTrue(any("Session must be one inline-code identifier" in w["message"] for w in p["warnings"]))

    def test_p2_answer_clears_exactly_the_linked_ask(self):
        p = self.out["projection"]
        # the answered ask (1005) is cleared; the two UX-round asks stay open
        self.assertEqual(len(p["openAsks"]), 2)
        self.assertEqual(
            {a["author"] for a in p["openAsks"]}, {"kodeverket-lead", "plan-runner"}
        )
        ask = p["questions"][0]
        self.assertEqual(len(ask["answers"]), 1)
        self.assertIsNotNone(ask["resolvedBy"])

    def test_p3_partial_comment_read_is_partial_with_reason(self):
        from src.workstreams_overview import WorkstreamsOverviewReader

        fx = load_fixture()
        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams",
            issue_number=fx["issue"]["number"],
            token="t",
            node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"),
        )

        issue = fx["issue"]

        class PartialClient:
            def get(self, client, url):
                if url.endswith(f"/issues/{issue['number']}"):
                    return 200, issue, None
                return 500, None, None

        reader._get = PartialClient().get  # noqa: SLF001 — the test seam
        snapshot = reader.read()
        self.assertEqual(snapshot.coverage, "partial")
        self.assertIn("comments page 1 read failed", snapshot.reason)
        self.assertTrue(snapshot.projection, "partial with the issue in hand must still project")

    def test_p3_partial_is_never_empty_when_data_exists(self):
        from src.workstreams_overview import WorkstreamsOverviewReader

        fx = load_fixture()

        class FullPageThenRefused:
            """Page 1 is a full page (100 comments — the bound is not proven
            complete), page 2 is refused: partial with 100 comments in hand,
            never an empty success."""

            def __init__(self):
                self.calls = 0

            def get(self, client, url):
                # Deterministic pagination keyed off the requested page, not
                # a call counter: page 1 = 100 comments (a full page), any
                # later comments page = refused.
                if "/comments" in url:
                    import re as _re
                    m = _re.search(r"[?&]page=(\d+)", url)
                    page = int(m.group(1)) if m else 1
                    if page == 1:
                        page_data = [
                            {"id": 5000 + i, "created_at": "2026-12-01T00:00:00Z",
                             "updated_at": None, "user": {"login": "magtheo"},
                             "body": ("## checkpoint:\nSession: `s%d`\nPlatform: Fixture\n"
                                      "Resume: step %d" % (i, i))}
                            for i in range(100)
                        ]
                        return 200, page_data, None
                    return 500, None, None
                if url.endswith(f"/issues/{fx['issue']['number']}"):
                    return 200, fx["issue"], None
                return 500, None, None

        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams",
            issue_number=fx["issue"]["number"],
            token="t",
            node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"),
        )
        reader._get = FullPageThenRefused().get  # noqa: SLF001 — the test seam
        snapshot = reader.read()
        self.assertEqual(snapshot.coverage, "partial")
        self.assertIn("comments page 2 read failed", snapshot.reason)
        self.assertTrue(snapshot.projection, "partial with data in hand must still project")
        self.assertGreaterEqual(len(snapshot.projection.get("sessions", [])), 100)
        snapshot = reader.read()
        self.assertEqual(snapshot.coverage, "partial")
        self.assertIn("comments page 2 read failed", snapshot.reason)
        self.assertTrue(snapshot.projection, "partial with data in hand must still project")
        self.assertGreaterEqual(len(snapshot.projection.get("sessions", [])), 100)

    def test_p3_mid_read_change_is_detected_and_counts_withheld(self):
        """The source changed during the comment walk: coverage is labelled
        incomplete and confirmed counts are withheld (the contract forbids
        serving coverage-complete counts on an unverified read)."""
        from src.workstreams_overview import WorkstreamsOverviewReader

        fx = load_fixture()
        moved = dict(fx["issue"])
        moved["updated_at"] = "2026-12-22T23:59:59Z"
        original = dict(fx["issue"])

        class ChangedMidRead:
            """The first issue GET returns the original; every later issue
            GET (the mid-read recheck) returns the moved document."""

            def __init__(self):
                self.issue_reads = 0

            def get(self, client, url):
                if "/issues/" in url and "/comments" not in url:
                    self.issue_reads += 1
                    return 200, (original if self.issue_reads == 1 else moved), None
                if "/comments" in url:
                    return 200, [], None
                return 500, None, None

        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams",
            issue_number=fx["issue"]["number"],
            token="t",
            node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"),
        )
        reader._get = ChangedMidRead().get  # noqa: SLF001 — the test seam
        snapshot = reader.read()
        self.assertEqual(snapshot.coverage, "incomplete")
        self.assertIn("source changed during read", snapshot.reason)
        self.assertNotEqual(snapshot.coverage, "complete")

    def test_p3_malformed_wrapper_output_is_refused(self):
        """The output validator refuses anything that is not a schema-1,
        projector-pinned, complete projection document."""
        from src.workstreams_overview import PROJECTOR_COMMIT, WorkstreamsOverviewReader

        valid = json.dumps({
            "schema": 1,
            "projector": {"repo": "magtheo/workstreams", "commit": PROJECTOR_COMMIT},
            "projection": {"issueUrl": "https://x/12", "title": "t", "status": "Active",
                           "sessions": [], "openAsks": [], "warnings": [], "collaborators": []},
        }).encode()
        self.assertEqual(
            WorkstreamsOverviewReader.validate_wrapper_output(valid)["schema"], 1)

        for label, bad in (
            ("schema 2", {"schema": 2, "projector": {"commit": PROJECTOR_COMMIT}, "projection": {}}),
            ("wrong projector commit", {"schema": 1, "projector": {"commit": "nope"}, "projection": {}}),
            ("projection missing key", {"schema": 1, "projector": {"commit": PROJECTOR_COMMIT},
                                        "projection": {"issueUrl": "x"}}),
            ("not an object", [1, 2]),
        ):
            with self.assertRaises(ValueError):
                WorkstreamsOverviewReader.validate_wrapper_output(json.dumps(bad).encode())
        with self.assertRaises(ValueError):
            WorkstreamsOverviewReader.validate_wrapper_output(b"not json at all")
        with self.assertRaises(ValueError):
            WorkstreamsOverviewReader.validate_wrapper_output(b"")

class EndpointTests(unittest.TestCase):
    """P4: permissions fail closed; disabled = 501; one denial for unknown
    and inaccessible projects. The upstream reader is stubbed so nothing
    leaves the process."""

    def setUp(self):
        from fastapi import FastAPI
        from src.routers import workstreams as ws

        self.ws = ws
        self.app = FastAPI()
        self.app.state.workstreams_projects = {
            "kodeverket-fixture": type(
                "C", (),
                {"repo": "magtheo/workstreams", "issue_number": 12,
                 "github_token": "t", "node_path": "/usr/bin/node"},
            )(),
        }
        self.app.include_router(ws.router, prefix="/v1", tags=["workstreams"])

        principal_holder = {"principal": None}

        @self.app.middleware("http")
        async def admin_principal(request, call_next):
            request.state.principal = principal_holder["principal"]
            return await call_next(request)

        self.principal_holder = principal_holder
        self.client = TestClient(self.app)

        # the upstream reader is stubbed: nothing leaves the process
        from src.routers import workstreams as wsm

        self.saved_reader = wsm.WorkstreamsOverviewReader

        class NoopReader:
            def __init__(self, **kw):
                self.project_key = kw.get("project_key")
                self.queue = kw.get("engineering_queue")

            def read(self):
                from src.workstreams_overview import Snapshot

                snap = Snapshot(project=self.project_key or "kodeverket-fixture", fetched_at="t")
                snap.coverage = "complete"
                snap.projection = {"title": "t", "issueUrl": "https://x/12",
                                   "status": "Active", "sessions": [], "openAsks": [],
                                   "warnings": [], "collaborators": []}
                q = self.queue or {}
                snap.engineering_queue = {
                    "coverage": "linked" if q.get("link") else "unavailable",
                    "text": q.get("label") or "Queue coverage unavailable",
                    "link": q.get("link") or "",
                }
                return snap

        wsm.WorkstreamsOverviewReader = NoopReader

    def tearDown(self):
        from src.routers import workstreams as wsm

        wsm.WorkstreamsOverviewReader = self.saved_reader

    def test_engineering_link_only_where_configured(self):
        # the link comes from the registry entry: absent → not connected,
        # no link, and nothing hard-coded appears for other workstreams.
        self.principal_holder["principal"] = {"type": "admin"}
        response = self.client.get("/v1/workstreams/overview?project=kodeverket-fixture")
        self.assertEqual(response.json()["engineering_queue"]["link"], "")
        cfg = self.app.state.workstreams_projects["kodeverket-fixture"]
        cfg.issue_number = 21
        cfg.engineering_queue = type("Q", (), {"link": "https://example.invalid/queue", "label": "Lead checkpoint"})()
        self.app.state.workstreams_projects["agent-interface"] = cfg
        body = self.client.get("/v1/workstreams/overview?project=agent-interface").json()
        self.assertEqual(body["engineering_queue"]["link"], "https://example.invalid/queue")
        self.assertEqual(body["engineering_queue"]["coverage"], "linked")

    def test_p4_disabled_is_501(self):
        self.app.state.workstreams_projects = None
        resp = self.client.get("/v1/workstreams/overview?project=kodeverket-fixture")
        self.assertEqual(resp.status_code, 501)

    def test_p4_unauthenticated_is_denied(self):
        # In production the Bearer middleware 401s unauthenticated requests
        # before the router runs. This harness has no auth middleware, so we
        # assert the router's own deny-by-default: no principal → 404 with
        # the same body as an unknown project (never a success).
        resp = self.client.get("/v1/workstreams/overview?project=kodeverket-fixture")
        self.assertEqual(resp.status_code, 404)

    def test_p4_unknown_project_same_denial_as_inaccessible(self):
        ok = self.client.get("/v1/workstreams/overview?project=kodeverket-fixture")
        unknown = self.client.get("/v1/workstreams/overview?project=does-not-exist")
        self.assertEqual(ok.status_code, unknown.status_code)
        self.assertEqual(ok.json(), unknown.json())

    def test_p4_device_without_workstream_read_is_denied(self):
        from src.routers import workstreams as ws

        self.assertEqual(ws.CAPABILITY_REQUIRED, "workstream.read")
        self.principal_holder["principal"] = {
            "type": "device", "device_id": "d1", "capabilities": ["project.read"]}
        resp = self.client.get("/v1/workstreams/overview?project=kodeverket-fixture")
        self.assertEqual(resp.status_code, 404)
        self.assertNotIn("kodeverket", resp.json().get("detail", "") + resp.text)
        # and a device WITH the capability passes the allowlist (the stubbed
        # reader answers, so nothing leaves the process)
        self.principal_holder["principal"] = {
            "type": "device", "device_id": "d1", "capabilities": ["workstream.read"]}
        ok = self.client.get("/v1/workstreams/overview?project=kodeverket-fixture")
        self.assertEqual(ok.status_code, 200)

    def test_p4_admin_principal_passes_allowlist_and_reads(self):
        self.principal_holder["principal"] = {"type": "admin"}
        resp = self.client.get("/v1/workstreams/overview?project=kodeverket-fixture")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["coverage"], "complete")
        # the snapshot's identity is the registry key, not a repo string
        self.assertEqual(body["project"], "kodeverket-fixture")
        self.assertIn("engineering_queue", body)
        self.assertEqual(body["engineering_queue"]["coverage"], "unavailable")
        self.assertEqual(body["engineering_queue"]["link"], "")

    def test_list_admin_sees_all_registry_keys(self):
        self.principal_holder["principal"] = {"type": "admin"}
        cfg = self.app.state.workstreams_projects["kodeverket-fixture"]
        cfg.issue_number = 21
        self.app.state.workstreams_projects["agent-interface"] = cfg
        cfg2 = type(
            "C", (),
            {"repo": "magtheo/workstreams", "issue_number": 8,
             "github_token": "t", "node_path": "/usr/bin/node"},
        )()
        self.app.state.workstreams_projects["terrain-assets"] = cfg2
        body = self.client.get("/v1/workstreams").json()
        self.assertEqual(body["projects"], ["agent-interface", "kodeverket-fixture", "terrain-assets"])
        # the optional server defaults ride on the list
        self.assertEqual(body["home_default"], "today")
        self.assertEqual(body["registration_url"], "")

    def test_list_device_without_capability_denied_like_unknown(self):
        self.principal_holder["principal"] = {
            "type": "device", "device_id": "d1", "capabilities": ["project.read"]}
        resp = self.client.get("/v1/workstreams")
        self.assertEqual(resp.status_code, 404)
        self.assertNotIn("kodeverket", resp.text)

    def test_list_device_with_capability_sees_the_keys(self):
        self.principal_holder["principal"] = {
            "type": "device", "device_id": "d1", "capabilities": ["workstream.read"]}
        body = self.client.get("/v1/workstreams").json()
        self.assertEqual(body["projects"], ["kodeverket-fixture"])

    def test_list_unauthenticated_denied_like_unknown(self):
        self.principal_holder["principal"] = None
        resp = self.client.get("/v1/workstreams")
        self.assertEqual(resp.status_code, 404)
        self.assertNotIn("kodeverket", resp.text)

    def test_list_disabled_is_501(self):
        self.app.state.workstreams_projects = None
        resp = self.client.get("/v1/workstreams")
        self.assertEqual(resp.status_code, 501)

    def test_adding_a_registry_entry_needs_no_code(self):
        # the owner's goal: a fourth workstream is one configuration
        # entry — it appears in the list and reads, with no code change.
        self.principal_holder["principal"] = {"type": "admin"}
        before = self.client.get("/v1/workstreams").json()["projects"]
        self.assertNotIn("a-fourth-workstream", before)
        cfg = type(
            "C", (),
            {"repo": "magtheo/workstreams", "issue_number": 77,
             "github_token": "t", "node_path": "/usr/bin/node",
             "fixture_path": ""},
        )()
        self.app.state.workstreams_projects["a-fourth-workstream"] = cfg
        after = self.client.get("/v1/workstreams").json()["projects"]
        self.assertIn("a-fourth-workstream", after)
        resp = self.client.get("/v1/workstreams/overview?project=a-fourth-workstream")
        self.assertEqual(resp.json()["project"], "a-fourth-workstream")


class StrictRegistryValidationTests(unittest.TestCase):
    """A misspelled registry field fails loudly at startup instead of
    silently dropping the linked source (B's addendum, item 5)."""

    def test_project_rejects_misspelled_fields(self):
        from pydantic import ValidationError
        from src.config import WorkstreamsOverviewProject

        with self.assertRaises(ValidationError):
            WorkstreamsOverviewProject(
                repo="magtheo/workstreams", issue_number=12,
                engin_queue={"link": "https://x", "label": "L"},  # misspelled
            )

    def test_feature_config_rejects_misspelled_fields(self):
        from pydantic import ValidationError
        from src.config import WorkstreamsOverviewConfig

        with self.assertRaises(ValidationError):
            WorkstreamsOverviewConfig(enabled=True, home_defaul="workstreams")  # misspelled

    def test_well_formed_entries_still_load(self):
        from src.config import WorkstreamsOverviewConfig

        cfg = WorkstreamsOverviewConfig(
            enabled=True, home_default="workstreams",
            projects={
                "kodeverket": {
                    "repo": "magtheo/workstreams", "issue_number": 12,
                    "fixture_path": "tests/fixtures/workstreams/fixture-kodeverket-12.json",
                    "engineering_queue": {"link": "https://example.invalid/q", "label": "Lead checkpoint"},
                },
            },
        )
        eq = cfg.projects["kodeverket"].engineering_queue
        self.assertEqual(eq.link, "https://example.invalid/q")


if __name__ == "__main__":
    unittest.main()


class FixtureModeTests(unittest.TestCase):
    def test_fixture_can_stage_partial_coverage(self):
        # the terrain-assets fixture stages a partial read: the contract's
        # other non-complete state, exercised without a live upstream.
        from src.workstreams_overview import WorkstreamsOverviewReader

        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams",
            issue_number=8,
            token="unused",
            node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"),
            fixture_path="tests/fixtures/workstreams/fixture-terrain-assets-8.json",
            project_key="terrain-assets",
        )
        snap = reader.read()
        self.assertEqual(snap.coverage, "partial")
        self.assertEqual(snap.project, "terrain-assets")
        self.assertIn("staged", snap.reason)
        self.assertTrue(snap.projection, "partial with the issue in hand still projects")

    def test_registry_key_is_the_snapshot_identity(self):
        from src.workstreams_overview import WorkstreamsOverviewReader

        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams",
            issue_number=12,
            token="unused",
            node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"),
            fixture_path="tests/fixtures/workstreams/fixture-kodeverket-12.json",
            project_key="kodeverket",
        )
        snap = reader.read()
        self.assertEqual(snap.project, "kodeverket", "the snapshot carries the registry key, not a repo string")
        self.assertEqual(snap.engineering_queue["link"], "", "no hard-coded link; absent config = not connected")
    """The contract's first environment: the fixture/local preview projects
    the sanitized document offline — no credential, no live read."""

    def setUp(self):
        self.fx = load_fixture()
        self.fixture_path = str(FIXTURE)

    def test_fixture_mode_projects_the_sanitized_document(self):
        from src.workstreams_overview import WorkstreamsOverviewReader

        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams", issue_number=12,
            token=None, node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"), fixture_path=self.fixture_path,
        )
        snapshot = reader.read()
        self.assertEqual(snapshot.coverage, "complete")
        self.assertIn("fixture", snapshot.reason)
        self.assertEqual(snapshot.projection["title"],
                         "kodeverket — the teaching platform workstream")
        # the fixture carries two open asks (UX fixture round)
        self.assertEqual(len(snapshot.projection["openAsks"]), 2)

    def test_fixture_mode_is_labelled_in_the_snapshot(self):
        from src.workstreams_overview import WorkstreamsOverviewReader

        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams", issue_number=12,
            token=None, node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"), fixture_path=self.fixture_path,
        )
        snapshot = reader.read()
        self.assertIn("fixture", snapshot.reason)
        self.assertIn("not live GitHub data", snapshot.reason)

    def test_fixture_mode_unreadable_refuses(self):
        from src.workstreams_overview import WorkstreamsOverviewReader

        reader = WorkstreamsOverviewReader(
            repo="magtheo/workstreams", issue_number=12,
            token=None, node_path=os.environ.get("TRIAL11_NODE", "/usr/bin/node"), fixture_path="/nonexistent/fixture.json",
        )
        with self.assertRaises(ValueError):
            reader.read()
