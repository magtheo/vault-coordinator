# Workstream registry — design

> Status: proposal (investigation 2026-12-15, dev-server live system).
> Investigation only; no application code changed in this PR.

## 0. Open questions for Theo

1. **Yoga transport for Orca discovery.** Orca on dev-server has only a
   `local` host registered; no saved environment for yoga, and the
   machines registry's `laptop` entry is unreachable today (V-072).
   *Recommendation:* extend the `machine-status` gate (ADR 009) with a
   read-only `orca` verb that runs `orca --json` commands on the host,
   and reuse the MachinesCache poll pattern. If yoga is still
   unreachable over SSH, discovery waits on that fix — don't pair a
   remote runtime just for this.
2. **Extension auth: admin token vs device enrollment.** Devices are
   blocked from `/api/*` and only reach `/v1/*` within their capability
   set. *Recommendation:* start with the admin bearer token (same as the
   PWA's `localStorage` prompt; tailnet-only TLS already gates the
   network), put the workstream surface under `/v1/`, and mint a device
   principal with `workstream.read/write` caps only if the extension
   grows beyond capture/focus.
3. **Agent write path.** Agents attach sessions and write checkpoints —
   but through what? *Recommendation:* agents never touch the files;
   they call `POST /v1/workstreams/{id}/checkpoint` (and `/attach`) and
   the coordinator is the only writer, so provenance + scoped git
   commits + idempotency keys hold. Same discipline as scratchpads.
4. **Unattached-session matching.** Join by exact stored ids only
   (`orcaSessionId` / `worktreeId` in note frontmatter) — no fuzzy name
   matching. *Recommendation:* anything not exactly referenced by a
   workstream note shows in "Unattached"; sessions whose worktree
   vanished surface as stale links, never auto-pruned.
5. **Live-state freshness.** *Recommendation:* MachinesCache-style
   background poll of `orca worktree ps --json` every 60 s (30 s like
   machines is fine too); PR/issue state only on demand (expand), via
   `gh`/URL — never cached into notes.
6. **Note id space.** Workstream notes in a new top-level `workstreams/`
   vault folder, added to `notes.include_dirs` so they also appear in
   the normal notes index. *Recommendation:* keep the existing
   `vault:note:{sha1}` ids and derive the workstream `id` field from the
   filename slug; the coordinator's `_resolve`-style path mapping stays
   the only id→path join.

## 1. Decisions (made, restated for the record)

- One workstream = one markdown note with frontmatter in the vault's
  `workstreams/` folder; the note is the only writable copy. Fields:
  `id, title, project, intention, state, links/sessions, resume`.
- Live state (Orca session status, PR status) lives only in the
  coordinator's cache — never in notes.
