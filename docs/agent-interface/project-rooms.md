# Document-based project and workstream rooms

Product direction agreed in discussion with Theo, 26 December 2026. This is a design proposal for review, not an implementation or execution grant. It extends the [agent interface vision](vision.md) without changing the current Cockpit trial.

## The product experience

Vault Coordinator should be the place where Theo enters a project, understands what it is trying to accomplish, and works with its agents. Projects and workstreams should be document-based: the shared record must survive a chat, agent or host being replaced. Conversations are how the participants discuss the work, not the canonical record of the work.

A project opens with its durable brief, current priorities, project lead and strategic advisor, active workstreams and outstanding decisions. A workstream opens with its own intention, current plan, linked work, people, evidence and next action. Today remains the cross-project attention inbox. Direct entry into a workstream remains useful when returning to an ongoing collaboration.

A workstream can span several technical areas or projects. Project membership is a reference, not a new ownership hierarchy or a reason to create duplicate workstreams.

## Shared documents and ownership

| Record | Canonical home | Contents and responsibility |
| --- | --- | --- |
| Project brief | Existing project/portfolio documentation | Vision, product outcomes, priorities, constraints, links to active workstreams and durable project lead/advisor roles. Theo owns direction; advisors can recommend changes, and the lead keeps authorized operational references current. |
| Workstream definition and continuity | Existing Workstreams issue and its accepted checkpoints | Core intention, rationale, current plan, meaningful changes, open questions, verified collaborator/session locators and links to project evidence. The owner controls the definition; attached sessions append their own checkpoint events under the existing convention. |
| Delivery plan, contracts and verification | Project issues, specifications, PRs, verification catalog and Dev Blueprint authorization records | Requirements, acceptance criteria, dependencies, bounded assignments, precise candidate revisions, review evidence and decisions. The responsible lead maintains the delivery plan; existing approval and verification rules control changes. |
| Conversations and runs | Their originating systems (Orca, Archon, supported external clients) | Discussion, drafts, execution output and proposals. Attach or reference the relevant session; capture only material conclusions and handoffs in the owning record. |

Prefer reusing the existing project brief, area profiles, role records and issue links. If a brief is genuinely missing, propose one version-controlled Markdown document in the project's existing documentation structure. The exact path, link representation and access mechanism should be established on a real project before introducing a common schema. Do not create a separate canonical copy in Vault Coordinator. It may compose these records into one document-oriented view, with source links and freshness or coverage indicators.

## A shared collaboration room

A project room gives Theo, its lead and its advisor one common place to discuss direction. Individual workstreams may have their own smaller room when a sustained collaboration benefits from one. A room is a presentation and coordination concept, not necessarily a new group-chat transport. Initially it can show the shared document, linked conversations and selected handoff records; the eventual shared conversation must be qualified against the actual clients.

- **Theo:** sets objectives, changes priorities, answers consequential questions and makes reserved decisions.
- **Lead:** owns delivery coordination within the current mandate, decomposes contracts, assigns builders, manages dependencies and correction rounds, commissions independent reviews, and checks integrated outcomes against the objective. A lead does not acquire new approval or merge authority through room membership.
- **Advisor:** challenges assumptions, priorities and alignment with the wider project. Helps identify unknowns and recommends next steps. Strategic advice, operational advice and independent verification remain distinct; being an advisor does not automatically make a review independent or grant execution authority.
- **Builders and reviewers:** work in appropriately isolated sessions, with precise assignments and evidence. Keep their sessions, relevant issues and reports reachable without requiring Theo to read every worker's messages.

These are durable responsibilities, not a requirement to run three or more permanent agents per room. Reuse the smallest sufficient qualified team. A lead or advisor may cover several workstreams; temporary builders, reviewers and area specialists can come and go.

The shared room should highlight a concise timeline of meaningful proposals, decisions, blockers and handoffs, not forward every message. Theo can choose to discuss privately with the advisor, direct the lead, inspect a specific worker session, or return to the shared document. A finished reply, a completed assignment, a verified result and an owner decision are different states.

