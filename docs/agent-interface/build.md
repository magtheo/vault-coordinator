# Building the first read view

[Design index](vision.md) · [Evidence contract](architecture.md) · [Review criteria](roadmap.md)

**Conditional proposal.** Only follow this path if Theo selects visibility in [#264](https://github.com/magtheo/dev-blueprint/issues/264) and authorizes implementation. The [handoff trial](connector.md) can be evaluated independently. A useful first result would let Theo open the right Kodeverket decision from his phone and return to the relevant conversation in under a minute.

## Where the changes belong

Keep one application. Within Vault Coordinator, put source adapters behind a read service shared by the PWA and any later agent tools. Names below are proposed paths.

| Component | Responsibility | Boundary |
|---|---|---|
| `src/workstreams/github.py` | Fetch the allowlisted workstream issue, labels and all comments with stable IDs and timestamps. | Read-only credentials. No arbitrary repository or URL input. |
| `src/workstreams/projection.py` | Validate the result of the pinned upstream projector. Preserve evidence links, warnings, open asks and session associations. | No independent interpretation of event Markdown. |
| `src/workstreams/overview.py` | Join the authorized lead queue, project references and selected workstreams using explicit links. Return the [read model](architecture.md#candidate-contract). | No writes to the queue. No heuristic membership or approval. |
| `src/routers/workstreams.py` | Resolve the principal, authorize the project and return the filtered view. Register in [main.py](../../src/main.py). | No source credentials in the response. No action routes. |
| `frontend/src/components/WorkstreamOverview.tsx` | Render [Today and detail](experience.md) from one response. Integrate in [App.tsx](../../frontend/src/App.tsx). | React Query keys include identity and scope. Clear on sign-out or revocation. Exclude private data from offline caches. |
| Later, `src/agents/directory.py` | Match an attached session to a qualified host observation. | Never activate, rebind or message a session during a read. |

Keep the queue reader in its owning project or reuse its existing export. Verify the source format and stable request identifiers before writing an adapter. If there is only an unstructured checkpoint, show a source link and mark structured coverage unavailable. Never build a queue from prose. The [Kodeverket checkpoint](https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/kodeverket.md) alone qualifies only for link mode. For request cards, first verify a structured source maintained by the queue owner with stable IDs, revision, disposition and evidence links. No new export is assigned by this proposal. Dev Blueprint retains policy and the investment decision. Workstreams retains event semantics. Archon continues to own engineering execution.

## Small changes that can be reviewed separately

### 1. Prove the join offline

Capture sanitized examples for one queue revision, a repeated mention, an independent advisor question and a missing second page. Use the [regression cases](roadmap.md#regression-examples). Compare the resulting IDs and links with a hand-checked list. Expect one queue decision, one separate question and a visible coverage gap when a page is missing. Keep incomplete data out of confirmed counts.

Use the upstream [project(issue, comments)](https://github.com/magtheo/workstreams/blob/main/src/workstreams.mjs) directly in a fixture harness. Pin a reviewed commit and record it alongside fixture results. For a live Python integration, first check whether the target host can run that version of Node. A small wrapper could take a single JSON object on stdin and return a versioned projection on stdout. Use a fixed executable, no shell, bounded input, deadline and output validation. Never execute code fetched during a request. If packaging the upstream module is impractical, keep a direct GitHub link until an upstream export is agreed.

Check sessions, openAsks, warnings, collaborators and source links against upstream fixtures. A waiting label alone creates no question. The generated overview is never an input event. Do not expose raw comment history by default.

### 2. Add one authenticated read

Proposed first route is `GET /v1/workstreams/overview?project=kodeverket`. Resolve the project through server configuration. Reject missing principals before checking permissions, including in development. Require explicit read permission and a server-side principal-to-project allowlist that denies by default. Test that a device with only `project.read` cannot read the project. Fail closed if auth is unconfigured. Use a consistent denial for inaccessible and unknown projects. Return partial coverage for an authorized source outage. Never expose inaccessible items in totals or error messages.

Start with request-scoped reads. If necessary, add reconstructible caching following [projects_overview.py](../../src/routers/projects_overview.py). Test unauthenticated, wrong project, revoked device, provider denial, timeout and a cold rebuild. Confirm zero outbound mutations. A source with uncertain access must withhold cached private fields.

### 3. Put the result on Today

Start with source health and a verified resume link. Without the structured source, show the checkpoint link and “Queue coverage unavailable”, with no inferred count. Test this fallback separately from the first-decision card. Expand details in place. Use a narrow phone viewport, large text and keyboard navigation. Exercise partial coverage, a changed queue revision on return and a detached conversation. No automatic refresh may open an external application.

Compare direct links and the proposed view on matched recovery tasks. Record elapsed time, wrong turns, correct final destination and upkeep per completed task. Retain individual failures. Stop if direct links work as well. Disable the view and route, withdraw its credentials and discard any cache to roll back.

### 4. Consider additional readers only after a useful result

Qualify one Orca host before another. Test host loss, a session replacement and a terminal restart. Offer read-only agent tools only where repeated lookups justify integration. Neither step enables sending. Track approved implementation work in [TASKS.md](../../TASKS.md) under the existing V-number convention. Keep review evidence in the owning qualification issue and link it from [agent-interface](https://github.com/magtheo/workstreams/issues/21).
