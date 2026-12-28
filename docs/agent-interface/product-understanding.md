# Product understanding and evaluation

[Operator dashboard](operator-dashboard.md) · Proposed read experience. The project owns its records. Vault Coordinator connects observations and shows their freshness.

## Return after a week

Start with the project vision and active priorities. Show changes since the last visit grouped by user outcome, available builds, unresolved risks and the few choices awaiting the owner. Make the comparison baseline visible and selectable. When the earlier snapshot is missing, show dated changes without claiming complete coverage. Open a capability from a user journey, area or search even if every related stream is closed.

For example, follow **Explore the world → Travel quickly → Terrain streaming**. See what happens at a boundary, which terrain and rendering systems collaborate, what changed in the candidate, why that trade-off was chosen and how to replay it. From the same place ask about a limitation or propose an improvement.

## Connect existing records

| Question | Record to resolve | If unavailable |
| --- | --- | --- |
| What should a user accomplish? | Vision, user journey, capability, requirements and constraints | Identify missing intent and offer a discussion |
| Why is it this way? | Relevant design decisions, alternatives, interfaces and dependencies | Label any reconstruction as an inference |
| What changed? | Workstream objective, delivery issue, before and after revisions | Show the known revision and comparison gap |
| What works? | Verification results, human decisions, limitations and affected criteria | Separate untested, failed, inconclusive and stale |
| What can I use? | Build and environment observation with a working entry point | Show last observation and preparation status |
| What next? | Current gaps, advisor recommendation and related work | Offer to explore without auto-registering work |

Show intended and designed behaviour separately from what was implemented, verified, available to try, accepted and released. These are independent facts. For example, show “A accepted and deployed, B verified in preview, visual judgment pending on B”. Never promote a result to another revision by recency.

Show KPI definitions and targets with units, dates, samples and environment. A performance comparison needs equivalent inputs and measurement conditions. Explain discrepancies in everyday language. Keep raw reports and technical provenance available on demand.

## Trial 13 reference case — Honest student arrival

