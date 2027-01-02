"""Workstreams overview read model (Cockpit v0, trial 11).

Connects the pinned Workstreams projector
(`vendor/workstreams/workstreams-26b97da.mjs`, upstream
magtheo/workstreams@26b97da `src/workstreams.mjs`) to the coordinator's
read model, per docs/agent-interface/build.md §"Cockpit v0 — Operational
visibility" and §"Prove the join offline":

- request-scoped complete reads: the canonical issue, labels and all
  comments (bounded: 20 pages × 100 comments); reaching the bound without
  proving completeness is **partial**, never empty;
- the projector runs as a fixed executable (an absolute Node path, no
  shell) over a bounded stdin document with a deadline and output
  validation; code is never fetched during a request;
- the projection is returned as a typed, versioned snapshot with source
  health (attempt/last success, freshness, reason). Snapshots are never
  cached: every call re-reads.

Everything here is deny-by-default: without configuration, without the
read credential, or on any upstream error the caller gets a snapshot with
`coverage: "unavailable"` (or `partial`) and a reason — never an empty
success, never raw transcript content, and never data beyond what the
projector produced.
"""

from __future__ import annotations

import asyncio
import json
import subprocess
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

# Contract budgets (v0 defaults; adjustable only on measured need).
COMMENT_PAGES_MAX = 20
COMMENTS_PER_PAGE = 100
OVERALL_DEADLINE_SECONDS = 10.0
FETCH_TIMEOUT_SECONDS = 8.0
WRAPPER_TIMEOUT_SECONDS = 5.0
MAX_WRAPPER_OUTPUT_BYTES = 8 * 1024 * 1024

PROJECTOR_COMMIT = "26b97da6b28326440fe452e4e6190af734e29e96"
WRAPPER_PATH = (Path(__file__).resolve().parent / "workstreams_wrapper.mjs").resolve()


