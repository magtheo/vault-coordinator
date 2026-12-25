# Follow a request through to resolution

[Agent operations](agent-operations.md) · Proposed views for the [communication model](https://github.com/magtheo/dev-blueprint/pull/309). [Authority](authority.md) and existing project rules govern effects.

## Three levels of detail

- **Today** shows one action per unresolved owner decision, with the consequence of waiting, recommendation, evidence and originating conversation. An agent waiting on another agent stays in the workstream unless owner intervention is actually required.
- **Workstream** groups exchanges by the responsibility they serve. Show the requested outcome, current assignee, outstanding response, dependent work and what can continue. Keep replaced sessions and earlier answers in history.
- **Operations** filters by project, stream, role, host, message purpose, age and failure. Explain why a route was selected, which rule allowed or blocked it, its limits and who can disable it. Show source time and coverage. Suppress inaccessible records and counts.

## Delivery and work are different observations

Display each attempt against its original request. Distinguish delivery evidence, acknowledgment, actual work, result and confirmed disposition. Missing evidence means unknown. Never resolve a decision because a message was read. A correction or stale revision preserves earlier results and identifies remaining work. Reconstruct these facts from provider, project, checkpoint and executor records. Avoid a second task queue.

| Observation | Expected handling |
| --- | --- |
| Mail to a stopped worker | Identify the unresolved assignment and responsible lead. Check for effects and a verified successor. No automatic new worker or duplicate dispatch. |
| Lost acknowledgment | Inspect the receipt and checkpoint first. Retry the same request only under the route's rules. |
| Advisor raises a contract gap | Lead checks affected deliveries and integration evidence. Surface one owner choice only if intent or authority is missing. |
| Repeated disagreement | Show the disputed point, positions, remaining round limit and escalation destination. Apply the route's stop rule. |
| Route revoked, expired or ambiguous | Stop new sends. Show queued and previously delivered items separately. Keep unfinished responsibilities visible. |
| Host unreachable | Mark the impacted observations stale. Leave unrelated hosts independently observable. Do not silently reroute. |

A future disable control must name the route, actor, scope and pending effects. Require an enforcement receipt before claiming it stopped. The [Trial 10 proposal](https://github.com/magtheo/dev-blueprint/pull/281) defines its own retry and escalation rules. Do not generalize its timing to other routes.

## Does routing help?

Compare similar journeys by owner minutes, manual relays, missed or duplicate asks, incorrect recipients, unanswered obligations and time to resolution. Count repeated consultations and idle wakeups as overhead. A quiet inbox with incomplete source coverage is inconclusive. Compare outcomes against the approved contract and integrated result before declaring a time saving.
