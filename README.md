# Vault Coordinator

Integration platform that connects external task systems (Vikunja, Git repos) with calendar scheduling (Radicale/CalDAV) and notifications (ntfy).

It is the server half of a two-part personal system — the other half is the
[Kompakt-Interface](https://github.com/magtheo/Kompakt-Interface) Android
client (Mudita Kompakt e-ink phone).

## Architecture

The coordinator owns **one thing**: typed relationships between entities from different systems. Everything else — task state, calendar events, repository content — lives in its authoritative system and is projected read-only into the coordinator.

```
Phone (Kompakt app / PWA)
    ↓ WireGuard tunnel (or Tailscale / LAN)
Vault Coordinator (FastAPI + SQLite)
    ├── Relationship DB (coordinator-owned)
    ├── Projection Cache (read-only mirrors)
    └── Notification Engine → ntfy
         ↓
    Vikunja · Radicale · Git repos · LLM/agent backends (Hermes, OpenCode, Warren)
```

Key invariants: the coordinator never edits a cached projection as if it were
authoritative; scheduling is idempotent (client `request_id` + deterministic
event UID); calendar writes are registry-scoped (`writable: true` calendars
only, enforced by the API).

## Status

Working software, actively developed — entity sync, capture pipeline,
calendar scheduling, reminders, alert-stream SSE, chat, voice transcription,
agent backends, and a PWA frontend are implemented and running in production
(single-user). See `TASKS.md` for the task history (V-001…V-074+) and
`docs/design/` for the frozen design.

## Operator dashboard

The app's home. It reads live GitHub records and shows, per workstream and in
this order: its purpose, now / next / later, what needs you, who is building,
and every other record (collapsed, each listed once). Every item links to its
record and says when it was read. It reads and writes only through your local
`gh` CLI (no tokens in the app). The only write is an issue comment you
confirm; it cannot edit or close issues, merge, or dispatch agents.

Needs Python 3.11+, Node 20+ and an authenticated `gh` (`gh auth status`).
Standalone, with no other services:

```bash
git clone https://github.com/magtheo/vault-coordinator.git
cd vault-coordinator
cp overview.example.json overview.local.json   # edit; skip if you have the ~/.config file
./scripts/overview.sh      # then open http://127.0.0.1:8655/overview
```

`PORT=9000 ./scripts/overview.sh` changes the port. The server binds
127.0.0.1 only. In the full coordinator the same dashboard is the PWA's Home
tab, behind the usual bearer token (`gh` must be authenticated for the user
running the service).

### Configuration

Repos, issue numbers and labels live in a local JSON file that is never
committed (`overview.local.json`, `~/.config/vault-coordinator/overview.json`,
or `$VC_OVERVIEW_CONFIG`). See `overview.example.json`.

- `workstreams[]`: `id`, `name`, `purpose` (one line shown first), `repos`
  (open pull requests and drafts), optional `focus` and `later`, `plan` (an
  approved issue with `**Phase N — title**` lines, plus `phase_pr_pattern` to
  find each phase's pull request by title), `reviews`, `queue`, `project`.
  The `project` workstream shows the project page's `rows` as now / next, under
  the same names; `queue` titles join its "later" line.
- `runtime.command`: the local agent runtime's JSON worktree listing, for the
  builders list (agent kind, task and workspace titles, linked pull request,
  state, age; never prompts or transcripts). Sessions join a workstream by repo
  name; `runtime_repos` on a workstream overrides which names. A session counts
  as active only if it had activity in the last 30 minutes; otherwise it is
  shown as idle. 5 s timeout, loaded separately from records.
- `advisor`: `enabled` (default `false`), `provider`, `model`. **No model is
  wired**: there is no provider client, so enabling it calls nothing.

### Behaviour

- **Needs you** is one list, computed once and shown on the home, workstream and
  project pages: drafts that ask for approval and have none recorded, and
  reviews with batches ready and no stage-2 acceptance. Each says what is asked
  and quotes what the record says is waiting on it (or says it does not say).
- A draft is **superseded** (listed, marked, never asked about) when its title
  names an earlier cycle than the approved plan's, or it is the "contract for PR
  #N" of a closed or merged pull request in the plan's repository.
- Drafts are issues whose title or first lines say draft or awaiting approval.
  Approval is read from comments (an owner approval or "Approval record"
  headline), never from the title.
- "Respond…" opens the form under the item itself. The bottom form preselects a
  record only inside a workstream or project. "Approve" requires text.
- Each read times out after 5 s and is retried once; then the banner names what
  is missing from the page, and counts say "at least". Nothing is cached. The
  comment post is never retried.
- After posting, the page polls that issue every 60 s while open. "Responded"
  needs a comment from a **different GitHub account**; agents that comment
  through your own account are counted but do not flip the state.

Offline proof of the dashboard join and rendering:
`.venv/bin/python -m pytest tests/test_dashboard.py` (after `npm ci` in
`frontend/`; recorded synthetic fixtures, no GitHub access).

## Quickstart

Backend (Python 3.11+):

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp config.example.yaml config.yaml   # then fill in tokens/passwords
uvicorn src.main:app --host 127.0.0.1 --port 8650
```

Frontend (React + TypeScript + Vite PWA):

```bash
cd frontend && npm install && npm run dev
```

Tests — the suite mixes pytest-style files with plain-module suites
(run individually, no pytest collection); this runs both:

```bash
.venv/bin/python scripts/run_all_tests.py
```

All credentials are env-var substituted in `config.yaml` (see
`config.example.yaml`); the config file is git-ignored.

## Key Documents

- **[Agent interface and workstream dashboard](docs/agent-interface/vision.md)** — design proposal, pending pilot review
- **[Invariants (frozen v0.1)](docs/design/invariants.md)** — the rules of the game
- **[Vertical Slice Plan (frozen v0.1)](docs/design/vertical-slice-plan.md)** — phased implementation plan
- `docs/plans/` — per-task implementation plans

## Stack

- **Backend:** FastAPI + SQLite + APScheduler
- **Frontend:** React + TypeScript + Vite (PWA)
- **Integrations:** Vikunja API, CalDAV (Radicale), Git (TASKS.md), ntfy, agent backends (Hermes API server, OpenCode, Warren)

## License

Apache License 2.0 — see [LICENSE](LICENSE).
