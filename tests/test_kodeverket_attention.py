import os
import unittest
from unittest.mock import patch

import httpx
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

from src.auth import set_principal
from src.routers import kodeverket_attention as pilot

NEW = "291a8d44559257b7adae5a471eff44d83c0abf95"
OLD = "ecb74932"
QUEUE = f"""## Owner queue
### Q-54 · decide · raised 2026-12-17 · [PR #416]({pilot._PR_LINK}) · item 21
Merge PR #416 on the existing reviews, or request a fresh-head re-confirmation? Both reviews in hand; all checks green at {OLD}.

## Active handoff
Later prose mentions a confirmation; all checks green at {NEW}.
"""


class KodeverketAttentionTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(pilot.router, prefix="/api")

        @app.middleware("http")
        async def principal(request: Request, call_next):
            if request.headers.get("Authorization") == "Bearer test-admin":
                set_principal(request, {"type": "admin"})
            return await call_next(request)

        self.client = TestClient(app)
        self.url = "/api/pilots/kodeverket-attention"
        self.admin = {"Authorization": "Bearer test-admin"}

    def check(self, *, queue=QUEUE, sha=NEW, pr_status=200, state="open"):
        calls = []

        def upstream(request):
            calls.append(request)
            self.assertEqual(request.method, "GET")
            self.assertEqual(request.url.host, "api.github.com")
            self.assertEqual(request.headers["Authorization"], "Bearer test-read")
            if request.url.path == pilot._CHECKPOINT:
                self.assertEqual(request.url.params["ref"], "state")
                return httpx.Response(200, text=queue)
            self.assertEqual(request.url.path, pilot._PR)
            return httpx.Response(pr_status, json={
                "head": {"sha": sha},
                "number": 416,
                "state": state,
                "base": {"repo": {"url": pilot._REPO_URL}},
            })

        async_client = httpx.AsyncClient
        with (
            patch.dict(os.environ, VAULT_KODEVERKET_READ_TOKEN="test-read"),
            patch.object(pilot.httpx, "AsyncClient", side_effect=lambda **kw: async_client(
                transport=httpx.MockTransport(upstream), **kw
            )),
        ):
            response = self.client.get(self.url, headers=self.admin)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        self.assertEqual(len(calls), 2)
        self.assertNotIn("test-read", response.text)
        self.assertNotIn("Later prose", response.text)
        result = response.json()
        self.assertEqual(result["checkpoint_url"], pilot._SOURCE_LINK)
        self.assertEqual(result["pr_url"], pilot._PR_LINK)
        return result

    def test_matching_short_sha(self):
        result = self.check(queue=QUEUE.replace(OLD, NEW[:8]))
        self.assertEqual(result["status"], "matches")
        self.assertEqual(result["confirmed_actionable"], 1)

    def test_mismatch_retains_queue_citation_not_later_prose(self):
        result = self.check()
        self.assertEqual(result["status"], "changed")
        self.assertEqual(result["confirmed_actionable"], 0)
        self.assertEqual(result["cited_sha"], OLD)
        self.assertEqual(result["observed_sha"], NEW)
        self.assertEqual(result["recorded_question"], "Merge PR #416 on the existing reviews, or request a fresh-head re-confirmation?")

    def test_unavailable_head_and_closed_pr_do_not_resolve_ask(self):
        for data in [{"pr_status": 403}, {"sha": "invalid"}, {"state": "closed"}]:
            with self.subTest(data=data):
                result = self.check(**data)
                self.assertEqual(result["status"], "unknown")
                self.assertEqual(result["confirmed_actionable"], 0)
                self.assertEqual(result["cited_sha"], OLD)
                self.assertIsNone(result["observed_sha"])

    def test_missing_queue_or_wrong_pr_is_not_empty_or_approved(self):
        for queue in ["## Owner queue\nNothing in the expected format", QUEUE.replace("#416]", "#415]")]:
            with self.subTest(queue=queue):
                result = self.check(queue=queue)
                self.assertEqual(result["status"], "unknown")
                self.assertEqual(result["confirmed_actionable"], 0)
                self.assertIsNone(result["cited_sha"])
                self.assertEqual(result["observed_sha"], NEW)

    def test_unknown_question_format_does_not_count(self):
        result = self.check(queue=QUEUE.replace(OLD, NEW[:8]).replace("Merge PR #416 on", "Other text"))
        self.assertEqual(result["status"], "unknown")
        self.assertIsNone(result["recorded_question"])
        self.assertEqual(result["confirmed_actionable"], 0)

    def test_default_disabled_no_upstream_fetch(self):
        with (
            patch.dict(os.environ, VAULT_KODEVERKET_READ_TOKEN=""),
            patch.object(pilot, "_read_sources") as read,
        ):
            self.assertEqual(self.client.get(self.url, headers=self.admin).json(), {"status": "disabled"})
            read.assert_not_called()

    def test_no_admin_no_upstream_fetch(self):
        with (
            patch.dict(os.environ, VAULT_KODEVERKET_READ_TOKEN="test-read"),
            patch.object(pilot, "_read_sources") as read,
        ):
            self.assertEqual(self.client.get(self.url).status_code, 403)
            read.assert_not_called()

    def test_no_write_route(self):
        self.assertEqual(self.client.post(self.url, headers=self.admin).status_code, 405)


if __name__ == "__main__":
    unittest.main()
