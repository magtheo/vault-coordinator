# Read architecture and evidence contract

[Proposal](vision.md) · Candidate interfaces only. The [ownership invariants](../design/invariants.md) continue to apply.

## Fit with the existing application

Use the existing FastAPI service, SQLite cache and React PWA if selected. Extend Today in `frontend/src/App.tsx` with a small overview component. Reuse aggregation patterns in `src/routers/projects_overview.py`. Keep existing project attention results such as failed jobs, host outages and overdue tasks distinct from owner decisions. Reuse the observation pattern of `src/machines_cache.py` and `src/adapters/machines.py` for qualified hosts only. Existing machine access does not establish Orca access.

The data path is source reader → validated snapshot → permission-filtered projection → list or detail. Store reconstructible observations and existing permitted relationships only. Deleting the cache must leave every decision, checkpoint and session association recoverable from its source.

## Product and workstream relationships

For the [operator dashboard](operator-dashboard.md), distinguish the product project from a checkout or workstream registry entry. A capability can draw evidence from multiple changes. A workstream can span areas. Join only explicit source references and check access before exposing names, counts or links. Preserve source revision, observation time and environment separately. Never present the latest candidate as the accepted or deployed version solely because it is newer.

## Source map

| Source | Identity and observation | Limits |
|---|---|---|
| Lead queue and checkpoint | Project + queue ID + explicit revision or pinned source version, request, disposition, permalink | Digest mentions are context. Recheck the queue before reporting disposition. |
| Project config and area plans | Repository + path + revision, lead and explicit dependencies | A dependency link cannot grant authority. |
| GitHub issue, PR, needs-human signal | Repository + issue or PR number, source URL, updated time, head SHA where applicable | Checks and labels convey their own state only. |
| Workstreams | Repository + issue number, comment permalink, canonical session and question references | Use the [canonical projection](../workstreams/design.md). Keep unresolved records visible. |
| Archon attention, holds and runs | Qualified instance + run or hold ID, observation time | Read existing watch sources where permitted. An unreachable instance yields unknown. |
| Orca and web chats | Verified host + environment + session ID, or user-supplied conversation URL | Navigation only. No title matching, transcript collection or implied reachability. |

## Adding a project

Resolve explicit references from authorized sources. Project records own vision, capability descriptions, definitions and evidence. Workstreams owns continuity, the project registry supplies host and role references, conversation providers own thread identity and executors own run receipts. The coordinator owns permitted relationships and rebuildable observations. Keep configuration keys, project identity and workstream issue identity distinct.

Discover available areas, methods, conversations, workflows, viewers and authority independently. Missing optional integrations should degrade only their own sections. Check permissions before traversal, counts, previews and caching. A deep link cannot grant access. Revalidate on action and reconcile the source receipt before changing the displayed outcome.

Test by adding an unfamiliar project through configuration, including one shared issue, a renamed area, a restricted conversation and a missing evaluator. Expect no hard-coded names, hidden counts, guessed joins or fabricated success. Decide storage and adapter schemas after this read-only exercise.

## Consistency rules

1. Enumerate required sources for the selected scope before reading. Distinguish unsupported, denied, failed, incomplete and stale observations from fresh ones. Include the last successful check, latest attempt and source modification time separately. Age is measured from observation, never from the age of the underlying decision. Define freshness budgets per reader before a trial.
2. Fetch all pages into staging, deduplicate repeated source IDs and verify the source version where possible. If labels, issue body or comments change during collection, retry a bounded read or mark incomplete. Publish atomically per source. Preserve the previous complete snapshot with its old timestamp after a failure if access remains valid. Cross-source reads have independent times.
3. Collapse duplicate observations only by exact source identity or explicit equivalence to the same authoritative request. A queue revision supersedes an older one only when established by the source. Keep its history. Show a separate advisor question if it asks for a different decision about the same PR. Flag ambiguous overlaps for inspection. Never use title similarity.
4. For revision-bound requests compare the requested candidate revision with the current target head separately from source version and request identity. On mismatch or unknown binding, show “Needs reconciliation” with evidence links and exclude it from confirmed actionable totals. A fresh read cannot renew an old decision.
5. Preserve negative evidence. If a digest mentions work absent from the queue, show a discrepancy with both links. If two answers conflict, show both and the recorded disposition. Never infer permission, completion or absence from silence.
6. Apply access checks before counts, joins, search, links and caching. Never serve previously authorized private data after access is lost. Omit restricted details, redact errors and partition caches by principal and scope. A source outage must remain visible without revealing another principal’s records.

