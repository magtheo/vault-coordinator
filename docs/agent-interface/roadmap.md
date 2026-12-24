# Investment choices and acceptance cases

[Proposal](vision.md) · Updated 24 December 2026 · This is a review aid. Record the actual disposition in the existing [Idea 40](https://github.com/magtheo/dev-blueprint/blob/main/ideas/40-a-lean-overview-page.md) and roadmap process through [#264](https://github.com/magtheo/dev-blueprint/issues/264).

## Workstream-first delivery path (proposed, 23 December)

The owner-facing path is separate from the external-messaging M0–M4 numbering and from Trial 10/11. [#264](https://github.com/magtheo/dev-blueprint/issues/264) remains the investment authority. Implementation scope follows the separately recorded authorizations, including [Cockpit v0](https://github.com/magtheo/dev-blueprint/issues/264#issuecomment-8000014542). This roadmap does not authorize additional work.

| Increment | Outcome | Gate before going further |
| --- | --- | --- |
| Current Q-54 pilot | Finish the separately scoped card and its owner review ([#4](https://github.com/magtheo/vault-coordinator/pull/4)). | Preserve narrow authority and live-test/phone evidence. |
| Cockpit v0 — Operational visibility | [Bounded implementation contract](build.md#cockpit-v0--operational-visibility): Today and one Kodeverket workstream, real resume point and authoritative links, read-only. | Compare owner time and correctness against direct GitHub/Orca navigation. No extra reporting or ongoing setup burden. |
| Portable operation | Only if v0 pays off, add one other project or workstream, then optional qualified runtime observation and agent read access. | Prove portability and separation of independent hosts; no assumed session identity or remote execution. |
| Deliberate collaboration | Only for measured manual friction, prepare an assignment/registration/continuation through existing owner procedures and test one qualified manual handoff. | Separate choice to allow a command or send, verify effect and rollback. |
| Selective automation | Progress the [automatic routing delivery path](#automatic-routing-delivery-path) independently. Launch and other agent controls remain separate candidates. | Existing project admission and authority, never dependent on a live dashboard. |

Use the system for real product work throughout; this path is not a delivery gate. Cut features that fail the owner-time test. Workstream patterns are defined as proposals in [Workstreams #7](https://github.com/magtheo/workstreams/pull/7), not here.

## Automatic routing delivery path

Automatic agent routing is an established product objective in the [vision](vision.md#automatic-communication-as-a-product-objective). The delivery path below connects the existing designs. It introduces no new transport, routing engine or trial. Each increment requires its own applicable authorization and qualification; dates and rollout remain undecided.

| Increment | Existing design and outcome | Evidence before relying on it |
| --- | --- | --- |
| Native routing | Continue the independent [Trial 10 implementation](https://github.com/magtheo/dev-blueprint/pull/281) under [#264](https://github.com/magtheo/dev-blueprint/issues/264). Leads and operational advisors exchange bounded requests and replies. | The trial's identity, scope, receipt, escalation and stop conditions pass on the intended runtime. No dashboard dependency. |
| Workstream visibility | Link qualified exchanges and requests to their originating collaboration and verified conversation through the [experience](experience.md) and [non-consuming read contract](messaging.md#privacy-and-display). | No duplicate owner requests, unauthorized disclosures or inferred delivery. A missing source remains visible. |
| External messaging | Follow M0–M3 below for actual supported clients outside Orca, preserving attended interaction where needed. | Compatible authenticated clients, attributable two-way delivery, reconciliation on failure and lower owner effort. |
| Expanded routing | Follow M4 for external participants and extend native routing through the existing project procedures, one bounded message class at a time. | Apply the [communication](communication.md) and [authority](authority.md) rules. Qualify each grant's sender, recipient, allowed scope, rate limit, expiry, duplicate protection, stop condition and off switch before relying on it. |

Native routing and the cockpit can advance independently. External client incompatibility may defer an individual route without blocking native coordination. The owner remains responsible for reserved decisions; the point of standing grants is to remove routine relay work within established authority.

## Conditional milestones for messaging outside Orca

These milestones concern a hub for participants outside Orca ([messaging](messaging.md)). Native automatic routing between each project's lead and its Orca advisor is proposed separately in [Dev Blueprint #264](https://github.com/magtheo/dev-blueprint/issues/264). It does not wait for M0–M4 and uses none of their infrastructure.

The [20 December decision](https://github.com/magtheo/dev-blueprint/issues/264#issuecomment-7885755024) covers one Kodeverket card in a reviewable draft. The broader review remains separate. These are investment choices, not scheduled work. M0 and M1 are independent.

| Step | Smallest proof | Stop or proceed |
| --- | --- | --- |
| M0 · Compatibility | Check actual ChatGPT access to an authenticated private MCP path, and the Orca counterpart through its actual runtime. Separate documented support from a permitted synthetic read and write. | If either fails, stop the hub path and retain manual relay. No installation on speculation. |
| M1 · Visibility | Finish the [Q-54 draft](https://github.com/magtheo/vault-coordinator/pull/4) checks. Separately assess Today and Workstreams against direct links. | Correct destination within one minute, visible gaps and lower owner effort before expanding. |
| M2 · Communication | After M0 and separate approval, prove [one synthetic round trip](messaging.md) with no manual copying. | Require attributable reply, denied unauthorized access and no duplicate or unexpected action. Record nudges separately. |
| M3 · Integration | After M1 and M2, inspect selected conversations and [both hosts](architecture.md#two-independent-execution-hosts) in read-only views. | Verify unchanged unread state, isolated IDs, partial outages, recovery and local execution independence. |
| M4 · Selective automation | After dependable manual delivery and separate authorization, qualify one revocable rule for one templated evidence question from an outside participant. | Compare total owner effort with manual delivery. Stop on ambiguity, misdelivery or no savings. |

Defer an embedded advisor runtime, visual control and additional orchestration. An existing ChatGPT conversation and one Orca participant are the initial clients. Claude Code compatibility is a future requirement, not an assumption about current leads.

## First collect evidence

Use [Track A #258](https://github.com/magtheo/dev-blueprint/issues/258) for queue reliability, [Track B #261](https://github.com/magtheo/dev-blueprint/issues/261) for the 23 December recovery comparison and [Track C #263](https://github.com/magtheo/dev-blueprint/issues/263) for relay counts and runtime limits. Record gaps if observations are incomplete. The review date triggers no implementation.

Compare project records alone, then add a locator and resume link, then any unique reasoning retained in checkpoints. Use comparable tasks and record the convention version. A checkpoint repeating a lead queue demonstrates duplication. Test tighter wording on a few natural examples before removing rich findings from creative investigations. Do not coach or rewrite the original observations.

For each interruption record project, question, elapsed time, sources opened, correct destination, owner minutes, whether a relay was verbatim, steered or an owner decision, and outcome. Include setup and upkeep in the comparison. Keep observations in the existing qualification record.

## Choose one response to the measured problem

| Observation | Smallest option | Cost and stop condition |
|---|---|---|
| Links and existing records recover the work well, or evidence is weak | Defer the particular proposed mechanism. Keep the current entry points. | No runtime upkeep. Revisit only with specific new evidence. |
| Most avoidable effort is finding requests or sessions | Scope a Kodeverket-only read view. | Source adapters, permission checks and freshness handling. Stop if stale information misleads or direct links work as well. |
| Most avoidable effort is forwarding unchanged questions | Scope [one manual handoff](communication.md) using an existing supported channel. | Recipient verification and failure recovery. Stop on ambiguity, duplicate delivery or greater owner effort. |

Neither experiment depends on building the other. A high proportion of owner judgment is a reason to preserve the conversation. No choice blocks product work.

## If the read view is selected

The [Cockpit v0 contract](build.md#cockpit-v0--operational-visibility) is the proposed first slice. The broader inputs below are conditional follow-ons, not v0 requirements.

1. Use captured fixtures first. Show the Kodeverket checkpoint link, explicit workstream links and coverage in [Today](experience.md). At scoping, name the [qualified queue source](build.md) or choose link-only coverage. Test a structured example separately. Only compare a live request end to end after verifying that source.
2. Add the minimum project and area context, relevant roles, GitHub signals, existing allowed watch reads and verified navigation. Mark every unavailable source. No runtime discovery is required for a link-only prototype.
3. Test on a phone against direct navigation and review time, correctness and maintenance cost with Theo. Require zero invented approvals, hidden source failures, misdirected links or duplicate representations of the same confirmed decision. Check the one-minute resume target on each case. Record failures even if the average improves.
4. If the view proves useful, consider a second project to test portability. Qualify Orca identity persistence and cross-host discovery independently. A scoped agent read client can follow only if it reduces repeated lookups.

## Regression examples

These are historical observations for fixtures. Refresh the authoritative sources before any operational conclusion.

| Input | Expected behavior |
|---|---|
| [Kodeverket #12](https://github.com/magtheo/workstreams/issues/12) mentions #427 and #416 already tracked as Q-53 and Q-54 | Link back to the queue. Two mentions create zero additional owner requests. In the 20 December fixture, Q-54 references [#416](https://github.com/magtheo/platform-core/pull/416) at `ecb74932` while the observed head is `291a8d44`. Keep it visible for reconciliation outside confirmed actionable totals. |
| Digest names #519 and #520 without matching queue entries | Show a source discrepancy with the observation time. No inferred merge obligation. |
| [Waydown #14](https://github.com/magtheo/workstreams/issues/14) links a product issue and shared setup work | Keep product and setup distinct. Do not infer membership in [dev-system #15](https://github.com/magtheo/workstreams/issues/15) or [Q6 #20](https://github.com/magtheo/workstreams/issues/20). |
| [Waydown checkpoint](https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/waydown.md) describes a conditional 09:00 start while [#211](https://github.com/magtheo/dev-blueprint/issues/211) records a setup-first constraint and [PR #238](https://github.com/magtheo/dev-blueprint/pull/238) discusses rollout | Show setup-first as the recorded constraint. Flag the earlier schedule for Theo and the lead to reconcile. Deployed timer and host scope remain unknown. Recheck authority before reliance. No start or timer change follows. |
| #15 has a maintainer reference and [#20 has a non-event comment](https://github.com/magtheo/workstreams/issues/20#issuecomment-7849149547) | Neither creates an attached session. Retain the original link for inspection. |
| [#8](https://github.com/magtheo/workstreams/issues/8) uses a local host alias or an Orca handle has changed | Require a verified host mapping. Fall back to the locator without waking a workspace. |
| [#11](https://github.com/magtheo/workstreams/issues/11) contains conflicting answers | Preserve provenance and expose disagreement even when the first answer has cleared the open question count. No silent selection of a winner. |
| A second page fails, access is revoked or the last send times out | Show incomplete coverage, remove restricted data or show unknown delivery respectively. Never silently retry a send. |

## Beyond the review

Automatic routing follows the [delivery path above](#automatic-routing-delivery-path). Browser capture, write actions and execution controls remain separate unscheduled candidates. Each increment requires a demonstrated need, a named authority, an independently reviewed narrow scope, failure tests and a way to disable it. Remove a failed read trial by withdrawing the view and discarding its cache. Source records remain usable throughout.

## Conditional path for assisted work

First compare direct links with scoped discussion and highlighting. If repeated manual transfer remains costly, evaluate editable drafts and handoff preparation. Consider one visual adapter only for a demonstrated gap. Keep confirmed actions, unattended work and any standing delegation as independent later decisions. Each step needs evidence of lower total owner effort and [boundary checks](qualification.md#assistant-and-computer-use). None is a dependency of the [Q-54 pilot](https://github.com/magtheo/vault-coordinator/pull/4).
