# Product understanding and evaluation

[Operator dashboard](operator-dashboard.md) · Proposed read experience. The project owns its records. Vault Coordinator connects observations and shows their freshness.

## Return after a week

Start with the project vision and active priorities. Show changes since the last visit grouped by user outcome, available builds, unresolved risks and the few choices awaiting the owner. Make the comparison baseline visible and selectable. When the earlier snapshot is missing, show dated changes without claiming complete coverage. Open a capability from a user journey, area or search even if every related stream is closed.

For example, follow **Explore the world → Travel quickly → Terrain streaming**. See what happens at a boundary, which terrain and rendering systems collaborate, what changed in the candidate, why that trade-off was chosen and how to replay it. From the same place ask about a limitation or propose an improvement.

## Enduring product understanding — owner-supported refinement, 28 December

The owner supports extending the objective workspace into a product understanding environment. This is a design decision, not authorization to implement. The test is whether the owner can explain and steer the system as a whole while delegating more of its construction. A good delivery digest is necessary but insufficient.

### Three connected perspectives

| Perspective | First useful content | Source and fallback |
| --- | --- | --- |
| Product | Vision, intended user journeys, capabilities, demonstrated experience, limitations and gaps worth exploring | Project vision/design, ratified scope, existing capability or area documents, exact-build evaluation. Missing capability catalog is a coverage gap, not an empty product. |
| System | Purpose of a subsystem, inputs/outputs, boundaries, dependencies, design rationale, trade-offs and limitations | Existing architecture, area and interface contracts, design decisions and selected implementation evidence. Distinguish proposed architecture from inspected implementation; missing dependency information means impact unknown, not no impact. |
| Development | Related active/finished workstreams, delivery objectives, decisions, candidate changes and next evaluations | Explicit Workstreams references, project plans/issues/PRs, review and evaluation records. Completed work stays discoverable from the enduring product/system subject; it need not remain an active stream. |

Use a project-level Overview, Capabilities, Systems and Development navigation (sections or anchors in the first prototype, not four new application modules). One canonical project identity, existing source identifiers and shared document surface. A capability describes what the user can accomplish; a subsystem explains how; a delivery changes some part of either. They are many-to-many relationships, not a forced hierarchy or additional task system. A simple tree or list is a navigation aid; use explicit cross-links for dependencies and overlapping capabilities. Do not infer relationships from file names or co-occurrence. No new registry, automated architecture discovery, dependency engine or required documentation family.

The enduring project brief answers what the product is, who it serves, the current milestone and why it matters. Its vision-to-reality comparison groups intended outcomes, demonstrated behavior, known limitations and open questions. Distinguish intended direction, agreed scope, implemented candidate, verified behavior, human acceptance and release. Show exact revision, environment and observation date; unverified does not mean absent, and a candidate is not the shipped product. Do not treat a future design pillar as a committed requirement. A meaningful gap may become an investigation or proposed delivery only through the existing owner process.

Selecting a subsystem opens a readable document, not a roster or issue board: purpose and user impact; simple architecture/flow; contracts and interfaces; important decisions and alternatives; current limitations and measurements; relevant requirements, development and evidence. Link source sections and revisions. For proposed changes show known affected interfaces/criteria and unknowns; the lead assesses actual impact rather than VC calculating it. On desktop keep the document central and a compact Discuss entry visible; on phone use a focused page with section navigation and return. Discuss a capability, architecture boundary, requirement, graph, screenshot, build or decision in the same persistent contextual conversation mechanism as a delivery. The selected subject and pinned discussion stay distinct; a role or scope change never silently retargets private context.

### First populated project example — Waydown