## Candidate contract

One read model can support a PWA and later a separately scoped agent client. Example logical reads are `overview(project)`, `workstream(repo, number)`, `request(project, id)` and `sources(scope)`. They are proposed operations, with no endpoints installed. Each item carries a source reference and each response carries source coverage. Illustrative partial result:

```json
{
  "project": "example",
  "coverage": "partial",
  "sources": [
    {"id":"queue","health":"fresh","observedAt":"2026-12-19T09:42:00Z","version":"r12"},
    {"id":"runs","health":"unreachable","observedAt":"2026-12-19T08:25:00Z","attemptedAt":"2026-12-19T09:42:00Z"}
  ],
  "requests": [
    {"id":"example/Q-17","revision":"2","source":"queue","kind":"owner-decision",
     "state":"open","text":"Choose the review scope","url":"https://example.org/queue/r12#Q-17"}
  ],
  "runs": null
}
```

Here null means unknown. An empty array means the complete read returned no matching rows. Clients must inspect coverage before making a global claim. Detail links use validated destinations and stable IDs. Render source text as untrusted content. A link or instruction in a comment cannot invoke a tool.

## Boundaries to verify before building

Pin a compatible version of the workstreams projector and compare fixture output with upstream. Qualify the read identity, device access and project allowlist. Keep provider credentials server-side. No arbitrary host commands, browser control or general URL fetching. An optional MCP adapter could expose the same scoped reads with identical redaction and evidence links. It would require separate review and would have no send, approval or execution operation.

Test a cold rebuild, page failure, concurrent edit, revoked access, cross-project ID collision and two clients with different permissions. Compare visible results and direct source links, including the unknown states, against the same captured inputs.

## Responsibilities for proposed handoffs

Use the [assignment view](assignments.md) to expose evidence behind recommendations. A judgment can propose a choice. Only the applicable enforced checks can admit an action.

| Responsibility | Mechanism |
| --- | --- |
| Retrieve authorized records and applicable role instructions | Deterministic source reads |
| Resolve known identities and check permissions | Exact identifiers and enforced scope checks |
| Interpret the assignment, select relevant knowledge and suggest perspectives | Agent judgment with source references |
| Compose a minimal handoff and flag uncertainty | Agent judgment, reviewed in preview |
| Validate references | Deterministic checks for presence, revision and access where possible. A valid link does not establish a claim. |
| Enforce delivery limits and record results if separately approved | Transport checks, duplicate protection and explicit receipts |

Keep generation outside the read API. A recommended recipient is never a routing instruction.

## Optional advisor boundary

The [assistant](assistant.md) receives selected references through a permission-filtered read. Treat its output as a proposed operation. A future application service would resolve the principal and target again, enforce policy and return a source receipt to both PWA and MCP clients. Keep credentials outside model context. The coordinator retains no authoritative transcript or mailbox.

External [computer-use adapters](computer-use.md) belong to separately qualified hosts. Keep arbitrary desktop and browser commands off the coordinator API. Disabling the advisor must leave Today and source links functional.

## Two independent execution hosts

Target topology, subject to per-host qualification. Reuse [project placement](https://github.com/magtheo/dev-blueprint/blob/main/roles/projects.yaml) and existing admission rules. No second project registry.

| Concern | dev-server | yoga |
| --- | --- | --- |
| Execution | Local Orca and Archon instance, local credentials and authoritative run store | Separate local Orca and Archon instance, credentials and run store |
| Shared visibility | Proposed Vault Coordinator host and optional private mailbox | Scoped client over Tailscale and source of authorized observations |
| Failure | Loss of the dashboard or hub removes visibility or delivery | Work already admitted should continue where local dependencies permit |

Key runs and holds by verified host, Archon instance and native ID. Keep session and mailbox identifiers separate. Show each source’s observation time. Two equal run IDs on different hosts must produce separate rows. Test by disconnecting one fixture host and restoring it. Only that source should lose freshness. Reconcile against its own store after reconnect.

The dashboard reads each authorized source independently. If a host is unreachable, mark it unknown and keep permitted last observations dated. Never redirect work, copy credentials or restart a run on the other host. A host move requires an explicit project procedure. In particular, the intended yoga placement does not open Waydown’s ordinary execution route. Routing between a project's lead and its Orca advisor stays inside that host's Orca ([Dev Blueprint #264](https://github.com/magtheo/dev-blueprint/issues/264)). See [messaging](messaging.md) for the optional shared service for participants outside Orca.
