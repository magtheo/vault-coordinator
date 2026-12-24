# Agent interface in Vault Coordinator

Design proposal · Updated 24 December 2026 · Implementation scope remains governed by the recorded authorizations in [Dev Blueprint #264](https://github.com/magtheo/dev-blueprint/issues/264), including the separate Q-54 and bounded Cockpit v0 work. This document defines the intended product experience.

Theo should be able to open the coordinator on a phone during a break, identify any decision that genuinely needs him, and return to the right conversation or engineering record within a minute. At a desk he should be able to check the evidence behind the same answer. An advisor should eventually be able to ask the same questions within its own permissions.

## Workstream-first operation

The owner should normally enter a continuing collaboration through its workstream, then open the right lead, builder or advisor and the owning engineering record. Today is the interruption/decision inbox; Workstreams is the continuity workspace; Projects remains the engineering map. Orca remains the place where local agents actually work. GitHub and the existing Dev Blueprint procedures remain the source of truth. An ordinary issue or run does not need a workstream.

The desired experience is to start or resume a meaningful line of work once, recover its intention and collaborators regardless of chat or host, discuss a choice in a suitable agent conversation, and return to the owning record to authorize or review the outcome. Acknowledging an observation does not resolve a request. Agents may eventually use the same scoped read model, propose a handoff or guide the owner through the interface; execution and delivery remain independently qualified.

Use the [working-pattern proposal](https://github.com/magtheo/workstreams/pull/7) to choose the lightest useful organization: investigation, individual delivery, coordinated team or autonomous batch under an existing mandate. These are optional ways to organize collaboration, not new roles, fields or execution grants.

Start with [Cockpit v0 — Operational visibility](build.md#cockpit-v0--operational-visibility): one Kodeverket collaboration, one read view, existing conversations and evidence links. It must reduce owner coordination minutes per useful product outcome. No new orchestration layer, parallel backlog or implementation prerequisite for ordinary product work.

## Automatic communication as a product objective

The target experience minimizes the owner's role in forwarding routine messages between agents, across workstreams, projects and hosts. Leads coordinate implementation, reviews and integration within their mandates. Advisors can exchange permitted evidence requests and findings with the responsible participants. Routine exchanges stay with those participants; consequential choices, reserved approvals and exceptions requiring the owner's intervention reach Today through their existing authoritative records.

Native Orca communication follows [Dev Blueprint #264](https://github.com/magtheo/dev-blueprint/issues/264) and [Trial 10](https://github.com/magtheo/dev-blueprint/pull/281), independently of Vault Coordinator. The same objective extends to external advisors through [qualified messaging paths](messaging.md), subject to the actual clients' capabilities. Web conversations may require attended retrieval; unsupported delivery or activation remains explicit.

Workstreams provides the collaboration context and links to verified conversations. Vault Coordinator presents selected exchanges, outstanding requests, delivery uncertainty and outcomes as the sources become available. The routing policy and engineering authority remain with the existing systems. Standing, revocable routing grants permit routine exchanges within an agreed scope without requiring a separate owner decision for every message. A workstream association, message or receipt cannot grant execution authority.

The [roadmap](roadmap.md#automatic-routing-delivery-path) sequences qualification of this objective. [Communication](communication.md), [authority](authority.md) and the existing routing trials define its safeguards. This objective creates no new runtime authorization or implementation dependency for the read-only cockpit.

## The decisions this interface supports

| Question | What would help | Where the answer belongs |
|---|---|---|
| Does anything need me now? | Exact request, owner, consequences of waiting if supplied, source and age | Responsible lead’s queue or other explicit originating request |
| Can I leave the work running? | Last observed runs, holds and missing coverage alongside the current mandate | Execution system and project authorization records |
| Where was I thinking about this? | Intention, open questions, resume point and exact session links | Independent workstream and its attached sessions |
| Who can answer this? | Responsible role, verified endpoint if any, evidence link | Project records and supported runtime |
| Did my question get through? | Separate transport receipt and substantive response | Qualified transport and the originating request |

The advisor can challenge an assumption privately before anyone acts on it. A concrete evidence request may warrant a handoff. A tentative idea remains in the conversation. Moving between those states is a human or advisory judgment within explicit permissions.

## Three things can be true at once

An engineering issue can be approved, its runtime can be unreachable, and the advisor can still have an unresolved product question. Show all three facts separately. An area describes engineering responsibility. A workstream preserves an intention across conversations and can cross areas or projects. Neither contains the other. An attached session identifies a place to continue, with no implied assignment or right to act.

For example, the Waydown setup discussion may link to shared infrastructure and a product issue. Following either link must preserve the distinction between preparing a host and authorizing development. A proposed schedule, an available machine and a green check cannot establish permission to start.

## What would justify the effort?

Compare similar real interruptions with and without the proposed view. Record time to find the correct destination, wrong destinations, missed or duplicated decisions, unknown sources mistaken for clear, and minutes spent maintaining the system. Separate messages forwarded verbatim from ones Theo changed substantively and from decisions only he could make. Compare effort for comparable completed work. A quiet dashboard during a quiet week proves little.

The one-minute target is a design test. Establish a baseline before setting a rollout threshold. Stop if the view conceals uncertainty, misdirects a decision or needs another recurring agent report. Keep direct links if they solve the problem.

## Reading order and authority

1. [Experience](experience.md) describes screens and recovery paths.
2. [Architecture](architecture.md) describes how the same evidence could reach people and agents. [Workstream projection](../workstreams/design.md) covers the existing convention and host findings.
3. [Communication](communication.md) bounds a separate handoff experiment.
4. [Roadmap and acceptance cases](roadmap.md) explains what would justify each investment.
5. [Build path](build.md) maps the optional Kodeverket view to code, tests and rollback.
6. [Connector qualification](connector.md) traces a question and answer across clients and identifies unsafe fallbacks.
7. [Workflow scenarios](scenarios.md) walk through interruptions and private discussion with Theo.
8. [Tool alternatives](alternatives.md) compare Orca, Agent Mail, browser test runners and agent-driven exploration.
9. [Authority](authority.md) separates advisor judgment from enforceable permissions.
10. [Review and qualification](qualification.md) gives the review sequence, comparison exercises and stop conditions.
11. [Assignments and recipient selection](assignments.md) explains how to prepare a handoff and check capabilities before considering delivery.
12. [Conversational advisor](assistant.md) explores how to discuss a decision privately, show the relevant evidence and prepare an action for review.
13. [Computer use](computer-use.md) distinguishes structured access, browser exploration, native guidance and isolated work.
14. [Messaging outside Orca](messaging.md) describes a candidate route for participants that cannot receive Orca messages, across [two independent hosts](architecture.md#two-independent-execution-hosts). Native routing between Orca agents is proposed in [Dev Blueprint #264](https://github.com/magtheo/dev-blueprint/issues/264).

[Agent-interface #21](https://github.com/magtheo/workstreams/issues/21) preserves the design conversation. [Track C](https://github.com/magtheo/dev-blueprint/issues/255) owns the investigation. [#264](https://github.com/magtheo/dev-blueprint/issues/264) and the existing [Idea 40](https://github.com/magtheo/dev-blueprint/blob/main/ideas/40-a-lean-overview-page.md) process own the investment decision. These notes describe the target product and a candidate implementation home. They create no operating rules, rollout commitment or new source of authority.
