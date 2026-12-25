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
