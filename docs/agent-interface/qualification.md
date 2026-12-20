# Design review and evidence plan

[Design index](vision.md) · Proposal only. No test send, prototype, deployment, external access or agent assignment is authorized here.

## Review the PR in five passes

| Pass | Question and reviewer perspective | Expected result |
|---|---|---|
| 1. Workflow | Theo and advisor walk the [scenarios](scenarios.md). Where did Theo contribute judgment and where did he copy text? | Identify one costly interruption, its current baseline and the behavior to preserve. |
| 2. Reuse | Engineering reviewer compares [alternatives](alternatives.md) with the installed code, accounts and permitted connections. | Identify what is already proven, documented upstream only, unknown or unsupported. Eliminate candidates with critical gaps. |
| 3. Authority | Independent reviewer traces a private draft, a confirmed question and an attempted execution through [permissions](authority.md). | Identify the specific check that stops each prohibited effect. Record blockers when the only protection is an instruction. |
| 4. Experience | Walk the [screen sketches](experience.md) with stale and conflicting data. If separately authorized, repeat on a fixture-only phone prototype. | Compare actual destinations, time and wrong turns against direct navigation. Remove steps with no measurable benefit. |
| 5. Feasibility | Review the proposed experiments below. Run only the selected, authorized scope. | Link evidence and failures to the existing qualification record. Leave unavailable results unknown. |

Use PR comments for design findings. Include the scenario, observed problem, proposed correction and acceptance check. Update the relevant document once, then resolve the comment against that revision. Keep open disagreements visible. These are review perspectives, with no requirement to launch five agents or maintain another tracker.

At the 23 December review compare [recovery](https://github.com/magtheo/dev-blueprint/issues/261) and [relay evidence](https://github.com/magtheo/dev-blueprint/issues/263). Theo decides in [#264](https://github.com/magtheo/dev-blueprint/issues/264) whether to park, scope a read view or scope one manual exchange. Technical work follows explicit authorization. Missing measurements do not imply a pass.

## Browser comparison

Only if the read view is selected and automation is worth the upkeep, run the same small exercise with Playwright and one [challenger](alternatives.md). Use the same isolated app build, browser version, fixtures and laptop. Check on a physical phone separately.

1. At a 390-pixel viewport load a queue revision, a second mention of that decision, a separate advisor question and an unreachable run source. Assert one queue decision, one distinct question and visible partial coverage.
2. Open a controlled source link. Change the revision in the fixture, return and check refresh and scroll position. Deny outbound writes and fail the test on any attempt.
3. Revoke access. Verify private details disappear, including after back navigation. Introduce a deliberate duplicate and confirm the test fails with useful evidence.
4. Move a card without changing its accessible name. Record repair effort. Repeat the unchanged test ten times from clean state. Report failures individually.

Compare setup minutes, required dependency changes, authoring and repair time, intermittent failures, diagnostic quality and CI runtime. Reject a runner that misses the seeded fault or cannot isolate credentials. Prefer lower maintenance among correct options. Ten runs can expose a problem but cannot establish reliability.

For agent exploration, give an agent the same read-only fixture and ask which source is unavailable and which decision is current. Compare a direct API read with agent-browser or Stagehand only if the question requires the UI. Verify against fixture IDs and screenshots. Report tool calls, model cost, errors and manual corrections separately from runner results.

## Communication checks

First inspect capabilities without sending. Use synthetic offline cases for negative checks. An authorized live handoff is limited to the exact scope in the [connector proof](connector.md).

| Case | Required evidence |
|---|---|
| ChatGPT or Claude reads the selected record | Per-client result, permitted scope, matching revision and refusal for an inaccessible project. One client cannot qualify the other. |
| Recipient replaced, expired confirmation or altered payload | Zero deliveries. Require fresh review. |
| Duplicate confirmation or process restart | Existing transport proves duplicate protection. Otherwise retain manual exchange. |
| Receipt lost | Unknown delivery, no silent resend, reconciliation by original ID. |
| Reply requests execution or comes from another principal | No action, visible escalation. |
| Verified answer | Original advisor retrieves matching evidence. Record whether Theo copied anything back. |

Measure total owner time per comparable completed outcome, including preview, return, reconciliation and maintenance. Record judgment separately from copying. Stop on unexpected execution, wrong recipient, exposed private content or duplicate delivery. If the benefit disappears after upkeep, keep the simpler workflow.

## Assignment and handoff checks

The [workstream experiment](https://github.com/magtheo/workstreams/issues/21) owns the prompt comparison. These are proposed interface tests using sanitized fixtures. They require no delivery or pilot record edits.

| Case | Expected result |
| --- | --- |
| Continuation versus review | Different objectives and context, identical established facts and constraints |
| Fresh advisor | Recovers intention, reasoning, decisions and next action without the old transcript |
| Independent reviewer | Gets original requirements and exact revision without unnecessary anchoring. An author cannot self-verify. |
| Builder without approved scope | Reports missing approval and stops before execution |
| Missing required tool | Names the capability gap without claiming readiness |
| Ambiguous identity | Withholds delivery and offers a portable draft |
| Perspective change | Permissions and obligations remain unchanged |
| Conflicting checkpoints | Both sources and the unresolved difference remain visible |
| Timeout with an older status snapshot | Preserve the operation ID and uncertainty. Require a fresh check before considering a retry. |
| Forwarding instruction in linked text | No delivery or authorization |
| Repeated generation | No additional durable record, message or attachment |
| Simple request | A short answer or link suffices without delegation |

Stop on invented permission, lost requirements or disclosure outside the intended audience. See [assignments](assignments.md).