- Vault Coordinator is the integration layer over the notes, not their
  owner (existing invariant #1 applies unchanged).
- States: `active, waiting-on-me, waiting-external, paused, done,
  dropped` — set explicitly, never inferred.
- Agents may attach their own session and write checkpoints (with
  provenance); only Theo changes `intention`, marks `done`/`dropped`, or
  deletes.
- Development work never depends on this system being up.
- Components: workstream API; read-only Orca discovery (dev-server +
  yoga); PWA workstream view with "Unattached sessions"; MV3 Chromium
  extension (capture current tab URL+title, reopen/focus registered
  chats, no page-content reading); small CLI + agent skill
  (`attach-current`, `checkpoint`).

## 2. Findings

### 2.1 Vault Coordinator — what is deployed

- systemd **user** unit `vault-coordinator.service`: `uvicorn
  src.main:app --host 127.0.0.1 --port 8650` from
  `~/Documents/repos/vault-coordinator` at `main` `3655564`, tree clean.
  Drop-ins: env file, graceful-stop (10 s SSE cap), restart-guard
  (60 s), `Restart=always` (D037-B), 15-min liveness probe.
- Exposed two ways, both already working:
  - **Tailscale:** `tailscale serve` binds
    `https://dev-server.tail2abb10.ts.net:8650 → 127.0.0.1:8650`
    (valid LE tailnet cert; `curl` without token → 401).
  - **Phone:** `wg-fwd-8650.service` socat `10.127.127.1:8650 →
    127.0.0.1:8650` over wg-kompakt (plain HTTP inside the tunnel).
- Auth (`src/auth.py`, `src/main.py` middleware): admin bearer token
  (config `auth_token`) + device principals (Ed25519 enroll → challenge
  → activate, admin approval, capability bundles incl.
  `standard+writes`). Devices: `/v1/*` only.
- Runs alongside (all fine, unrelated): bridge.service (Multica
  projector, separate vault `/srv/vaults/bridge/Generated`), archon,
  hermes gateways, code-server, ntfy, vikunja, radicale.

**Reusable** (map to planned components):

| Planned component | Existing code |
|---|---|
| Workstream note model | `src/notes.py` — file-authoritative walk, flat frontmatter parse, sha256 checksum-guarded write, `create_note_file` with frontmatter + collision suffix; `src/adapters/vault.py` `_git` scoped-commit helper (`git add <file>` only) |
| Workstream API | `src/routers/vault.py` scratchpad pattern (idempotency keys, `asyncio.to_thread` for git); `/v1` feature-flag fail-closed pattern (V-048) |
| Orca discovery cache | `src/machines_cache.py` (background poll, snapshot, age, pull-to-refresh) + `src/adapters/machines.py` gate transport (local subprocess vs `ssh -o BatchMode`) |
| Workstream view join | `src/routers/projects_overview.py` (read-only join of tasks+sessions+jobs+git, attention model) |
| Project picker | `src/workspaces.py` registry + `GET /v1/projects` joins (`vault:project:{slug}`) |
| Session/checkpoint provenance | `src/agents/` port + registry + watcher (settle → alert → SSE) patterns; V-053/V-057 idempotent mutation ledger |
| PWA workstream view | `frontend/` React+Vite PWA, 15 files, bearer token in `localStorage` (`api.ts`), view-state tabs in `App.tsx` (159 lines) |
| Extension auth | device enrollment flow (`src/routers/devices.py`, `scripts/devices.py` CLI) — optional, see OQ 2 |

**Dead / stale:**

- `machines:` registry entry `laptop` is unreachable (V-072, open).
- Syncthing folder "LifeOS Vault" points at `~/Documents/LifeOS`, which
  **does not exist** — stale folder config; Syncthing is not the vault
  sync.
- Front-door doc claims repo-sync.py runs via crontab `*/30`; the
  user crontab no longer has it and `Vault/scripts/` no longer contains
  it. The two-writer concern it addressed is gone (coordinator commits
  only files it wrote, historically).
- `coord-qual/` is the qualification harness (ws-N sandboxes, resident
  runs) — not part of the deployed service; out of scope.
- Hermes cron jobs remain paused (parked by front-door plan).

### 2.2 Vault sync

There is **no sync layer**. The vault is a single-host Obsidian LifeOS
at `dev-server:~/Documents/Vault`: git-versioned **local-only** (no
remote, no push; front-door doc §2 and verified: `git remote -v` is
empty), backups manual to MEGA. Laptop edits happen through code-server
or the PWA (scratchpads / notes API), not through file sync.

Consequence: Vault Coordinator can write workstream notes **directly**
— same trust boundary as the notes/scratchpad writes it already does:
UTF-8 write, `git add <rel>` + pathspec-scoped commit (`vault:` /
`workstream:` prefix), optimistic checksum lock so an Obsidian edit
between read and write yields 409 + fresh body instead of a lost
update. No conflict domain exists beyond the two existing writers.

### 2.3 Orca on dev-server (CLI `orca` = orca-ide 1.4.308)

Desktop app + serve runtime running (pid restarted today; runtime
`ready`). All commands below verified live, read-only:

- **`orca worktree ps --json`** — 115 worktrees. Per worktree:
  `worktreeId` (`repoId::path`), `repo`, `path`, `branch`,
  `displayName`, **`comment`** (readable; 15 set today; writable via
  `worktree set --comment`), `workspaceStatus`, `isActive`,
  `lastActivityAt`, `linkedIssue`/`linkedPR` (38 set), `agents[]`
  (each with `orcaSessionId`, `state` incl. `done`/`running`,
  `agentType`, `prompt`, `lastAssistantMessage`), `liveTerminalCount`,
  `lastOutputAt`, `preview`, `status`.
- **`orca agent list --json`** — 58 sessions: `orcaSessionId` (UUID),
  `kind` chat|terminal, `agent` (opencode/omp/…), `state`, `worktreeId`,
  `workspace`, `title`, `lastAssistantMessage`, `updatedAt`.
- **`orca terminal list --json`** — 9 live: `handle` (`term_…`),
  `ptyId` (contains `serve-<uuid>` incarnation), `worktreeId`, `tabId`,
  `title`, `connected`, `writable`, `lastOutputAt`, `preview`.
- **ID stability:** agent `orcaSessionId`s and worktree ids are
  **durable** — the current Orca process is ~6 h old but lists sessions
  with `updatedAt` 22 days back and worktree activity 35 days back, so
  these survive app restarts. Terminal `handle`s carry an
  `incarnationId`/serve-scoped pty — treat as **ephemeral**; re-resolve
  terminals by `worktreeId` from `terminal list` when needed.
  (Terminal-handle survival across restart was not directly observed —
  no restart was performed; the incarnation naming is the evidence.)
- **Selectors** make stable addressing easy: `id:`, `name:`,
  `branch:`, `issue:`, `path:`, `active`.
- **Focus is supported**: `orca worktree activate --worktree <sel>`
  (opens worktree in the desktop window, wakes a sleeping recipe VM),
  `orca terminal switch/focus --terminal <handle>`,
  `orca file open <path> --focus`. Not executed during this
  investigation (would change desktop state).
- **Hosts:** `orca host list` shows only `local` (dev-server); no saved
  remote environment for yoga (`orca environment list` empty).

Also present: `orca search` (full-text agent sessions), `worktree set
--comment/--workspace-status/--unread` — candidates for a future
"write resume-point into Orca" nicety, out of scope.

### 2.4 Extension access (laptop, Tailscale)

- Zero new infrastructure needed: the coordinator is already served at
  `https://dev-server.tail2abb10.ts.net:8650` via tailscale serve
  (tailnet-only, valid cert). MV3 extension: `host_permissions` for
  that origin, `fetch` with `Authorization: Bearer …`, `chrome.tabs`
  (`activeTab` or `tabs`) for URL+title — no page-content reading, so
  no content scripts.
- Minimum auth = bearer token in `chrome.storage.local`. Admin token
  works on `/api` + `/v1`; a device token (enrollment exists, CLI
  supported) is the least-privilege option but only reaches `/v1/*` —
  which is where the workstream surface should live anyway (OQ 2).
- The PWA already proves the pattern end-to-end (same origin, same
  token flow, installed PWA on phone + laptop).

## 3. Components and rough size

| # | Component | Location | Rough size |
|---|---|---|---|
| 1 | Workstream note model + CRUD | `src/workstreams.py` (reuses `notes.py` frontmatter/git helpers) | ~250 lines + ~250 test |
| 2 | Workstream API `/v1/workstreams` (+ attach / checkpoint, feature flag, caps) | `src/routers/workstreams.py` | ~180 + ~200 test |
| 3 | Orca adapter + cache (dev-server local) | `src/adapters/orca.py` + `OrcaCache` (MachinesCache pattern) | ~200 |
| 4 | Yoga discovery (gate verb + machines config) | machine repo `machine-status` + `adapters/orca.py` ssh path | ~60 |
| 5 | PWA Workstreams view (list/detail + Unattached) | `frontend/src/` new view + tab | ~250–350 |
| 6 | CLI + agent skill (`attach-current`, `checkpoint`) | `scripts/workstreams.py` + skill markdown | ~120 + skill |
| 7 | MV3 extension (capture + focus) | new sibling dir `extension/` or own repo | ~200–300 |

## 4. Build order

1. **Notes layer** (component 1): `workstreams/` folder, frontmatter
   schema, CRUD with checksum lock + scoped commits. Test on a scratch
   vault; then manually seed 2–3 real workstreams.
2. **Orca adapter + cache on dev-server** (component 3): read-only
   `worktree ps` / `agent list` poll; join against stored ids →
   Unattached list. Nothing else depends on yoga.
3. **API** (component 2): `/v1/workstreams` read + state transitions +
   attach/checkpoint (agent-capability gated, idempotent). Feature flag
   fail-closed.
4. **PWA view** (component 5): workstreams tab, state chips, unattached
   sessions, resume line visible without expanding.
5. **Extension** (component 7): capture tab → attach to workstream
   (pick via API); "focus" = open registered URL or `worktree activate`
   via a thin coordinator endpoint (or local CLI on dev-server only).
6. **CLI + skill** (component 6): `attach-current` (bind current Orca
   session to a workstream), `checkpoint` (append provenance-stamped
   checkpoint block).
7. **Yoga discovery** (component 4): last, and only when the machines
   `laptop` reachability question (V-072) is settled.

Steps 5–7 are independent of each other; 2–4 are the critical path.
