"""Cockpit v0 — Workstreams overview router (trial 11).

One feature-disabled-by-default endpoint:
    GET /v1/workstreams/overview?project=kodeverket

Contract (docs/agent-interface/build.md §"Cockpit v0 — Operational
visibility", §"2. Add one authenticated read"):
- the project is resolved through server configuration only — no arbitrary
  repo, issue number, path or URL from the client; unknown and inaccessible
  projects get the same denial;
- auth is the existing Bearer middleware (deny by default, even in dev):
  the admin principal passes; a device principal needs the explicit
  `workstream.read` capability — `project.read` alone is not sufficient
  (that case is tested explicitly);
- feature-disabled by default: without `workstreams_overview.enabled: true`
  in config the endpoint answers 501, exactly like /v1/agents before V-052;
- request-scoped complete reads; no cache, no background polling.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, Request

from src.auth import get_principal
from src.config import WorkstreamsOverviewConfig
from src.workstreams_overview import WorkstreamsOverviewReader, read_overview_async

router = APIRouter()

# Server-configured mapping: the ONLY project the client may name, mapped to
# the canonical Workstreams issue. Nothing else is reachable, even for admin.
PROJECT_ALLOWLIST: dict[str, WorkstreamsOverviewConfig] = {}

CAPABILITY_REQUIRED = "workstream.read"


def configure(projects: dict[str, WorkstreamsOverviewConfig]) -> None:
    """Called from main() at startup with the config block (or {})."""
    global PROJECT_ALLOWLIST
    PROJECT_ALLOWLIST = dict(projects)


def _deny(detail: str) -> HTTPException:
    # One consistent denial for unknown and inaccessible projects, so the
    # response never reveals which projects exist.
    return HTTPException(status_code=404, detail=detail)


@router.get("/workstreams/overview")
async def workstreams_overview(
    request: Request,
    project: str = Query(description="the allowlisted project name"),
):
    if not PROJECT_ALLOWLIST:
        # Feature-disabled: no configuration → not deployed (501, like
        # /v1/agents before V-052 flipped its flag).
        raise HTTPException(status_code=501, detail="workstreams overview not deployed")

    cfg = PROJECT_ALLOWLIST.get(project)
    if cfg is None:
        raise _deny("unknown project")

    principal = get_principal(request)
    if principal is None:
        # Unauthenticated requests never reach the principal check with a
        # credential; deny without revealing anything.
        raise _deny("unknown project")
    if principal.get("type") == "device":
        capabilities = principal.get("capabilities") or []
        if CAPABILITY_REQUIRED not in capabilities:
            raise _deny("unknown project")

    reader = WorkstreamsOverviewReader(
        repo=cfg.repo,
        issue_number=cfg.issue_number,
        token=cfg.github_token,
        node_path=cfg.node_path,
        fixture_path=getattr(cfg, 'fixture_path', '') or None,
    )
    snapshot = await read_overview_async(reader)
    return snapshot.to_dict()
