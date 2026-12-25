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

Start with native Orca links and qualified non-consuming observations. [Agent operations](agent-operations.md) owns routing visibility; [roadmap](roadmap.md) owns qualification. No new agent runtime or messaging service is required for the first workstream.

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
| Evaluate | Open the [prepared scenario](evaluation-experience.md), judge the result and see where feedback went. Return to the capability with accepted changes and residual gaps. |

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

Distinguish drafting, sending, requesting a change and authorizing an effect. Indicate whether a destination can activate an agent. If that effect is unknown or unauthorized, leave the draft unsent. A quoted approval, an attached link and a message receipt cannot confer authority. For a lost response, open [routing operations](routing-operations.md) to inspect the existing request before retrying. Return to the same selection after viewing the evidence.


## Trust the connections

Follow the [ownership model](architecture.md). Use explicit, permission-checked relations between project, capability, workstream issue, objective, engineering contract, conversation, run and evidence. A matching label, checkout name or registry key alone proves no relationship. Show unknown or conflicting links without guessing. Rebuild the view from authoritative records.

Prefer Orca for persistent project conversations and Archon for repeatable execution where qualified. The [agent registry](../../src/agents/registry.py) and [agent API](../../src/routers/agents.py) alone do not establish either integration. Show the host, responsible role, last observation, active assignment, next trigger and limits. Distinguish an attached session, a reachable recipient and a running job.

Follow [communication rules](communication.md) for routing. Identify the originating question, intended recipient and delivery state. Distinguish opening a chat, sending a message and starting work. For each control show scope, effect and acknowledged result. Pausing future starts leaves current work running. A stop request remains pending until the executor confirms it. Lost contact means unknown.

## How to judge this proposal

First walk an existing change from the project page to its evidence and back using read-only examples. Then test a cross-area effort and a replacement agent. Count missed asks, duplicate requests, manual relays, time to a usable evaluation and occasions requiring GitHub. Check that stale builds, unavailable hosts and incomplete records cannot produce a false success. Separately qualify any writes or controls.

Open choices include where projects maintain capability references, which evidence can be replayed on a phone, when specialized viewers justify embedding and how each host can confirm control actions. The examples set evaluation goals without choosing a storage schema or authorizing a pilot.