Reference capture, 28 December 2026. This is a real contract/plan case, **not a verified completed delivery**. The accessible [#541](https://github.com/magtheo/platform-core/issues/541) and [#315](https://github.com/magtheo/platform-core/issues/315) are open. Their [approval record](https://github.com/magtheo/platform-core/issues/315#issuecomment-8089419811) and [fixed sequence](https://github.com/magtheo/dev-blueprint/issues/252#issuecomment-8086939423) are available. The [Q1 report](https://github.com/magtheo/dev-blueprint/issues/252#issuecomment-8117479319) records seeded grant checks, not product delivery. The retrieved records do not establish a signed real grant, #541/#315 delivery PRs, final candidate, owner evaluation or release. The draft [Trial 13](https://github.com/magtheo/dev-blueprint/pull/314) is not proof of activation. Ask the responsible lead for the exact delivery/evaluation references; do not invent them or treat the old checkpoint as a current queue. The fixture can be enriched with those records once available.

**Objective:** a child opening the course link understands whether class is happening, what comes next and what they can do meanwhile. The privacy prerequisite ensures the browser gets only permitted session fields. The objective is a product outcome, not “complete two issues”. The recorded plan is #541 first, owner merge gate, then #315 (also depends on #535 landed); #542 reissue and production timetable correction are outside the fixed grant/require separate decisions. Link to the existing Workstreams #12 Kodeverket collaboration for context; no independent stream registration or membership is inferred from this plan.

| Outcome / criterion | Contract | Captured evidence / next proof |
| --- | --- | --- |
| Student data boundary | #541 AC-1/2/3, fingerprint b0ece64d3ddcae72061b7b59931f20ffe95146bbb91cca8ef301fc45a2c8e32f | [Corrected audit](https://github.com/magtheo/platform-core/issues/315#issuecomment-8075114960): reproduced with fake data, latent exposure, not a live incident. Candidate tests, security-focused and independent review not located. |
| Honest arrival and transitions | #315 AC-1/2/3/6/9/13/15, fingerprint 8c8ebe10f90ca4d7b90fdee825fe623b6a0abe259788f46c77f36eac23d2886c | [Slice 0](https://github.com/magtheo/platform-core/issues/315#issuecomment-8074396423) at d36547ab plus correction: baseline defects, not candidate proof. Need both layout modes and continuous transition run. |
| Correct time and access | #315 AC-10/10b/12/14 | UTC server, Oslo formatting, seeded idempotent correction, boundary tests; production correction separate, no activation on wrong rows. Evidence not located. |
| Phone and human experience | #315 AC-11/8/16 and AC-7 regression | 360×780, 44px, status/action above fold; scripted ~15-minute laptop and real-phone evaluation, continuous UTC/Pilot journey, parent agreement. No candidate or completed evaluation located. |

The audit's screenshot paths are local to the investigator; show the citable report and “screenshots not accessible here” unless a permitted artifact is actually supplied. The correction supersedes the earlier no-visual-inspection statement and qualifies the privacy finding. P1 advisor concerns and [lead reconciliation](https://github.com/magtheo/platform-core/issues/315#issuecomment-8075191272) explain the changed plan; they are not implementation review. The owner approval record is the decision source. This is a good example of why a room needs requirements and evidence, not a digest of the last agent message.

### Prepared evaluation card (target design)

Title: **Can a child tell what to do before, during and after class?** Show the exact #315 contract and candidate SHA/build when supplied, both Classic and Pilot modes, expected status and action, seeded test account and clock, reset instructions, environment/time zone, estimated 15 minutes, phone/laptop requirements and known limitations. In this capture the button is **Build not linked — ask lead**, not “Play” or “Pass”. The card must not reveal student data or test credentials.

Once the actual candidate is linked and checked, the evaluation steps are:

1. Open the seeded link before the first session, and a later session before opening. Check no false refusal, correct date/time and one useful action.
2. In the continuous UTC/Pilot scenario leave the page open, observe the transition to the correct room, teacher late/join, earlier lesson navigation, teacher drop/return, class end and next-day bookmark. Verify expected behavior against AC-16; the parent pass compares email and Min side times.
3. On a real phone and laptop inspect both layouts; judge clarity and status/action placement. Automated width checks are not a real-phone judgment.
4. Review AC-12 boundary and AC-10b seeded correction evidence; these are not established by visual evaluation. Record feedback against the exact build through the existing project process. Acceptance, merge and production correction are separate.

### Return-after-a-week evaluation

Use a frozen, source-linked bundle with a visible earlier comparison baseline. For the initial case use the 25 December approval and the captured 28 December records; do not pretend a full week of observed history exists. For a real week-away trial, freeze two dated snapshots seven days apart and use actual delivery artifacts. In the captured fixture the outstanding action is **obtain/verify the delivery evidence** (a gap, not a confirmed owner request); a separate hypothetical branch may illustrate a confirmed AC-8 evaluation request only when explicitly marked synthetic. Do not fabricate a live decision or candidate.

Compare matched tasks in direct GitHub/Orca versus the prototype: recover objective and why; identify approved plan and dependency; locate one real outstanding decision or explicitly establish coverage gap; find the correct build or explain why unavailable; trace one criterion to its proof and identify human/release status; reach lead/advisor and return to the selected evidence. Record correctness, elapsed time, opened sources, manual relays, owner preparation/correction minutes and maintenance. Target ≤60 seconds to the correct decision/conversation or explicit unavailable state; propose ≤3 minutes to a prepared evaluation or honest blocker, excluding the evaluation itself. Zero wrong builds, hidden gaps, invented acceptance or duplicate owner decisions. Stop if no net benefit. This is a proposed new product-workspace comparison, not a waiver or replacement of Cockpit P6.

## Maintain without duplicate reporting

The lead links delivery evidence. The advisor checks the summary against the vision and proposes corrections to the project's maintained knowledge. Preserve accepted limitations and unresolved feedback. See [Idea 53](https://github.com/magtheo/dev-blueprint/blob/main/ideas/53-the-product-definition-and-the-development-cycle.md) for candidate product records. A source change should reveal which summaries or evaluations require review.

Test portability with a second project using existing configuration and explicit links. A capability with no UI can expose a benchmark. A project without a catalog should still show its known behaviour and coverage gap. New project names must never require frontend branches. The location of authoritative capability references remains open.

## Verification catalog and owner review

### Browse and plan

From a capability, find methods by requirement, platform, cost or kind of judgment. Inspect what each can detect, prerequisites, examples, known blind spots, reliability evidence and last qualification. Display missing coverage alongside available methods. Offer to propose a new scenario or correction in the project. A method's presence does not establish that it ran or is trustworthy.

Before building, preview which criteria are automated, independently reviewed or reserved for human evaluation. Link expected observations and a failure example. If replay needs a particular device or staging environment, identify it now. For an authorized run show scope, cost, fixture, side effects and cancellation support before requesting execution.

### Prepare before interrupting

The lead or verification worker prepares an accessible entry point and checks the exact build, scenario version, inputs, seed or save, account role, device requirements, reset and expected observation. Record the environment, timestamps, outputs and evidence location. Use isolated test data. Check access without exposing credentials. An expired link, incompatible phone or wrong revision is a preparation problem. Preserve earlier judgments and route repair to the lead.

| Example | Open directly | Keep distinct |
| --- | --- | --- |
| Kodeverket lesson notes | Teacher preview with empty and populated states | Visual approval versus staging behaviour |
| Waydown combat | Same seeded encounter with previous and candidate interactions | Replay correctness versus clarity and enjoyment |
| Evershift traversal | Comparable recording and runnable camera path | Memory and frame times versus distracting transitions |
| Asset Forge | Side-by-side tiles at native scale, repeats and application preview | Technical format versus artistic fit |

### Review and return

Lead with purpose, before and after, known issues, estimated time and one action such as **Play encounter**. Offer reset, compare, annotate and plain-language feedback. Show the interpreted criterion and recipient before recording acceptance, revision request, deferral or a new idea. Keep the reason and exact revision attached. A changed candidate prompts reassessment of affected evidence. A lost response remains pending reconciliation. Neither acceptance nor a successful rerun merges a change.

History should expose repeat attempts, regressions, invalidated results and differences that make comparisons inconclusive. A human judgment may stay open after all automated checks pass.

### Extensibility test

Use shared text, graphics, media and tables first. Reuse scenario and comparison controls where possible. Consider a separately launched app or isolated microfrontend for a specialized viewer only after a real scenario requires it. Require explicit scope, build identity, reset, accessible fallback and a result linked to the correct evaluation. Reject mismatched returns. A viewer must not inherit operator credentials or record approval on the user's behalf. Test a broken viewer and cancellation before relying on it.
