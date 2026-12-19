# Workstreams — future projection and navigation

Status: proposal, conditional on the workstream pilot (review on 2026-12-23). Documentation only; no application implementation or deployment is authorized.

## Ownership and scope

[magtheo/workstreams](https://github.com/magtheo/workstreams) is the canonical convention. Its [registry pilot issue](https://github.com/magtheo/workstreams/issues/1) owns the design rationale and pilot results. Consult the [current convention](https://github.com/magtheo/workstreams/blob/main/skills/manage-workstreams/SKILL.md) and [projector](https://github.com/magtheo/workstreams/blob/main/src/workstreams.mjs) when evaluating the [agent interface proposal](../agent-interface/vision.md).

**GitHub issues and their comments are authoritative.** This supersedes the vault-note storage and coordinator-only write proposal in [PR #1](https://github.com/magtheo/vault-coordinator/pull/1). No workstream notes folder, note CRUD, checksum locks, git synchronization, second registry, or mandatory coordinator write path. Authorized agents can maintain their records directly in GitHub. The coordinator remains an optional presentation/integration layer under the [existing ownership invariants](../design/invariants.md); engineering authority is unchanged.

## Useful findings from the previous investigation

The [original investigation, pinned at 08b172d](https://github.com/magtheo/vault-coordinator/blob/08b172db638dfa4983b7c4a8c2fc8108da9b015d/docs/workstreams/design.md), preserves the full December 15 host observations. The following remain relevant, but are historical evidence rather than new live verification.

- **Deployment/auth:** coordinator served locally on port 8650, via Tailscale TLS (unauthenticated request returned 401) and phone tunnel. Existing bearer and enrolled-device authentication; device principals limited to `/v1/*`. Revalidate on implementation; prefer narrowly scoped device capabilities for capture, not an admin token in a browser extension.
- **Orca 1.4.308, dev-server:** `orca worktree ps --json` listed 115 worktrees with worktree IDs, paths, display names, activity, linked issues/PRs and agents. `orca agent list --json` listed 58 sessions with agent IDs, workspace and activity. `orca terminal list --json` listed 9 live terminals with handles, worktree/tab IDs and connection data.
- **Identity:** worktree and agent IDs predating the current process provide evidence of persistence across app restarts; terminal handles appear incarnation-scoped. No restart experiment was performed. A subsequent agent report identified its own workspace and session; general self-identification and the exact lifetime/namespace of its reported ID remain unqualified. Match exact verified identities, not titles or paths alone.
- **Navigation:** `orca worktree activate --worktree <selector>`, terminal focus/switch and selectors were identified, not exercised. Activation can wake a workspace; navigation must be an explicit user action, not a discovery side effect. Resolve ephemeral handles on demand.
- **Yoga:** only the local host was registered on dev-server; the remote machine entry was unreachable (V-072). Revalidate transport; no automatic pairing or recovery is implied.
- **Vault:** historical investigation found a single-host, local-only vault without synchronization. This no longer affects workstream storage. No unrelated vault or service changes are proposed.

## Projection contract

Use the upstream `project(issue, comments)` result at a tested revision. Fetch the full issue including labels and all comment pages. Consume structured session history, `openAsks`, warnings and the upstream `unresolvedRecords` logic. Avoid a second parser or scraping the rendered overview. Keep source permalinks and the observed revision for diagnosis. A waiting label that disagrees with the structured asks warrants a visible warning. A free-text mention of a blocker or PR cannot create an owner request.

Use repository and issue number for identity, the code for navigation and the owner's intention for context. A reference to a lead is a link only. An attachment records a session even when its runtime cannot be reached. For several sessions, offer each accepted resume point with its own timestamp. Never flatten them into one inferred instruction.

An owner may include ordinary links under an optional “Related workstreams” heading with a short reason for each, such as “shared host qualification”. Show direct links only. No recursive import, automatic backlink, status inheritance or new event format. Preserve owner-authored plans and checklists as context. The [dashboard](../agent-interface/experience.md) links to them without scheduling the items.

## Conditional integration

| Component | Responsibility / reusable code |
|---|---|
| GitHub projection | Read workstream issues, comments and labels with pagination; derive session associations, latest relevant checkpoints and owner asks from the canonical convention. Preserve history and disagreement. |
| Orca discovery | Read-only host observations via `src/machines_cache.py` and `src/adapters/machines.py` patterns. Match exact host/environment/session identifiers; include workspace locators. Unreachable is stale/unknown, not detached. |
| Workstream view | Reuse `src/routers/projects_overview.py` and existing React PWA patterns; list, search, expand evidence and resume links, show discovered unattached sessions. Persistent role references may be ordinary links. |
| Explicit actions | Route permitted registration, attachment, checkpoint or lifecycle operations to GitHub; refresh projections, verify results, avoid duplicate retries. Use least-privilege credentials and existing auth patterns. No local authoritative writes. |
| Browser capture | Optional active-tab URL/title capture to authenticated coordinator; no transcript collection, GitHub token in extension, or unrelated browsing history. Ordinary conversation links only. |

The interface does not assign agent roles, automatically register workstreams, coordinate execution, or replicate the engineering owner queue. Read-only discovery never starts agents or alters their runtime. Label and comment reads may race; display uncertainty instead of inventing state.

## Order and open checks

If [#264](https://github.com/magtheo/dev-blueprint/issues/264) selects the overview, start with a small read-only GitHub projection and PWA view. Defer live Orca discovery until qualified. Test pagination, identifier matching, restart behavior, stale sources, mobile navigation and cache reconstruction. Only then consider explicit write actions, remote yoga discovery and capture as justified. Qualify credential scope and device permissions before enabling writes.

Use the existing convention and pilot results rather than creating a new schema or instruction set here. No polling frequency, new service, implementation estimate, or build commitment is established by this document.
