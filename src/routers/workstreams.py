"""Cockpit v0 — Workstreams overview router (trial 11).

Two feature-disabled-by-default endpoints:
    GET /v1/workstreams              — the registry keys the caller may read
    GET /v1/workstreams/overview?project=<key>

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

CAPABILITY_REQUIRED = "workstream.read"


def configure(projects: dict[str, WorkstreamsOverviewConfig]) -> None:
    """Kept for symmetry with the agents router; the live gate is
    request.app.state.workstreams_projects set in main()'s lifespan."""
    return None


def _queue_from(cfg) -> dict | None:
    # The entry's linked source, tolerant of the pydantic model, a plain
    # dict, or a test stub. Absent/empty → None (not connected).
    q = getattr(cfg, "engineering_queue", None)
    if not q:
        return None
    if isinstance(q, dict):
        link, label = q.get("link") or "", q.get("label") or ""
    else:
        link = getattr(q, "link", "") or ""
        label = getattr(q, "label", "") or ""
    if not link:
        return None
    return {"link": link, "label": label}


def _deny(detail: str) -> HTTPException:
    # One consistent denial for unknown and inaccessible projects, so the
    # response never reveals which projects exist.
    return HTTPException(status_code=404, detail=detail)


def _authorized_keys(request: Request) -> list[str]:
    # The registry keys the calling principal may read, under the same
    # rules as the overview: the feature must be on; unauthenticated and
    # under-capable principals get the identical denial as an unknown
    # project, so nothing about the registry leaks.
    projects = getattr(request.app.state, "workstreams_projects", None)
    if not projects:
        # Feature-disabled: no configuration → not deployed (501).
        raise HTTPException(status_code=501, detail="workstreams overview not deployed")
    principal = get_principal(request)
    if principal is None:
        raise _deny("unknown project")
    if principal.get("type") == "device":
        capabilities = principal.get("capabilities") or []
        if CAPABILITY_REQUIRED not in capabilities:
            raise _deny("unknown project")
    return sorted(projects.keys())


@router.get("/workstreams")
async def workstreams_list(request: Request):
    # The registry keys the caller may read — and only the keys. The
    # optional server defaults for the home screen and the registration
    # link ride along; they are configuration, not per-workstream data.
    keys = _authorized_keys(request)
    meta = getattr(request.app.state, "workstreams_meta", None) or {}
    return {
        "projects": keys,
        "home_default": meta.get("home_default") or "today",
        "registration_url": meta.get("registration_url") or "",
    }


@router.get("/workstreams/overview")
async def workstreams_overview(
    request: Request,
    project: str = Query(description="the registry key to read"),
):
    projects = getattr(request.app.state, "workstreams_projects", None)
    if not projects:
        # Feature-disabled: no configuration → not deployed (501, like
        # /v1/agents before V-052 flipped its flag).
        raise HTTPException(status_code=501, detail="workstreams overview not deployed")

    cfg = projects.get(project)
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
        # The snapshot's identity is the registry key; the linked source,
        # if any, comes from the entry itself. No identity logic here.
        project_key=project,
        engineering_queue=_queue_from(cfg),
    )
    snapshot = await read_overview_async(reader)
    return snapshot.to_dict()
