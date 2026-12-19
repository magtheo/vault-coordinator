# Investment choices and acceptance cases

[Proposal](vision.md) · 19 December 2026 · This is a review aid. Record the actual disposition in the existing [Idea 40](https://github.com/magtheo/dev-blueprint/blob/main/ideas/40-a-lean-overview-page.md) and roadmap process through [#264](https://github.com/magtheo/dev-blueprint/issues/264).

## First collect evidence

Use [Track A #258](https://github.com/magtheo/dev-blueprint/issues/258) for queue reliability, [Track B #261](https://github.com/magtheo/dev-blueprint/issues/261) for the 23 December recovery comparison and [Track C #263](https://github.com/magtheo/dev-blueprint/issues/263) for relay counts and runtime limits. Record gaps if observations are incomplete. The review date triggers no implementation.

Compare project records alone, then add a locator and resume link, then any unique reasoning retained in checkpoints. Use comparable tasks and record the convention version. A checkpoint repeating a lead queue demonstrates duplication. Test tighter wording on a few natural examples before removing rich findings from creative investigations. Do not coach or rewrite the original observations.

For each interruption record project, question, elapsed time, sources opened, correct destination, owner minutes, whether a relay was verbatim, steered or an owner decision, and outcome. Include setup and upkeep in the comparison. Keep observations in the existing qualification record.

## Choose one response to the measured problem

| Observation | Smallest option | Cost and stop condition |
|---|---|---|
| Links and existing records recover the work well, or evidence is weak | Park. Keep the current entry points. | No runtime upkeep. Revisit only with specific new evidence. |
| Most avoidable effort is finding requests or sessions | Scope a Kodeverket-only read view. | Source adapters, permission checks and freshness handling. Stop if stale information misleads or direct links work as well. |
| Most avoidable effort is forwarding unchanged questions | Scope [one manual handoff](communication.md) using an existing supported channel. | Recipient verification and failure recovery. Stop on ambiguity, duplicate delivery or greater owner effort. |

Neither experiment depends on building the other. A high proportion of owner judgment is a reason to preserve the conversation. No choice blocks product work.

## If the read view is selected

1. Use captured fixtures first. Project the Kodeverket queue, checkpoint, explicit workstream links and source coverage into [Today](experience.md). Compare one request with its source end to end.
2. Add the minimum project and area context, relevant roles, GitHub signals, existing allowed watch reads and verified navigation. Mark every unavailable source. No runtime discovery is required for a link-only prototype.
3. Test on a phone against direct navigation and review time, correctness and maintenance cost with Theo. Require zero invented approvals, hidden source failures, misdirected links or duplicate representations of the same confirmed decision. Check the one-minute resume target on each case. Record failures even if the average improves.
4. If the view proves useful, consider a second project to test portability. Qualify Orca identity persistence and cross-host discovery independently. A scoped agent read client can follow only if it reduces repeated lookups.

## Regression examples

These are historical observations for fixtures. Refresh the authoritative sources before any operational conclusion.

| Input | Expected behavior |
|---|---|
| [Kodeverket #12](https://github.com/magtheo/workstreams/issues/12) mentions #427 and #416 already tracked as Q-53 and Q-54 | Link back to the queue. Two mentions create zero additional owner requests. |
| Digest names #519 and #520 without matching queue entries | Show a source discrepancy with the observation time. No inferred merge obligation. |
| [Waydown #14](https://github.com/magtheo/workstreams/issues/14) links a product issue and shared setup work | Keep product and setup distinct. Do not infer membership in [dev-system #15](https://github.com/magtheo/workstreams/issues/15) or [Q6 #20](https://github.com/magtheo/workstreams/issues/20). |
| [Waydown checkpoint](https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/waydown.md) describes a conditional 09:00 start while [#211](https://github.com/magtheo/dev-blueprint/issues/211) records a setup-first constraint and [PR #238](https://github.com/magtheo/dev-blueprint/pull/238) discusses rollout | Flag a possible conflict. Verify current owner direction, deployed schedule and actual host scope separately. Do not infer a live timer or permission to start. |
| #15 has a maintainer reference and [#20 has a non-event comment](https://github.com/magtheo/workstreams/issues/20#issuecomment-7849149547) | Neither creates an attached session. Retain the original link for inspection. |
| [#8](https://github.com/magtheo/workstreams/issues/8) uses a local host alias or an Orca handle has changed | Require a verified host mapping. Fall back to the locator without waking a workspace. |
| [#11](https://github.com/magtheo/workstreams/issues/11) contains conflicting answers | Preserve provenance and expose disagreement. No silent selection of a winner. |
| A second page fails, access is revoked or the last send times out | Show incomplete coverage, remove restricted data or show unknown delivery respectively. Never silently retry a send. |

## Beyond the review

Automatic routing, browser capture, write actions and execution controls have no scheduled phase. Each would require a demonstrated need, a named authority, an independently reviewed narrow scope, failure tests and a way to disable it. Remove a failed read trial by withdrawing the view and discarding its cache. Source records remain usable throughout.
