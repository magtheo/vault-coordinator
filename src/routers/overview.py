"""/api/overview — the project overview and its decision recorder."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from src import advisor, builders, dashboard, overview
from src.auth import is_admin

LOOPBACK = {"127.0.0.1", "localhost", "::1"}


def local_or_admin(request: Request) -> None:
    """These routes act with the owner's gh login.

    With the coordinator token the admin principal is enough. Without one
    (standalone page, dev mode) only loopback requests addressed to a
    loopback name are served, which also defeats DNS rebinding.
    """
    if is_admin(request):
        return
    client = request.client.host if request.client else ""
    if client not in LOOPBACK or request.url.hostname not in LOOPBACK:
        raise HTTPException(403, "local access or the coordinator token required")


def own_page(request: Request) -> None:
    """A custom header forces a CORS preflight, so other sites cannot post."""
    if request.headers.get("X-VC-Overview") != "1":
        raise HTTPException(403, "missing X-VC-Overview header")


router = APIRouter(dependencies=[Depends(local_or_admin)])


class Draft(BaseModel):
    target: str
    template: str | None = None
    text: str = ""


class Confirmed(Draft):
    login: str  # the identity shown in the confirmation step
    revision: str  # the target's updatedAt shown in the confirmation step


class Context(BaseModel):
    refs: list[str]


class Question(Context):
    question: str


async def _target(repo: str, number: int) -> dict:
    rec = await overview.fetch_record("issue", repo, number)
    if not rec["ok"]:
        raise HTTPException(502, f"Nothing posted. {rec['error']}")
    return rec["data"]


@router.get("/overview/dashboard")
async def get_dashboard() -> dict:
    return await dashboard.load_dashboard()


@router.get("/overview/builders")
async def get_builders() -> dict:
    """Separate from the dashboard so a slow runtime never delays the records."""
    return await builders.load_builders()


@router.get("/overview/advisor")
async def get_advisor() -> dict:
    return advisor.status(overview.load_settings())


@router.post("/overview/advisor/context", dependencies=[Depends(own_page)])
async def advisor_context(context: Context) -> dict:
    """What would be shared, rebuilt from live reads. Sends it nowhere."""
    return {"text": dashboard.context_text(await dashboard.load_dashboard(), context.refs)}


@router.post("/overview/advisor/ask", dependencies=[Depends(own_page)])
async def advisor_ask(question: Question) -> dict:
    settings = overview.load_settings()
    if not advisor.status(settings)["ready"]:
        context = ""  # refuse before reading anything
    else:
        context = dashboard.context_text(await dashboard.load_dashboard(), question.refs)
    try:
        return await advisor.ask(settings, question.question, context)
    except advisor.AdvisorUnavailable as exc:
        raise HTTPException(exc.status, str(exc))


def _prepare(draft: Draft) -> tuple[str, int, str]:
    try:
        repo, number = overview.parse_target(draft.target)
        return repo, number, overview.compose_body(draft.template, draft.text)
    except ValueError as exc:
        raise HTTPException(422, str(exc))


async def _login() -> str:
    try:
        return await overview.gh_login()
    except overview.GhError as exc:
        raise HTTPException(502, f"gh unreachable: {exc}")


@router.get("/overview")
async def get_overview() -> dict:
    return await overview.load_overview()


@router.get("/overview/page")
async def get_page() -> dict:
    """Headings and targets; no gh call, so the recorder works if reads fail."""
    settings = overview.load_settings()
    return {
        "workstreams": [
            {"id": w["id"], "name": w["name"], "purpose": w.get("purpose") or "",
             "project": bool(w.get("project")),
             "repos": sorted({*w.get("repos", []),
                              *(settings["records"][k][1] for k in w.get("reviews", []))})}
            for w in settings.get("workstreams", [])
        ],
        **{k: settings[k] for k in
           ("title", "mission", "cycle_heading", "design_heading", "later_text", "targets")},
        "review_lead": settings["review"]["lead"],
        "review_name": settings["review"]["name"],
        "tracking_heading": settings["tracking"]["heading"],
    }


@router.get("/overview/tracking")
async def get_tracking() -> list[dict]:
    return await overview.load_tracking()


@router.get("/overview/board")
async def get_board(ref: str, path: str) -> dict:
    # A data URL, so the page can fetch it with its bearer token like any JSON.
    try:
        png = await overview.load_board(ref, path)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    except overview.GhError as exc:
        raise HTTPException(502, str(exc))
    return {"src": "data:image/png;base64," + png}


@router.get("/overview/ack")
async def get_ack(target: str, comment_url: str, login: str) -> dict:
    try:
        repo, number = overview.parse_target(target)
    except ValueError as exc:
        raise HTTPException(422, str(exc))
    return await overview.load_ack(repo, number, comment_url, login)


@router.post("/overview/decision/preview", dependencies=[Depends(own_page)])
async def preview(draft: Draft) -> dict:
    """Step 1: what would be posted, where, and as whom. Writes nothing."""
    repo, number, body = _prepare(draft)
    login, record = await _login(), await _target(repo, number)
    return {"login": login, "repo": repo, "number": number, "body": body,
            "title": record.get("title") or "", "revision": record["updatedAt"]}


@router.post("/overview/decision", dependencies=[Depends(own_page)])
async def post_decision(confirmed: Confirmed) -> dict:
    """Step 2: post exactly one comment."""
    repo, number, body = _prepare(confirmed)
    if await _login() != confirmed.login:
        raise HTTPException(409, "gh login changed since confirmation; review again")
    if (await _target(repo, number))["updatedAt"] != confirmed.revision:
        raise HTTPException(409, "the target changed since you reviewed it; review again")
    try:
        url = await overview.post_comment(repo, number, body)
    except overview.GhTimeout:
        raise HTTPException(
            504, f"gh timed out: the comment may or may not exist. Check {repo}#{number} before retrying."
        )
    except overview.GhError as exc:
        raise HTTPException(502, f"not posted: {exc}")
    return {"url": url, "repo": repo, "number": number, "login": confirmed.login,
            "posted_at": overview.now_iso()}