Captured at [candidate 52b1074](https://github.com/magtheo/waydown/pull/17), 28 December. [Phase 0 decisions](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/docs/decisions/phase-0.md) ratify the identity and bounded M0/M1 scope: a compact tactical party roguelike, combat primary moment-to-moment, builds primary progression, exploration in support. [Game design](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/docs/GAME_DESIGN.md) explains the fantasy and design pillars; its ideal game is direction, not a promise. [Roadmap](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/docs/ROADMAP.md) describes M1's combat-lab gate; #16 is an M1 experiment, not acceptance of M1.

| Intended capability | Demonstrated or recorded behavior | Gap / question |
| --- | --- | --- |
| Make meaningful tactical choices | #17 implements pressure moves and crisis fixtures; see exact-candidate review evidence below | Human enjoyment and tactical legibility remain to be judged; no release established. |
| Coordinate distinctive heroes | Bound M1 design has three heroes, two skills each, shared CP and setup interactions; #17 review reports crisis-box setup line | Depth across heroes and ordinary encounters not established by this experiment. |
| Read enemy intent and act confidently | Committed-cell resolution and pressure move reviewed at #17 | Review A reports misleading “would fizzle” marker. |
| Discover builds and explore expeditions | M2/M3+ direction in Phase 0 and roadmap | Outside the captured M1 experiment; no delivery claim. |

Populate only the first capability and one related subsystem for the prototype; the other rows give context, not a complete capability catalog.

**System document: combat simulation and presentation boundary.** [DEVELOPMENT §3](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/docs/DEVELOPMENT.md#3-system-boundary) specifies the designed boundary:

```text
Authored scenario / content → deterministic core → state + ordered events
                                  ↑                       ↓
                             player action ← web presentation
                                  ↑
                            replay / tests
```

The core owns legality, outcomes and ordering; presentation consumes state/events and must not independently decide outcomes. Preview uses the same transition path without committing. This supports reproducibility and legible feedback. The architecture is the documented design, not a complete implementation audit. The [#17 changed files](https://github.com/magtheo/waydown/pull/17/files) include core/combatEffects.ts, core/combatContent.ts, web/combat.ts, web/fast-combat.ts and corresponding tests. They corroborate the relevant change surfaces, not every dependency. [COMBAT_SPEC §6](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/docs/COMBAT_SPEC.md) and [approved #16](https://github.com/magtheo/waydown/issues/16) explain the pressure-move amendment: vacating a committed strike now costs ground; if another hero occupies the cell the strike still resolves against that hero. Other fizzle causes retain their contracted behavior. This is why preview wording matters.

**Walkthrough:** Project → Capabilities → Meaningful tactical choices → Systems → Combat simulation and presentation → #16 → AC-4 evidence → exact fast-combat build → discuss the marker finding → inspect the illustrative follow-up proposal. From the system document ask “Why should the UI not calculate the outcome?” or “Would changing pressure movement affect previews, replay compatibility and balance?” Show the relevant source links and contract boundaries; the latter question is an impact investigation, not an approved change. Keep one pinned reference/draft and explicit recipient across navigation. On return to the project, retain the distinction between the intended combat experience, the reviewed candidate and the still-required human gate.

**Portability:** Evershift's illustrative World → terrain generation (biomes, landforms, hydrology, caves), streaming, rendering, persistence; Characters → behavior/navigation/appearance; Gameplay → combat/exploration/progression is a possible browse structure, not a verified current architecture or hierarchy. Resolve actual area/interface documents before presenting as fact. Kodeverket's student arrival capability can similarly link session-state, access-boundary and presentation contracts (#541/#315) while showing candidate evidence missing. Neither needs a new tracker or another registered workstream.

### Preserve learning after delivery

At meaningful delivery/evaluation completion, link the updated existing project design, interface or capability record if knowledge changed; retain the previous rationale, accepted limitations, unresolved feedback and exact candidate evidence. The lead coordinates maintenance in the owning project under its existing authorization; the advisor checks whether the maintained explanation still matches the vision and observed product. If an update is missing, expose the knowledge gap and propose a correction, never silently rewrite a canonical record or add a universal documentation gate. VC presents source-bound knowledge and relationships; it does not own product truth or generate mandatory parallel reports. Closed workstreams and superseded proposals remain historical evidence, not active tasks.

### Comprehension evaluation

In addition to the retrieval/evaluation trial, give the owner 5–10 minutes to explore the Waydown project, then ask without chat reconstruction: (1) what is the product trying to achieve; (2) what can the captured candidate actually do; (3) how does the combat/presentation boundary work; (4) why is it designed that way; (5) what are the biggest known limitations and unknowns; (6) what changed recently; (7) what would a proposed pressure/preview change affect; (8) what should be improved next and why? Score against a short source-bound answer key agreed before the test: correct and justified / partial / incorrect or unsupported, with explicit unknowns counted as correct when warranted. Record misconceptions (especially direction vs implemented vs released, and green tests vs enjoyment), source opens, owner time and preparation/upkeep. Compare direct sources, a linked brief with identical facts and the workspace; vary task/order to reduce recall bias. No claim of general user comprehension from one owner trial. Proposed success: at least 7/8 correct and justified, no critical misconception about authority, release or human acceptance, and no greater effort than the linked brief for equivalent understanding; review qualitative value rather than optimize a score. If the brief works as well, simplify.

**Practical exercise — investigate, understand, discuss, return.** Use the one populated Waydown capability and subsystem, not a new feature. Start with the question “Can we make the end-turn warning accurately communicate pressure without changing combat rules?” Open #16's approved scope (no UX changes), candidate #17 AC-5 and [review A R-1](https://github.com/magtheo/waydown/pull/17#issuecomment-8101816480). Inspect the actual candidate code: [fast UI](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/web/fast-combat.ts#L197-L208), [classic UI](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/web/combat.ts#L484-L515), [core](https://github.com/magtheo/waydown/blob/52b107428e727c39e61fda86cc084a37aba36f69/core/combatEffects.ts#L477-L490). The dry-run fizzleReason also covers a vacated target followed by pressureMove. The preview must distinguish genuine fizzle, close and hold; it must not independently recompute outcomes. Inspect the prepared crisis-gate evaluation at the exact candidate, compare the marker with the event log, and decide whether the discrepancy matters to tactical understanding.

Pin the review finding and candidate; draft a question for the actual [Waydown advisor](https://chatgpt.com/g/g-p-6b1c613629b481918a48b92335ead2af-waydown/c/6b1e73f4-718c-83eb-b864-9fca37a7f586) (recorded in [Workstreams #14](https://github.com/magtheo/workstreams/issues/14#issuecomment-7848512126), not a claim of #16 membership). Example: “Would a presentation-only distinction between true fizzle, pressure close and hold improve tactical clarity? Which preview/event tests and human observations would we need, and what should remain unchanged?” Copy deliberately, open native conversation, discuss with advisor, return to the selected source and draft. The advisor may challenge the premise; lead assesses sizing and scope through existing procedure. No automatic send, approval or task creation. Score practical success by whether Theo can identify the actual problem, explain core/UI boundary and both affected interfaces, distinguish evidence from hypotheses, identify AC-5/preview parity and human clarity proof, explain why no rules/replay/balance change is proposed, identify unknown sizing and separate approval, and reach the relevant advisor with context and return. Capture only owner judgment and correction, not a transcript. A successful real discussion is required for the positive-path exercise; copying to a dummy recipient is not a pass.

**Access preflight (28 December):** #14 records the project advisor location; #12 records the [D1 advisor](https://chatgpt.com/c/6b2cf776-f728-83eb-93f7-55aae8b57bf1). Both are source-verified recorded locators, not owner-session access verification. [Exact fast build, crisis-gate seed 42](https://yoga.tail2abb10.ts.net/52b107428e727c39e61fda86cc084a37aba36f69/fast-combat.html?fixture=crisis-gate&seed=42) is derived from the reviewer-confirmed served path and candidate's parseStart query support; #17 still open at that head. Review A reported HTTP 200 and B played the exact build. Current author environment's read-only request failed DNS (curl 6); no current owner-side playability established. Owner/lead should open exact path, confirm SHA/rules combat-2, fixture, one action and reset; confirm actual advisor chat opens without activation and return. No credential sharing, new tunnel or infrastructure. This is a prerequisite to positive-path approval, not a completed check. The guide at this candidate still describes earlier Experiment A/rules combat-1; do not use that stale guide as proof of current scenario.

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

**Objective:** a child opening the course link understands whether class is happening, what comes next and what they can do meanwhile. The privacy prerequisite ensures the browser gets only permitted session fields. The objective is a product outcome, not “complete two issues”. The recorded plan is #541 first, owner merge gate, then #315 (also depends on #535 landed); #542 reissue and production timetable correction are outside the fixed grant/require separate decisions. The [accepted Workstreams #12 checkpoint](https://github.com/magtheo/workstreams/issues/12#issuecomment-8146652280) explicitly links this delivery to the existing Kodeverket collaboration; it records a D1 advisor session, not verified native reachability or new registration. #535 was observed merged at 50d64ce7 in the supplementary assessment; the remaining delivery/start state is not established.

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
2. In the continuous UTC/Pilot scenario leave the page open, observe the transition to the correct room, teacher late/join, earlier lesson navigation, teacher drop/return, class end and next-day bookmark. Verify expected behavior against AC-16 (agent-run/reviewer-judged environmental journey, distinct from the owner's AC-8 evaluation); the parent pass compares email and Min side times.
3. On a real phone and laptop inspect both layouts; judge clarity and status/action placement. Automated width checks are not a real-phone judgment.
4. Review AC-12 boundary and AC-10b seeded correction evidence; these are not established by visual evaluation. Record feedback against the exact build through the existing project process. Acceptance, merge and production correction are separate.

### Return-after-a-week evaluation

Use a frozen, source-linked bundle with a visible earlier comparison baseline. For the initial case use the 25 December approval and the captured 28 December records; do not pretend a full week of observed history exists. For a real week-away trial, freeze two dated snapshots seven days apart and use actual delivery artifacts. In the captured fixture the outstanding action is **obtain/verify the delivery evidence** (a gap, not a confirmed owner request); a separate hypothetical branch may illustrate a confirmed AC-8 evaluation request only when explicitly marked synthetic. Do not fabricate a live decision or candidate.

Compare matched tasks in direct GitHub/Orca versus the prototype: recover objective and why; identify approved plan and dependency; locate one real outstanding decision or explicitly establish coverage gap; find the correct build or explain why unavailable; trace one criterion to its proof and identify human/release status; reach lead/advisor and return to the selected evidence. Record correctness, elapsed time, opened sources, manual relays, owner preparation/correction minutes and maintenance. Target ≤60 seconds to the correct decision/conversation or explicit unavailable state; propose ≤3 minutes to a prepared evaluation or honest blocker, excluding the evaluation itself. Zero wrong builds, hidden gaps, invented acceptance or duplicate owner decisions. Stop if no net benefit. This is a proposed new product-workspace comparison, not a waiver or replacement of Cockpit P6.

## Waydown reference case — combat trade-offs

Captured 28 December from [approved #16](https://github.com/magtheo/waydown/issues/16), [owner approval](https://github.com/magtheo/waydown/issues/16#issuecomment-8089339733), [candidate #17](https://github.com/magtheo/waydown/pull/17) and [review A](https://github.com/magtheo/waydown/pull/17#issuecomment-8101816480), [review B](https://github.com/magtheo/waydown/pull/17#issuecomment-8101490435). #16 and #17 are open. This is a delivery objective within Waydown M1, not an asserted registered workstream. Objective: make combat require real trade-offs rather than optimal free walk-away lines. Approved scope: pressure move when a committed strike is vacated, two crisis fixtures, rules version bump and re-measurement; no UX redesign, Overwatch/Expose tuning or M2.

| Stage | Source-bound observation |
| --- | --- |
| Implementation | PR #17 candidate 52b107428e727c39e61fda86cc084a37aba36f69; base 1855ab773dfb0c3b3004c6abd857ea0550c5487c; rules waydown-m1-combat-2. Contract fingerprint acb06e85950dbc47257b6af01f2e77361a9d7381024af449f6e79ebfd9dcae7a. |
| Verification | Builder reports 155 unit + 80 e2e green, CI 51933700034 pass; both independent review comments name exact head and give merge-ready readiness, not authorization. AC-4 crisis-gate minimum winning round 4 → 3, after minimum loss 3 HP within R*=3; before minimum-loss search aborted. crisis-box zero-loss requires setup. Four-round zero-loss gate line exists; no general claim that every old optimal line degrades. |
| Human acceptance | #16 requires owner fast-interface playtest before merge; no completed acceptance located in these records. This is a required gate, not a confirmed queue item. Judge whether trade-offs are enjoyable and legible, not merely winnable. |
| Merge / release | PR open, base PR #15 dependency as recorded; no release established. Published candidate is not release. |

**Prepared evaluation:** open the [fast-combat page](https://yoga.tail2abb10.ts.net/52b107428e727c39e61fda86cc084a37aba36f69/fast-combat.html) (review A records the served URL and exact build; current tailnet reachability not checked by VC). Do not use the M0 landing shell. Select crisis-gate, Apply, use the recorded seed/reset controls; repeat crisis-box. Observe whether walking away costs ground and whether setup creates meaningful alternatives. A missing or inaccessible build becomes a preparation gap; do not silently switch to another build. The reviewed head is the pinned context when opening a separate tab. Keep the selected scenario and discussion draft when returning.

**Review nuance:** review A finds the preview marker still says “would fizzle” although the enemy closes; review B reports undetected kite loops (not a demonstrated regression, report-only non-goal). Surface these alongside green verification; they are not automatically new assignments. A proposed marker correction is an illustrative, unsent follow-up, not a change to #16. Compare the original approved no-UX-change scope, the reported finding and the proposed new wording. Ask the advisor whether the issue undermines tactical legibility; ask the lead to assess scope, both interfaces and affected verification. The owner can then decide via the existing process. No draft changes the current candidate or gate.

**D1 independence:** Kodeverket #541/#315 still open in the retrieved capture. [Q1 supplement and runtime qualification](https://github.com/magtheo/dev-blueprint/issues/252#issuecomment-8118321562) are operational evidence, not product delivery. Do not wait for D1 to refine the interface; enrich the Kodeverket capture when actual candidate/evaluation records appear. No fresh D1 product result was located in the inspected sources.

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