## Starting, working and returning

1. Open the project brief and select an existing workstream or intentionally register a new one.
2. Read the current objective, plan, related contracts, lead/advisor and outstanding decisions. Resolve conflicting or unavailable sources explicitly.
3. Start or resume the chosen conversation with the project and workstream identifiers, relevant record links and bounded role/assignment context. Registration alone does not authorize work; use the existing admission and launch mechanisms when qualified.
4. The participants discuss and execute in their supported systems. The lead and advisor can propose meaningful handoffs. Route only through a permitted, qualified path; otherwise provide an editable manual handoff or copy/open fallback. Do not imply a stored message was read or acted upon.
5. Preserve new decisions and evidence in the owning document or issue, linking the checkpoint rather than duplicating contracts or chat transcripts. Routine turns require no extra GitHub comment. Changes to the goal or material scope require the owner's decision; conflicting or stale evidence stays visible.
6. On return, Theo sees what changed, what needs him, where to continue, and which evidence or agent is relevant. A replacement agent recovers the same documents, verifies current state and resumes within the established authority.

For example, EverShift's project brief could link terrain performance, world consequences and asset production. The project advisor can challenge whether terrain quality is still the priority; the terrain lead can coordinate a bounded laptop qualification and its independent technical review. The terrain workstream links the accepted test protocol, current candidate, human visual gate and relevant conversations. The room can show the unresolved visual decision, but only the authoritative record establishes what was accepted. No new workstream, contract, permission or product direction is implied by this example.

## First qualification and explicit non-goals

Use one existing project and its existing workstream, with a real lead/advisor collaboration and linked delivery issue. Demonstrate:

- Theo opens the project and finds the right workstream and current project direction without reconstructing chat history.
- Both collaborators recover the same authoritative context even after a session replacement; divergent or missing evidence is called out.
- One meaningful lead-to-advisor or advisor-to-lead handoff is visible or explicitly unavailable; ordinary worker turns do not create duplicate reports.
- A changed plan becomes visible through its source record, with rationale and a clear next step. No unauthorized direction change, session launch, approval or merge occurs.
- A verified candidate can be opened from the relevant decision and returned to; an outdated candidate is marked for recheck, not presented as actionable.
- The matched direct-GitHub/Orca comparison demonstrates lower owner effort without hiding gaps or increasing maintenance. Keep the existing [Cockpit acceptance contract](build.md) and [proposed operating comparison](https://github.com/magtheo/dev-blueprint/pull/307) separate from eventual room functionality.

This proposal does not change Workstreams' owner-initiated registration, append-only event convention, or project authority. It does not require a new database, duplicate project tracker, group-chat server, orchestration engine, role-card system, deployment, agent activation or automatic forwarding. Project/room document references, permissions, source revision validation, transport and launch behavior still need qualification before live use. Existing product delivery should continue independently.

## Related designs

- [Workstreams repository and convention](https://github.com/magtheo/workstreams) and [management skill](https://github.com/magtheo/workstreams/blob/main/skills/manage-workstreams/SKILL.md).
- [Vault Coordinator automatic routing objective, PR #8](https://github.com/magtheo/vault-coordinator/pull/8) and [current workstream-first preview, PR #7](https://github.com/magtheo/vault-coordinator/pull/7).
- [Dev Blueprint Idea 54 target operating model, PR #273](https://github.com/magtheo/dev-blueprint/pull/273), [coordination record #252](https://github.com/magtheo/dev-blueprint/issues/252), [Trial 13 draft #314](https://github.com/magtheo/dev-blueprint/pull/314): governing execution/role design and fixed-plan grant qualification, not room implementation.
- [Communication](communication.md), [authority](authority.md), [messaging](messaging.md) and [agent interface workstream #21](https://github.com/magtheo/workstreams/issues/21).

Keep this proposal reviewable separately from the ongoing runtime and Cockpit trials. If adopted, consolidate the product direction into the existing vision and experience documents rather than maintaining competing designs.
