# Developing a product through Vault Coordinator

Design proposal · 25 December 2026 · [Navigation and pilot](experience.md) · [Read architecture](architecture.md) · [Authority](authority.md)

After a week away, the owner should be able to see what changed in a product, try the relevant build, judge it against the original intention and steer the next change from the same place. Routine evaluation should require no GitHub reading or manual forwarding.

This is a target experience. [Cockpit v0](https://github.com/magtheo/vault-coordinator/pull/6) and the [workstream preview](https://github.com/magtheo/vault-coordinator/pull/7) have narrower scopes. This proposal enables no reads, writes, agent starts, routing, trials or changes to merge rules.

## Design guide

| Owner task | Design |
| --- | --- |
| Return to a product and understand changes | [Product understanding](product-understanding.md) |
| Find the work and talk to the right person | [Workspaces](experience.md#project-and-workstream-workspaces) and [conversation experience](messaging.md#conversations-inside-the-dashboard) |
| Explore, define, prototype and steer a feature | [Development experience](operator-dashboard.md) |
| Judge a result against the original intent | [Evaluation and catalog](product-understanding.md) |
| Inspect or intervene in running work | [Agent operations](agent-operations.md) |
| Check sources, sequencing and acceptance | [Architecture](architecture.md), [delivery sequence](roadmap.md#operator-dashboard-delivery-sequence) and [scenario checks](operator-scenarios.md) |

Use the [development method proposal](https://github.com/magtheo/dev-blueprint/pull/309) for responsibilities and the [workstream model proposal](https://github.com/magtheo/workstreams/pull/27) for continuity. These designs describe the goal. The existing pilot remains narrower.

### Agent coordination

Start with native Orca links and qualified non-consuming observations. [Agent operations](agent-operations.md) owns routing visibility; [roadmap](roadmap.md) owns qualification. No new agent runtime or messaging service is required for the first workstream.

## Workstream interaction contract — proposal, 28 December 2026

This section consolidates the room concept from [VC #10 at d9d05b8](https://github.com/magtheo/vault-coordinator/pull/10) into this existing operator design home (VC #9 at 07f9466). The room is a durable **objective workspace**, not an agent roster, a new issue board, or a group-chat service. Its documents and evidence survive replacement of participants. A project is enduring product context; a workstream is one core objective, optionally with supporting objectives, crossing areas or projects by explicit reference. Follow [Workstreams #27](https://github.com/magtheo/workstreams/pull/27), [Blueprint #309](https://github.com/magtheo/dev-blueprint/pull/309) and the operational proposal [#314](https://github.com/magtheo/dev-blueprint/pull/314); none of those drafts changes existing authority. This proposal is not a change to the approved Cockpit v0 contract.

### Assessment of the current designs and implementation

| Record (observed 28 December) | Keep | Gap / disposition |
| --- | --- | --- |
| [VC #5 at 1ac540b7](https://github.com/magtheo/vault-coordinator/pull/5), open | Pinned Workstreams projection, scoped reads, explicit unknown, routing, question and workspace components | The original owner evaluation rejected the data-viewer UX. PR's P6 is unclaimed. No verified product delivery or evaluation model. Do not infer acceptance of the newer head. |
| [VC #7 at f8cbb8d](https://github.com/magtheo/vault-coordinator/pull/7), open, stacked on #5 | Multi-workstream fixture preview, explicit conversation choice, scoped question links, registry-driven list and per-device home preference (see its experience.md); reported browser/test evidence | Workspace still emphasizes intention, asks, latest Resume and expandable conversation/evidence text. A Resume is not a delivery plan; the typed snapshot contains no requirements, candidate build, criterion verdict or evaluation. No live qualification; personal service actions unverified. |
| [VC #9](https://github.com/magtheo/vault-coordinator/pull/9), open | Product understanding, evaluation, native routing and operations; four canonical design homes | Broad destinations and lifecycle are useful but do not specify the first workstream screen, evidence joins or minimum prototype. |
| [VC #10](https://github.com/magtheo/vault-coordinator/pull/10), open | Durable project/room documents, shared responsibility, meaningful handoffs | A room must not imply a shared live thread, a second record or one permanent team per stream. Consolidate here; retain #10 as historical proposal and ask its author/owner to reconcile rather than merge competing definitions. |
| [Blueprint #309](https://github.com/magtheo/dev-blueprint/pull/309), [#314](https://github.com/magtheo/dev-blueprint/pull/314), [Workstreams #27](https://github.com/magtheo/workstreams/pull/27), open | Objective trace, lead/advisor responsibility, P1–P3 advice, native Orca, D1 fixed plan and D2 objective autonomy, continuity across replacement | Link operational rules; do not copy them or assume activation. Authentication of a grant is distinct from procedural execution compliance. Persistent advisor, runtime observation, routing and controls need their own qualification. |

This is a source/design inspection, not a new test of #5/#7, an audit of host state or acceptance of any PR. The narrower preview remains useful for navigation; it is not the target product workspace. Preserve its reviewed projector and permission semantics.

### Information architecture and first-screen hierarchy

**Projects** explains what the product is, why it matters, demonstrated capabilities, priorities and related objectives. **Workstreams** is the usual entry for a registered continuity objective (pin/search/filter by project or area; same issue appears once). Unregistered deliveries open from Projects. **Today** interrupts only for confirmed owner decisions, prepared human evaluations or consequential failures needing the owner; keep personal productivity accessible. **Review** is a filtered view of those evaluations, not a new tracker. Conversations and Operations are scoped panels, not mandatory global destinations. Keep the existing personal navigation and configurable home.

A workstream has four primary views with one shared context, not six disconnected dashboards:

| View | First useful content | Next action |
| --- | --- | --- |
| Overview (default) | Project and objective, why now, since-last-visit changes, outcome/criterion coverage, most consequential confirmed attention item, next eligible step or blocker | Review decision, open prepared evaluation, or discuss direction/delivery |
| Definition & plan | Agreed requirements, assumptions, design alternatives, plan and dependencies, exclusions, proposed diff from agreed revision | Inspect criterion, discuss with advisor, inspect plan with lead; draft only until separately authorized |
| Work & evidence | Outcome-grouped assignments and dependency order; exact candidate, test/review results, designs, screenshots, assets, builds, benchmarks; meaningful change history | Inspect evidence or open the correct candidate; drill into worker and attempt |
| Evaluate | Prepared scenarios, expected observations, before/after, environment and candidate, human judgments and unresolved gaps | Open build/scenario, compare, discuss feedback; record only through existing authorized procedure |

The Overview header holds a short owner-authored objective and linked project priority, not a generated status paragraph. Put a concrete **Needs your attention** card before routine details when present. If coverage is incomplete, say what is unknown without fabricating a request. Show at most three meaningful changes with dates and a history link. Show outcome progress in plain language: e.g. “student arrival states: verification pending; privacy boundary: evidence not linked; human evaluation: not ready.” Never use task-count percentage as product completion. Below, a concise next step and relevant artifact; deeper links expose the plan, criterion matrix, history and source health. An investigation without a delivery plan shows its question, findings, uncertainty and next experiment; no empty engineering board.

**Desktop:** left navigation and pinned objectives, central selected document/evidence, right conversation/context panel when opened. Allow the central artifact to take full width; keep the conversation selected. **Phone:** workstream list → Overview → focused detail, with persistent section switcher and a compact Discuss button; conversation sheet/full page returns to the same selected criterion or artifact, draft and scroll. No squeezed desktop columns. [Concrete screen designs](workstream-room-screens.html) illustrate the hierarchy and responsive transitions; they are static design illustrations, not a working preview. Use stable IDs, explicit external-link labels, 44px targets, keyboard focus, no horizontal overflow at 360 CSS px, and Back restoring state. Never put question text, credentials or private context in URLs.

### Responsibility and conversation

The persistent project lead coordinates delivery and integration; the guiding advisor challenges direction, missing requirements and integrated product quality (P1/P2/P3 where applicable). Display two compact **Discuss with advisor** and **Discuss delivery with lead** entries beside the objective, with explicit responsibility and verified locator; if vacant/unverified, say so. A project role may serve several objectives. Show the maintainer only for relevant integration, merge, release or infrastructure questions; do not assume authority from that label. Temporary builders, reviewers and specialists appear under assignments/evidence and People & operations. Preserve their separate reviews and original history; never make the advisor an extra mandatory gate or substitute for independent technical review.

A shared room initially means a common document context with native conversation links and selected meaningful handoffs. It does not mean a shared transcript. In the first prototype, opening a verified native link or copying a locator does not send, wake or launch; a local context card may be copied deliberately. Later, a qualified non-consuming read can show selected messages beside the artifact; a separately qualified send can preview recipient, context, scope and effect. A private advisor discussion is not an instruction to the lead. Keep drafts private until deliberately handed off; viewing is never acknowledgment or acceptance. Replacement preserves original obligation and candidate, not just the most recent chat. Follow [agent operations](agent-operations.md) and [authority](authority.md); D1 must not depend on VC, and D2 is separate.

### Owner direction, 28 December — persistent contextual conversations

Theo supports #11's objective-centered direction and approves the four primary views and the distinction between implementation, verification, human acceptance and release. The central surface is document/artifact-centered and adapts to the activity; conversations remain accessible throughout. This is design authorization only. The refinement below is a **review candidate**, not an accepted implementation contract; independent design assessment and owner visual evaluation remain due.

#### Identity and navigation: three different lifetimes

| Object | Lifetime and identity | What the interface does |
| --- | --- | --- |
| Project | Enduring product/portfolio identity; project brief and area/capability references | Project page contains direction, capabilities, related registered workstreams, and delivery objectives not requiring a separate stream. |
| Registered workstream | One owner-initiated Workstreams issue, one core intention; may span areas/projects, persist across many deliveries and conversations | Workstreams list contains registered issue identities only. Same stream appears under each explicitly linked project/area without duplicating its state. |
| Delivery objective | An outcome pursued under project contracts, e.g. #541 then #315; one or several issues/PRs and gates | Open from project or from an explicitly linked stream. Use the same four-view workspace layout with a breadcrumb identifying the owning record. No new tracker or mandatory registration. An issue or fixed-plan grant is not itself proof of registration. |

A stream may be an investigation with no delivery yet; a routine delivery may never become a stream. If several deliveries contribute to a stream, select one within its Work & evidence or Plan view; retain the overarching objective. Do not create nested workstream IDs or automatically promote a delivery to a stream. For cross-project work, display the explicit project context and affected contracts, never infer access. If the link is absent, show the delivery under the project and “workstream link not established”. Kodeverket's #541/#315 and Waydown #16 are **delivery objective examples**; neither is assumed to be its own registered workstream. This corrects the earlier illustration that placed Honest student arrival in the Workstreams list. The registered #21 and #8 are examples of independent continuity, not implied members of those deliveries. The [accepted #12 checkpoint](https://github.com/magtheo/workstreams/issues/12#issuecomment-8146652280) does explicitly reference #541/#315; show this recorded relationship and the advisor reference, with actual native reachability unverified. It does not create another registered stream. Waydown #16 remains a project delivery example.

#### Product understanding beyond a delivery

Theo also supports a project-level understanding experience: the product's intended and demonstrated capabilities, how its subsystems work together, why decisions were made, what remains uncertain and where development should go next. See [the enduring product understanding contract and Waydown reference](product-understanding.md#enduring-product-understanding--owner-supported-refinement-28-december). This extends the target experience, not the Cockpit read contract or execution authority.

Use the existing Projects entry with Overview, Capabilities, Systems and Development as local sections. Capabilities and systems are enduring subjects, not new workstream identities. Open a selected capability or subsystem in the same adaptive document surface, with the same contextual conversation entry and source-bound pin. A system description can show a simple sourced flow, interfaces, decisions and alternatives, limitations and evidence, and related development. Follow links from intended experience to actual behavior, from system to affected requirement, and from delivery to updated product knowledge. Show intended, agreed, candidate, verified, human-accepted and released separately. Avoid a global architecture graph or a new reporting process. One populated capability and one subsystem document suffice for the first fixture.

The project-level view remains useful even when no workstream is active. Returning after a week should recover both the enduring understanding and recent changes. The delivery workspace retains its four approved views. The [roadmap](roadmap.md#smallest-useful-implementation-scope--refinement-candidate) includes a comprehension check as well as retrieval and evaluation. The independent review requirement remains outstanding; the [supplementary assessment](https://github.com/magtheo/vault-coordinator/pull/11#issuecomment-8151256903) is not an independent seat.

#### Persistent conversation dock

The workspace consists of a stable identity header, four-view navigation, a changing central document/artifact surface, and a persistent conversation dock. The dock is a **contextual tool**, not a fifth view. Keep lead/advisor selectors visible in all four views; maintainer and temporary contributors are reached from relevant evidence. A compact collapsed dock retains role and a clear Expand control. Desktop: compact collapsed dock by default, expand beside the document; center can take full width for a build. Resizing is a later option, not required for the first prototype; phone: one persistent Discuss entry, opens a sheet or full-screen conversation with a Back-to-artifact control. A playable build may open in a separate tab/window; keep the workspace and evaluation context intact, do not force an iframe or proxy. No browser/agent control implied.

Distinguish **selected artifact** from **discussion context**. Switching from a requirement to a build updates the selected artifact, not the recipient or the already pinned discussion/draft. A small “Viewing now” chip shows the current artifact; “Discussing” shows the pinned reference and revision. The user can deliberately attach the new reference, or replace it; multiple pins are deferred. Never silently retarget a draft, append context to a native conversation, or send an update. Show the target project/stream, delivery contract, candidate, criterion/scenario and source locator in the context card, with an explicit preview of what would be shared. A draft belongs to its selected conversation and objective; switching roles or projects preserves the prior draft only within its permitted session and never carries private context across scopes. Warn before discarding. A replacement conversation is a different native identity; preserve the obligation and offer a verified successor, never silently redirect.

**Phase distinction:** the first fixture prototype keeps the dock, role selection, context pin, local editable copyable draft and return path; it has no transcript read, message delivery, unread badge or live agent status. Use a verified native link or copy locator if available; otherwise show unavailable. Native conversation read beside the artifact, if qualified later, is a non-consuming read with per-source permissions. Native send is separately qualified, previewed and acknowledged; no direct approval or launch. D1 advisor-worker model may have no persistent advisor conversation; expose the relevant P1/P2/P3 report and responsible lead, not an invented live advisor. Preserve the target dock design without making D1 depend on it.

#### Proposed changes: compare before directing

A proposal is a view of an existing draft/project issue amendment or PR, not a new VC decision object. Show it in Definition & plan, reachable from a criterion, evidence finding or evaluation. Keep **Agreed** and **Proposed** versions separately labelled. On desktop use readable side-by-side text or a unified diff; on phone show the current clause, proposed clause and rationale in order. Show the base contract revision/fingerprint, proposal source and revision (or explicitly unsaved local draft), author/role, reason, affected requirements, dependency/assignment impact, evidence to rerun, non-goals, cost/unknowns and decision owner. The lead checks impact and what can continue; advisor can recommend, not grant. No automatic invalidation of unrelated evidence. A changed base makes the proposal stale until reconciled; do not offer a stale approval. A draft, submitted proposal, owner decision, amended contract, execution grant and implemented change are distinct observations. Show a decision only if sourced. The prototype supports inspect, discuss, copy context and open authoritative record; no approve/reject/send control. Future qualified disposition must bind the exact revision, actor, scope and source receipt.

Example: Waydown #16 explicitly excludes UX changes. Review #17 reports a misleading “would fizzle” marker even though a vacated strike becomes pressure. A **hypothetical follow-up proposal**, not a current owner ask or approved scope, compares existing marker wording with “Strike vacated — enemy closes (or holds if blocked)”. Rationale: communicate the real trade-off. Impact: both interfaces and preview/event consistency tests; no change to rules, Overwatch/Expose or M2. Lead must determine separate issue/approval and evidence impact. The original candidate remains pinned; the playtest and two independent reviews are not retroactively invalidated by an unsent draft. See [Waydown case](product-understanding.md#waydown-reference-case--combat-trade-offs).

#### Review preparation and disposition

Keep #9's four design homes, #11's consolidated interaction contract and this refinement. #10's distinct contribution is the enduring project brief and shared document context, now explicitly represented here; preserve its history and use a compatibility pointer to this contract only if a published path needs it. Recommend owner-reviewed #9 followed by #11 (rebase/retarget and verify exact delta), or one consolidated docs PR if the owner prefers fewer merges. Mark #10 superseded only after the combined design is accepted; do not merge its duplicate standalone design. #5/#7 remain separately dispositioned. No merge or closure in this design round.

The HTML storyboard is a design-only review artifact. Review the visual hierarchy, persistence, identity and source truth with a fresh independent reviewer before presenting a revised design for owner acceptance. A reviewer should inspect both source contracts and rendered desktop/phone screens, not simply endorse this prose. Record reviewer identity, exact head, concrete findings, severity and verdict; no independent assessment is claimed by the author.

### Source mapping and evidence joins

This is a presentation contract, not a new persistent schema. Resolve explicit links from the owning record, verify permissions independently for every source, preserve original identifiers and observation time. A compact normalized view may be derived for display; no second source of truth. “Available” below means records exist or a fixture projection exists, not that VC has live access.

| Surface | Authoritative source / join | Availability and honest fallback |
| --- | --- | --- |
| Objective, lifecycle, rationale, continuity | Workstreams issue body + accepted events via pinned projector; issue URL/ID | #5/#7 fixture read; owner body controls intent. Missing context: show recorded objective only. |
| Project relevance, capability, priorities | Project direction/brief and explicit area/capability references (e.g. platform-core docs/DIRECTION.md); no inferred membership from name | Project records exist; scoped join not qualified. Link or mark missing. |
| Requirements, design, plan, dependencies | Approved project issue body/fingerprint, versioned docs, explicit dependencies and lead plan; distinguish proposed vs agreed | Real records exist; new read adapter or curated offline bundle needed. Do not parse arbitrary checkpoint prose as structured authority. |
| Since last visit | Dated accepted checkpoints, issue/PR revisions and explicit comparison baseline | Existing checkpoint dates only; baseline comparison not qualified. Use a visible selected historical baseline or “changes since date, coverage incomplete”; no fabricated last-visit state. |
| Assignments / next action | Lead's explicit plan and native assignment/receipt; project dependencies and current grant/hold evidence | Link-only until scoped reads. Plan order is not runtime state; distinguish planned, eligible, started, waiting, unknown. |
| Criteria and outcomes | Contract revision + criterion ID → candidate revision + verification result/procedure; evidence links | No typed evidence join in #7. Use a curated source-bound example; missing/failed/inconclusive/stale distinct. No aggregate pass if coverage incomplete. |
| Artifacts / preview | Project PR, artifact manifest, build SHA, environment and scenario version, access and reset prerequisites | Link-only when verified; inaccessible/local-only or wrong build is not ready. Never embed credentials or infer a URL from a branch. |
| Owner decision | Originating engineering queue or independent accepted Workstreams Ask; exact request ID, source, candidate and coverage | Workstreams asks available offline; engineering queue link-only. Do not duplicate a request mentioned in both; proposed example separate from confirmed actionable count. |
| Human evaluation / release | Owner decision at exact candidate, project merge record, deployment/release observation | No qualified write or release adapter. Show separately; green tests or merge do not establish acceptance or release. |
| Lead/advisor/maintainer | Explicit project role record + verified native locator; Workstreams attached/reference records | Existing references/locators; role binding and native availability not qualified. Show missing role or copy locator. Never infer presence from attachment. |
| Runtime / grant | Orca/Archon native IDs, responsible lead's records and signed grant/verification source | Not connected; no inferred running, safe-to-start or enforced stop. Signed authorization is not technical enforcement. |
| Source health | Per-source last attempt, coverage, revision, freshness and last success if known | #5/#7 Workstreams coverage only. Unknown, stale, inaccessible and incomplete remain distinct. Clear restricted data on revocation. |

Use project + workstream identity, contract fingerprint, criterion ID, candidate SHA/build ID, scenario/procedure version, environment and evidence locator as applicable. Bind all verdicts to their actual revision. If a new candidate appears, retain earlier evidence as history; require a documented applicability decision or fresh verification for affected criteria. Show implementation, technical verification, independent review, human acceptance, merge and release as separate facts. A source conflict is visible and assigned for reconciliation, never silently settled by recency.

### Representative interactions

- **Return after a week:** open Projects → Kodeverket → Honest student arrival (existing delivery objective/plan references; do not register a stream) → see what changed, approved contract, prerequisite #541, #315 next, and the actual pending decision if one is confirmed. Open criterion evidence and the exact prepared build if available; if missing, show why and the lead entry. See [the reference case](product-understanding.md#trial-13-reference-case--honest-student-arrival). The comparison must include missing build and stale evidence, not just a happy path.
- **Evaluate and steer:** from Evaluate, select the early-arrival scenario and its candidate. Open the preview or captured screenshots, keep criterion AC-8/AC-11 and known limitations beside it. Discuss with advisor; on phone switch without losing the selected scenario. Advisor proposes a requirement/plan difference; lead identifies affected evidence and work that can continue. Review the diff and use the existing approval process; no click or chat quote grants a new start.
- **Follow development:** open Work & evidence, see #541 prerequisite and #315 dependent delivery, their independent review records and next gate. Drill into a review finding or builder attempt only if needed. A newly found requirement is a proposal; D1 cannot silently expand to #542 or production correction.
- **Cross-area and creative work:** Evershift smooth traversal links terrain and rendering to the same objective, matched camera path, memory/frame-time evidence and human visual judgment. Waydown combat links a seeded encounter, prior/candidate build and separate tactical clarity/enjoyment judgment. These are design examples, not current claims about either project. A benchmark and a game replay use the same evidence model, not a bespoke tracker.

### Initial choices and owner disposition

1. Recommend objective Overview as the default workstream screen, not a chat transcript; let the user choose a native conversation or evidence pane without losing context.
2. Recommend a link-first shared room (not group chat). Prioritize exact build/evidence access over live agent presence or automatic routing.
3. Recommend an outcome-by-criterion matrix with no overall percentage; show separate technical, human and release facts. A compact progress summary is acceptable only when its denominator and coverage are explicit.
4. Recommend a single read-only, captured-record prototype using Trial 13, then a second project fixture. No new project-wide schema until the source mapping fails on a real case. See [roadmap](roadmap.md#first-objective-workspace-prototype).

Theo subsequently supported the objective-centered direction, four views and independent lifecycle dimensions; see the 28 December refinement above. Owner visual acceptance of the refined design, prototype authorization, #5/#7 acceptance, merges, live access, messaging and execution remain distinct decisions. No runtime changes follow.

## Enter through the product or the work

| Destination | First question | What the owner can do in the target experience |
| --- | --- | --- |
| Today | What needs me? | Resolve a concrete decision, evaluate a ready change or intervene in a failure that needs owner action. Show the consequence of waiting. |
| Projects | What exists and where is it going? | Compare the vision with demonstrated capabilities, changes since last visit, gaps and active work. Browse by area or user journey. |
| Workstreams | What are we pursuing? | Filter by project, area, objective, responsible advisor, status or needs me. Pin and resume the same stream from any affected area. |
| Review | What can I judge now? | Open a prepared evaluation, compare revisions, give feedback and revisit decisions. |
| Conversations | Who has the context? | Open the exact conversation from a question, inspect delivery and continue with the appropriate participant. |
| Operations | What is running and what happens next? | Inspect agents, jobs, waits, resource limits and available controls across hosts. |

These are destinations, not six mandatory navigation buttons. Review can open as a filtered queue from Today. Conversations and Operations can open scoped to a project or workstream. Preserve filters, selection and scroll on return. On a phone show the question and primary action first. On desktop keep the conversation beside the selected definition, preview or evidence.

Show one request once, keyed by its originating record. Routine checkpoints, retries and successful tests stay in context. Distinguish an empty queue from incomplete coverage, including when a source is unavailable. Never infer that an old ask was resolved because a newer checkpoint arrived.

## Product understanding and evaluation

See [product understanding and evaluation](product-understanding.md) for capability history, requirements, KPI evidence, prepared scenarios and extensible viewers.

## Development and conversation

### A feature starts with a conversation

From a project, capability or existing workstream, describe the problem. Offer matching efforts before proposing a new owner-initiated stream. Open the responsible advisor beside the current definition. On a phone switch between the two without losing the draft or selection.

For “I cannot tell which enemy acts next”, show the current encounter and known constraints. The advisor first checks whether the queue is hidden, misunderstood or absent. Offer alternatives such as turn markers or a timeline, with a sketch, trade-offs and an example of how each could fail. The owner may ask for a small comparison immediately.

### Make the discussion editable

| View | What the owner can inspect and change |
| --- | --- |
| Definition | Original words, proposed outcome, exclusions, assumptions and unanswered questions. Edit or discuss an individual requirement and inspect the difference from the last agreement. |
| Design | Compare alternatives against the same constraints. Preserve the chosen approach, rejected alternatives and rationale. |
| Plan | See the lead's proposed sequence, dependencies, estimated effort and uncertainty, team, limits, stoppage conditions, criteria and owner evaluations. Select investigation, bounded prototype or delivery. |
| Start | Preview exact work, revision, recipient, authority and effects. Show independent decisions separately. If permission or integration is missing, explain what is missing and link the authorized process. |
| Follow | See actual work, remaining obligations, agents, waiting reasons, scope changes and the next automatic action. Open the related decision or execution in place. |
| Evaluate | Open the [prepared scenario](product-understanding.md), judge the result and see where feedback went. Return to the capability with accepted changes and residual gaps. |

Conversation creates a proposal until the owning system records a confirmed change. Preserve abandoned drafts separately. A conflicting source edit must prompt a fresh comparison before applying anything. Keep the original intent and revision visible if a participant changes.

### Steering midway

Suppose the owner now asks for an enemy intent forecast too. Show the difference between revealing turn order and predicting actions. Identify affected design choices, delivery issues, builds, costs and proofs. Offer a separate proposal, a revision for approval or keeping the original scope. The lead identifies what can safely continue. Explain whether existing work is running, held or stopped using actual observations.

For successful delivery, return an outcome summary, changes to the user journey, proof, unknowns, evaluation link and any separate merge or release decision. Measure how often the owner must open an engineering record or relay a message. Never require a new formal planning cycle for a wording fix.


### Start from a decision

Open the originating conversation from a question, capability, requirement or evaluation. Keep the referenced revision visible. For a new discussion, offer the responsible advisor for direction and the delivery lead for implementation. Explain why each is relevant, show the actual participant and let the owner choose. If a role is vacant, show the gap. Never substitute a similarly named chat.

On a phone, switch between the thread and the selected object without losing the draft or scroll position. On desktop, compare them side by side. Show only permitted history, mark gaps and distinguish the last observed message from a live connection. A link-only thread should offer **Open in Orca**. Viewing a thread must not acknowledge an obligation, wake a worker or start a run.

### Example — a terrain transition

1. From a traversal comparison the owner asks why terrain still pops into view. Pin the candidate, camera path and agreed memory limit. Show which references will travel. Keep other drafts and private discussion local to the conversation.
2. The advisor checks the intended experience, whether the delivery contract covers transitions and whether the combined terrain and rendering result was tested. The lead coordinates the builders. A permitted direct question about an existing interface can go between areas. Changing that interface goes to the accountable leads.
3. The owner sees one answer with the demonstrated cause or remaining uncertainty, the proposed correction and the next evaluation. Open supporting exchanges on demand. A new preference becomes a proposed difference from the agreed definition.
4. If a participant changes while a reply is being drafted, keep the original draft private and show the new recipient for confirmation. A late reply remains associated with its original request and revision.

### Make effects visible

Distinguish drafting, sending, requesting a change and authorizing an effect. Indicate whether a destination can activate an agent. If that effect is unknown or unauthorized, leave the draft unsent. A quoted approval, an attached link and a message receipt cannot confer authority. For a lost response, open [routing operations](agent-operations.md) to inspect the existing request before retrying. Return to the same selection after viewing the evidence.


## Trust the connections

Follow the [ownership model](architecture.md). Use explicit, permission-checked relations between project, capability, workstream issue, objective, engineering contract, conversation, run and evidence. A matching label, checkout name or registry key alone proves no relationship. Show unknown or conflicting links without guessing. Rebuild the view from authoritative records.

Prefer Orca for persistent project conversations and Archon for repeatable execution where qualified. The [agent registry](../../src/agents/registry.py) and [agent API](../../src/routers/agents.py) alone do not establish either integration. Show the host, responsible role, last observation, active assignment, next trigger and limits. Distinguish an attached session, a reachable recipient and a running job.

Follow [communication rules](communication.md) for routing. Identify the originating question, intended recipient and delivery state. Distinguish opening a chat, sending a message and starting work. For each control show scope, effect and acknowledged result. Pausing future starts leaves current work running. A stop request remains pending until the executor confirms it. Lost contact means unknown.

## How to judge this proposal

First walk an existing change from the project page to its evidence and back using read-only examples. Then test a cross-area effort and a replacement agent. Count missed asks, duplicate requests, manual relays, time to a usable evaluation and occasions requiring GitHub. Check that stale builds, unavailable hosts and incomplete records cannot produce a false success. Separately qualify any writes or controls.

Open choices include where projects maintain capability references, which evidence can be replayed on a phone, when specialized viewers justify embedding and how each host can confirm control actions. The examples set evaluation goals without choosing a storage schema or authorizing a pilot.
