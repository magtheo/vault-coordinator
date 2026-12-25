# Developing a product through Vault Coordinator

Design proposal · 25 December 2026 · [Navigation and pilot](experience.md) · [Read architecture](architecture.md) · [Authority](authority.md)

After a week away, the owner should be able to see what changed in a product, try the relevant build, judge it against the original intention and steer the next change from the same place. Routine evaluation should require no GitHub reading or manual forwarding.

This is a target experience. [Cockpit v0](https://github.com/magtheo/vault-coordinator/pull/6) and the [workstream preview](https://github.com/magtheo/vault-coordinator/pull/7) have narrower scopes. This proposal enables no reads, writes, agent starts, routing, trials or changes to merge rules.

## Design guide

| Owner task | Design |
| --- | --- |
| Return to a product and understand changes | [Product understanding](product-understanding.md) |
| Find the work and talk to the right person | [Workspaces](experience.md#project-and-workstream-workspaces) and [conversation experience](messaging.md#conversations-inside-the-dashboard) |
| Explore, define, prototype and steer a feature | [Development experience](development-experience.md) |
| Judge a result against the original intent | [Evaluation and catalog](evaluation-experience.md) |
| Inspect or intervene in running work | [Agent operations](agent-operations.md) |
| Check sources, sequencing and acceptance | [Architecture](architecture.md), [delivery sequence](roadmap.md#operator-dashboard-delivery-sequence) and [scenario checks](operator-scenarios.md) |

Use the [development method proposal](https://github.com/magtheo/dev-blueprint/pull/309) for responsibilities and the [workstream model proposal](https://github.com/magtheo/workstreams/pull/27) for continuity. These designs describe the goal. The existing pilot remains narrower.

### Agent coordination

Use [conversation experience](conversation-experience.md) for contextual chat, [routing operations](routing-operations.md) for outstanding responsibilities, and the [runtime investigation](runtime-investigation.md) to check the installed Orca setup before proposing new infrastructure.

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

## Explore the product after the workstream ends

A project keeps its vision, areas, user journeys and capabilities. A capability describes something the product does for a user or another system. One capability can involve several areas and evolve through multiple workstreams. Keep it discoverable after those streams close.

Show the last accepted behaviour alongside changes under evaluation. Label what is actually available in each environment. A merged change may still await deployment or human evaluation. The project page should explain changes in product language and link each claim to a source and revision.

| Capability section | Useful content when applicable |
| --- | --- |
| Purpose and context | User outcome, relevant vision, dependencies, constraints and why this design was chosen |
| What changed | Before and after, limitations, affected workflows, known regressions and remaining gaps |
| UI and behaviour | Screens, playable builds, recordings or an interactive scenario with a reset action |
| KPIs and performance | Metric definition, unit, baseline, target, measured value, environment, sample and date. Flag incomparable measurements. |
| Verification | Requirements, acceptance criteria, catalog methods, exact results, missing proof and human judgments |
| Continue development | Related decisions, workstreams and issues, discuss with advisor, propose a change or revisit a trade-off |

Omit irrelevant sections. Show missing required evidence explicitly. A project with no UI can offer a reproducible benchmark or input/output example. Start with ordinary text, media, tables and links. A specialized viewer might later be a separately launched app or an isolated microfrontend. Require version matching, an accessible fallback and explicit permissions before embedding. A viewer receives no ambient authority to dispatch work or accept results.

## From conversation to a build

Consider an illustrative Evershift request to reduce visible terrain transitions during fast travel without increasing memory use.

1. Open Terrain streaming and discuss the problem with the advisor. Keep the affected terrain and rendering areas linked to one workstream. Surface existing efforts before offering owner-initiated registration.
2. Put the proposed objective, scope, alternatives, unresolved questions and evaluation plan beside the conversation. Show edits as a difference from the last agreed definition. Let the owner resolve questions, request investigation or choose a bounded prototype now.
3. Show what the lead proposes to build, dependencies, issues, acceptance criteria, intended agents, resource limits and where work must stop. Distinguish agreement on the design from authorization to start specific work. If the start route is unavailable, explain the required handoff.
4. Keep decisions, linked chats, assigned agents, actual executions and verification reachable from that workstream. Show which activities can continue while one question waits. A changed requirement should reveal affected work and proof before anyone relies on the old plan.
5. Return with comparable traversal recordings, a runnable scenario and memory measurements. Ask whether the transition still distracts the player. Keep that judgment separate from the memory result. Carry the accepted behaviour and remaining limitations back to the product view.

## Make evaluation ready before asking

The catalog describes available methods and their limits. The approved change specifies the required proof. A result records what happened on a particular revision. Let the owner browse methods by capability, see uncovered requirements, propose a missing scenario and request an authorized rerun. Changes to methods go through their owning project.

A review opens with a short explanation of the change, its purpose, what passed, remaining uncertainty, estimated effort and one primary action. Prepare the correct build, fixture or save, instructions, expected behaviour, reset and comparison before surfacing it. Verify access from the intended device. If the build expires, label the evaluation unavailable and return preparation to the lead. Preserve earlier feedback against the revision seen.

- For [Kodeverket lesson notes](https://github.com/magtheo/platform-core/issues/323), open the prepared teacher view in the relevant states. Separate a visual judgment from checks that require staging.
- For [Waydown combat](https://github.com/magtheo/waydown/pull/11), replay the same encounter. Ask about readability and enjoyment even when deterministic checks pass.
- For terrain, identify the camera path, world seed, build, hardware and settings. Explain any difference that prevents a fair comparison.

Let the owner accept a specific criterion, request revision, defer or describe a new idea in plain language. Show the interpretation and destination of feedback. A new preference should not silently rewrite the original contract. Human evaluation, merge and release remain separate actions.

## Trust the connections

Follow the [ownership model](architecture.md). Use explicit, permission-checked relations between project, capability, workstream issue, objective, engineering contract, conversation, run and evidence. A matching label, checkout name or registry key alone proves no relationship. Show unknown or conflicting links without guessing. Rebuild the view from authoritative records.

Prefer Orca for persistent project conversations and Archon for repeatable execution where qualified. The [agent registry](../../src/agents/registry.py) and [agent API](../../src/routers/agents.py) alone do not establish either integration. Show the host, responsible role, last observation, active assignment, next trigger and limits. Distinguish an attached session, a reachable recipient and a running job.

Follow [communication rules](communication.md) for routing. Identify the originating question, intended recipient and delivery state. Distinguish opening a chat, sending a message and starting work. For each control show scope, effect and acknowledged result. Pausing future starts leaves current work running. A stop request remains pending until the executor confirms it. Lost contact means unknown.

## How to judge this proposal

First walk an existing change from the project page to its evidence and back using read-only examples. Then test a cross-area effort and a replacement agent. Count missed asks, duplicate requests, manual relays, time to a usable evaluation and occasions requiring GitHub. Check that stale builds, unavailable hosts and incomplete records cannot produce a false success. Separately qualify any writes or controls.

Open choices include where projects maintain capability references, which evidence can be replayed on a phone, when specialized viewers justify embedding and how each host can confirm control actions. The examples set evaluation goals without choosing a storage schema or authorizing a pilot.