@dataclass
class Snapshot:
    """What the UI renders. `coverage` is one of:
    complete | partial | unavailable. `reason` explains anything not
    complete. Source times distinguish unknown from zero."""

    project: str
    schema: int = 1
    coverage: str = "unavailable"
    reason: str = ""
    fetched_at: str = ""
    projector: dict[str, Any] = field(default_factory=dict)
    projection: dict[str, Any] = field(default_factory=dict)
    engineering_queue: dict[str, Any] = field(
        default_factory=lambda: {
            # no hard-coded link: the linked source, if any, comes from the
            # registry entry; without one the queue is simply not connected.
            "coverage": "unavailable",
            "text": "Queue coverage unavailable",
            "link": "",
        }
    )

    def to_dict(self) -> dict[str, Any]:
        return {
            "schema": self.schema,
            "project": self.project,
            "coverage": self.coverage,
            "reason": self.reason,
            "fetched_at": self.fetched_at,
            "projector": self.projector,
            "projection": self.projection,
            "engineering_queue": self.engineering_queue,
        }


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class WorkstreamsOverviewReader:
    """Request-scoped reader for one allowlisted workstream."""

    def __init__(
        self,
        *,
        repo: str,
        issue_number: int,
        token: str | None,
        node_path: str,
        base_url: str = "https://api.github.com",
        fixture_path: str | None = None,
        project_key: str | None = None,
        engineering_queue: dict[str, Any] | None = None,
    ):
        self.repo = repo
        self.issue_number = issue_number
        self.token = token or ""
        self.node_path = node_path
        self.base_url = base_url.rstrip("/")
        # The snapshot's project identity is the registry key the caller
        # addressed — never a repo string, so routes and links stay keyed.
        self.project_key = project_key
        # Optional linked source from the registry entry: {"link", "label"}.
        # Absent → the queue is not connected (no link, no invented one).
        self.engineering_queue_cfg = engineering_queue
        # Fixture/local-preview mode (the contract's first environment): a
        # sanitized document is projected offline — no credential, no live
        # private-source read. The snapshot reason is labelled fixture.
        self.fixture_path = fixture_path or None

    # --- upstream reads (bounded, request-scoped) -------------------------

    def _headers(self) -> dict[str, str]:
        headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "vault-coordinator-workstreams",
        }
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def _get(self, client: httpx.Client, url: str) -> tuple[int, Any, httpx.Response]:
        resp = client.get(url, headers=self._headers(), timeout=FETCH_TIMEOUT_SECONDS)
        if resp.status_code == 200:
            try:
                return resp.status_code, resp.json(), resp
            except ValueError:
                return resp.status_code, None, resp
        return resp.status_code, None, resp

    def load_fixture(self) -> tuple[dict[str, Any], list[dict[str, Any]], str | None, str | None]:
        path = Path(self.fixture_path or "")
        try:
            document = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as err:
            raise ValueError(f"fixture unreadable: {err}") from err
        issue = document.get("issue")
        comments = document.get("comments")
        if not isinstance(issue, dict) or not isinstance(comments, list):
            raise ValueError("fixture document must carry issue and comments")
        label = "fixture preview: sanitized offline document (not live GitHub data)"
        # A fixture may stage a partial read (the contract's other
        # non-complete state) for previews and tests: {"coverage": "partial",
        # "coverage_reason": "..."} in the document itself. Nothing is added
        # to the response contract; partial already exists there.
        hint = document.get("coverage")
        if hint == "partial":
            reason = document.get("coverage_reason") or "fixture preview: staged partial read"
            return issue, comments, f"{label} — {reason}", "partial"
        return issue, comments, label, None

    def fetch_issue_and_comments(
        self,
    ) -> tuple[dict[str, Any] | None, list[dict[str, Any]] | None, str | None, bool]:
        """Returns (issue, comments, partial_reason, changed). comments is
        None when the read is incomplete; [] when the source genuinely has
        none. In fixture mode the sanitized document is returned and labelled
        in the reason; changed is always False there (no live source)."""
        if self.fixture_path:
            issue, comments, label, _hint = self.load_fixture()
            return issue, comments, label, False
        deadline = time.monotonic() + OVERALL_DEADLINE_SECONDS
        issue: dict[str, Any] | None = None
        comments: list[dict[str, Any]] = []
        partial_reason: str | None = None
        changed = False
        with httpx.Client(base_url=self.base_url) as client:
            code, data, resp = self._get(client, f"/repos/{self.repo}/issues/{self.issue_number}")
            if code == 404:
                return None, None, "upstream: issue not found"
            if code in (401, 403):
                return None, None, "upstream: credential denied"
            if code != 200 or data is None:
                return None, None, f"upstream: issue read failed (HTTP {code})"
            issue = data

            page = 1
            while page <= COMMENT_PAGES_MAX:
                if time.monotonic() > deadline:
                    partial_reason = "overall time budget reached mid-read"
                    break
                code, data, resp = self._get(
                    client,
                    f"/repos/{self.repo}/issues/{self.issue_number}/comments"
                    f"?per_page={COMMENTS_PER_PAGE}&page={page}",
                )
                if code != 200 or data is None:
                    partial_reason = f"comments page {page} read failed (HTTP {code})"
                    break
                comments.extend(data)
                if len(data) < COMMENTS_PER_PAGE:
                    break  # proven complete: a short page ends the list
                page += 1
            else:
                partial_reason = (
                    f"comment bound reached ({COMMENT_PAGES_MAX} pages × "
                    f"{COMMENTS_PER_PAGE}) without proving completeness"
                )
            # Mid-read change detection (P3): the source must not have moved
            # while the comments were walked. One bounded re-read; a moved
            # issue — or a recheck that cannot verify — withholds confirmed
            # counts (the contract: an unverifiable read is not a confirmed
            # one).
            if issue is not None and not partial_reason:
                if time.monotonic() > deadline:
                    changed = True
                    partial_reason = "overall time budget reached before the mid-read recheck"
                else:
                    code, reread, resp = self._get(
                        client, f"/repos/{self.repo}/issues/{self.issue_number}")
                    if code == 200 and isinstance(reread, dict):
                        if reread.get("updated_at") != issue.get("updated_at"):
                            changed = True
                            partial_reason = (
                                "source changed during read (issue.updated_at moved); "
                                "confirmed counts withheld"
                            )
                    else:
                        changed = True
                        partial_reason = f"mid-read recheck failed (HTTP {code})"
        if issue is None:
            return None, None, partial_reason or "upstream: issue read failed", changed
        if partial_reason:
            # partial/incomplete: keep every comment read so far — the
            # projection is computed over the data read so far and labelled
            # partial or incomplete, never empty, never silently confirmed.
            return issue, comments, partial_reason, changed
        return issue, comments, None, changed

    # --- projector invocation (fixed executable, bounded, validated) ------

    def run_wrapper(self, issue: dict[str, Any], comments: list[dict[str, Any]]) -> dict[str, Any]:
        document = json.dumps(
            {"issue": issue, "comments": comments}, ensure_ascii=False
        ).encode("utf-8")
        if len(document) > 8 * 1024 * 1024:
            raise ValueError("wrapper input exceeds the 8 MiB bound")
        proc = subprocess.run(
            [self.node_path, str(WRAPPER_PATH)],
            input=document,
            capture_output=True,
            timeout=WRAPPER_TIMEOUT_SECONDS,
            shell=False,
            cwd="/",
        )
        if proc.returncode != 0:
            raise ValueError(
                "workstreams wrapper refused the input: "
                + proc.stderr.decode("utf-8", "replace").strip()[:200]
            )
        return self.validate_wrapper_output(proc.stdout)

    @staticmethod
    def validate_wrapper_output(stdout: bytes) -> dict[str, Any]:
        """Output validation per the contract: versioned, projector-pinned,
        complete. Any deviation is a refusal, never partial data."""
        if len(stdout) > MAX_WRAPPER_OUTPUT_BYTES:
            raise ValueError("wrapper output exceeds the 8 MiB bound")
        try:
            parsed = json.loads(stdout.decode("utf-8"))
        except json.JSONDecodeError as err:
            raise ValueError(f"wrapper output is not valid JSON: {err}") from err
        if not isinstance(parsed, dict) or parsed.get("schema") != 1:
            raise ValueError("wrapper output is not a schema-1 projection document")
        projector = parsed.get("projector") or {}
        if projector.get("commit") != PROJECTOR_COMMIT:
            raise ValueError("wrapper output names an unexpected projector commit")
        projection = parsed.get("projection")
        if not isinstance(projection, dict):
            raise ValueError("wrapper output carries no projection object")
        for key in ("issueUrl", "title", "status", "sessions", "openAsks", "warnings", "collaborators"):
            if key not in projection:
                raise ValueError(f"projection is missing '{key}'")
        return parsed

    # --- entry point -------------------------------------------------------

    def read(self) -> Snapshot:
        snapshot = Snapshot(project=self._project_name(), fetched_at=_now())
        try:
            issue, comments, error, changed = self.fetch_issue_and_comments()
        except httpx.TimeoutException:
            error, changed = "upstream: read timed out", False
        except httpx.HTTPError as err:
            error, changed = f"upstream: {err.__class__.__name__}", False
        if issue is None:
            snapshot.reason = error or "upstream: read failed"
            return snapshot
        try:
            document = self.run_wrapper(issue, comments or [])
        except (ValueError, subprocess.TimeoutExpired, OSError, json.JSONDecodeError) as err:
            snapshot.reason = f"projector: {err}"
            return snapshot
        snapshot.projector = document.get("projector", {})
        snapshot.projection = document.get("projection", {})
        # The linked source, when the registry entry configures one; the
        # default (absent) stays "not connected" with no link.
        if self.engineering_queue_cfg:
            snapshot.engineering_queue = {
                "coverage": "linked" if self.engineering_queue_cfg.get("link") else "unavailable",
                "text": self.engineering_queue_cfg.get("label") or "Engineering checkpoint",
                "link": self.engineering_queue_cfg.get("link") or "",
            }
        # error is set exactly when the read was partial (the issue is in
        # hand, the comment set is not proven complete): partial is never
        # empty — the projection is computed over the data read so far.
        # Fixture mode is complete by document: the sanitized offline
        # document is the whole source, labelled in the reason.
        if self.fixture_path:
            _, _, label, hint = self.load_fixture()
            if hint == "partial":
                snapshot.coverage = "partial"
                snapshot.reason = label
            else:
                snapshot.coverage = "complete"
                snapshot.reason = error or "fixture preview"
        elif changed:
            # the source moved mid-read or the walk could not be re-verified:
            # confirmed counts are withheld (the contract: an unverifiable
            # read is never a confirmed one).
            snapshot.coverage = "incomplete"
            snapshot.reason = error or "source changed during read"
        elif error:
            snapshot.coverage = "partial"
            snapshot.reason = error
        else:
            snapshot.coverage = "complete"
            snapshot.reason = ""
        return snapshot

    def _project_name(self) -> str:
        return self.project_key or self.repo


async def read_overview_async(reader: WorkstreamsOverviewReader) -> Snapshot:
    """The wrapper is a blocking subprocess; keep it off the event loop."""
    return await asyncio.to_thread(reader.read)
