# Agent operations across hosts

[Operator dashboard](operator-dashboard.md) · Target design. [Read architecture](architecture.md) and [authority](authority.md) apply. No runtime installation or controls are authorized.

## Inspect one objective across many runs

Resolve the project's configured host from the [project registry](https://github.com/magtheo/dev-blueprint/blob/main/roles/projects.yaml). Treat dev-server and yoga as independent. Prefer Orca for project bots and conversations and qualified Archon workflows for repeatable work. Do not infer that either route is open from configuration. The [agent registry](../../src/agents/registry.py) and [run routes](../../src/routers/agents.py) are integration points. Prove capabilities per backend, project and host.

Start with outcome, responsible lead and advisor, progress against criteria, remaining work and next trigger. Expand to assignments, sessions, attempt IDs, active host, limits, elapsed time, observed resource use, logs and terminal receipts. Label missing measurements. Separate waiting for capacity, waiting for a decision, a lost connection and a failed job.

A role can persist while its process sleeps. On an eligible event the responsible lead reconciles effects and decides what can proceed within existing grants. The execution service enforces admission. A browser refresh must neither start nor duplicate work. See [objective continuation](https://github.com/magtheo/dev-blueprint/pull/273) for the candidate recovery model.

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
