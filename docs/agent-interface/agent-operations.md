# Agent operations across hosts

[Operator dashboard](operator-dashboard.md) · Target design. [Read architecture](architecture.md) and [authority](authority.md) apply. No runtime installation or controls are authorized.

## Inspect one objective across many runs

Resolve the project's configured host from the [project registry](https://github.com/magtheo/dev-blueprint/blob/main/roles/projects.yaml). Treat dev-server and yoga as independent. Prefer native Orca for the first supervised workstream, including agent coordination and existing authorized execution paths. Archon is optional for qualified repeatable workflows. Do not infer that either route is open from configuration. The [agent registry](../../src/agents/registry.py) and [run routes](../../src/routers/agents.py) are integration points. Prove capabilities per backend, project and host.

Start with outcome, responsible lead and advisor, progress against criteria, remaining work and next trigger. Expand to assignments, sessions, attempt IDs, active host, limits, elapsed time, observed resource use, logs and terminal receipts. Label missing measurements. Separate waiting for capacity, waiting for a decision, a lost connection and a failed job.

A role can persist while its process sleeps. On an eligible event the responsible lead reconciles effects and decides what can proceed within existing grants. Display only demonstrated enforcement; a signed grant authenticates authorization but does not by itself enforce execution limits. A browser refresh must neither start nor duplicate work. See [objective continuation](https://github.com/magtheo/dev-blueprint/pull/273) for the candidate recovery model.

## Controls to qualify separately

Show the permitted actor, affected scope, current authority, irreversible effects, confirmation and source receipt. Below are candidate requests, never implied permissions.

| Scope | Request and responsible party | Confirmation and recovery |
| --- | --- | --- |
| Project | Owner suspends new starts or revises limits | Admission service confirms affected hosts. Report partial coverage and list continuing runs. Resume rechecks grants. |
| Workstream or objective | Owner pauses direction, changes priorities or revises scope | Record disposition and affected assignments. Explicitly distinguish an owner pause from host enforcement. |
| Agent | Authorized lead proposes steering, replacement or retirement | Verify target and response. Reconcile jobs and access before replacement. A sent message proves no change of assignment. |
| Execution | Authorized operator requests cancellation or retry | Wait for terminal evidence. Show residual side effects. Retry needs fresh eligibility and a distinct attempt. |
| Verification | Authorized evaluator requests rerun or flags invalid evidence | Preserve original history. Show the new result against the selected build. |
| Messaging | Designated route owner disables a route | Confirm enforcement, pending messages and already delivered items. Disabling cannot recall a delivery. |
| Resources | Authorized host operator changes approved capacity | Report effective limits and current use. Do not assume existing jobs were preempted. |

When the target cannot be reached, show last contact, pending request and recovery path. Never claim success from a local click or blindly repeat a timed-out command.

## Evidence needed before enabling controls

Using separately approved disposable fixtures, distinguish disconnect, executor crash, host reboot and dashboard outage. Reconcile receipts, running processes, revisions and budgets before allowing continuation. Simulate a lost acknowledgment and revoked authority. Verify no duplicate dispatch, cross-host fallback or silent continuation outside limits. Check the case where one host confirms suspension and the other is unreachable.

Still open are supported Orca identity and wake mechanisms, authenticated host access, Archon process survival, capacity enforcement and where each command can be conclusively acknowledged. Resolve these by observation before offering the corresponding action.

## Routing visibility

### Three levels of detail

- **Today** shows one action per unresolved owner decision, with the consequence of waiting, recommendation, evidence and originating conversation. An agent waiting on another agent stays in the workstream unless owner intervention is actually required.
- **Workstream** groups exchanges by the responsibility they serve. Show the requested outcome, current assignee, outstanding response, dependent work and what can continue. Keep replaced sessions and earlier answers in history.
- **Operations** filters by project, stream, role, host, message purpose, age and failure. Explain why a route was selected, which rule allowed or blocked it, its limits and who can disable it. Show source time and coverage. Suppress inaccessible records and counts.

### Delivery and work are different observations

Display each attempt against its original request. Distinguish delivery evidence, acknowledgment, actual work, result and confirmed disposition. Missing evidence means unknown. Never resolve a decision because a message was read. A correction or stale revision preserves earlier results and identifies remaining work. Reconstruct these facts from provider, project, checkpoint and executor records. Avoid a second task queue.

| Observation | Expected handling |
| --- | --- |
| Mail to a stopped worker | Identify the unresolved assignment and responsible lead. Check for effects and a verified successor. No automatic new worker or duplicate dispatch. |
| Lost acknowledgment | Inspect the receipt and checkpoint first. Retry the same request only under the route's rules. |
| Advisor raises a contract gap | Lead checks affected deliveries and integration evidence. Surface one owner choice only if intent or authority is missing. |
| Repeated disagreement | Show the disputed point, positions, remaining round limit and escalation destination. Apply the route's stop rule. |
| Route revoked, expired or ambiguous | Stop new sends. Show queued and previously delivered items separately. Keep unfinished responsibilities visible. |
| Host unreachable | Mark the impacted observations stale. Leave unrelated hosts independently observable. Do not silently reroute. |

A future disable control must name the route, actor, scope and pending effects. Require an enforcement receipt before claiming it stopped. The [Trial 10 revision proposal](https://github.com/magtheo/dev-blueprint/pull/314) defines its own retry and escalation rules. Do not generalize its timing to other routes.

### Does routing help?

Compare similar journeys by owner minutes, manual relays, missed or duplicate asks, incorrect recipients, unanswered obligations and time to resolution. Count repeated consultations and idle wakeups as overhead. A quiet inbox with incomplete source coverage is inconclusive. Compare outcomes against the approved contract and integrated result before declaring a time saving.
