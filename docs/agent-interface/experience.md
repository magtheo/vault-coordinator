# Dashboard and navigation

[Proposal](vision.md) · Illustrative screens with fictional values. No live status is implied.

## Product direction

The [operator dashboard](operator-dashboard.md) connects product capabilities, workstreams, conversations, evaluation and operations. Projects should eventually explain what has been built and let the owner try it. Workstreams explain what is changing and who is responsible. The initial navigation below remains scoped to the pilot.

## Primary views

Start with the existing navigation: Today and Projects, plus Workstreams. Keep each useful on its own. Add Messages and Infrastructure only when the corresponding reads are qualified. Use the same destinations on phone and desktop. Keep agent details, evidence and source health one level down. Preserve the user's filters on return.

- **Today** leads with explicit decisions, relevant failures and a resume point. Separate notifications from requests.
- **Projects** keeps its current role: each project with its areas, lead and evidence. Revisit its place only after the added views have shown their value.
- **Workstreams** opens context, attached sessions and optional conversation links. Open a linked thread without leaving the selected workstream behind.
- **Messages** (later) filters selected conversations by workstream, participant and state. Distinguish “Needs me”, “Waiting for agent”, “Reply available” and “Delivery unknown”. Show the original source and last check. Follow [non-consuming read rules](messaging.md#privacy-and-display). No send button in the first view.
- **Infrastructure** (later) groups observations by host. Show Orca reachability, Archon runs and holds, and messaging connectivity separately. Drill into a host for agents and source health. A mailbox outage says nothing about a running job.

## Workstream-centered journeys

The following describes the target experience. The first slice supports inspection, resume navigation and direct source links only. Actions in later columns use existing tools/procedures outside the dashboard until separately authorized and qualified.

| User intention | Cockpit v0 | Later experience, subject to evidence and separate scope |
| --- | --- | --- |
| Start a new line of work | Open the existing Workstreams registration instructions; no creation in this view. | Choose an optional working pattern, prepare a workstream definition and attach/start a suitable agent after explicit owner initiation. |
| Resume a collaboration | Open Workstreams, select its code, read intention, last accepted checkpoint, resume and sources; reopen the exact recorded chat or copy the locator. | Supply current context to an eligible new or existing session through a qualified launch/resume path. |
| Direct or supervise work | See referenced lead, attached collaborators, engineering links, unknown or explicitly observed state. Use the current lead/Orca conversation to give direction. | Draft a scoped assignment or handoff with exact recipient, evidence, authority and preview; send only over a qualified route. |
| Discuss a choice | Read the originating request and open the recorded advisor conversation without forwarding anything. | “Ask about this” in the selected context; private exploration remains private until a separate reviewed handoff. |
| Review or decide | From Today, open the authoritative ask or candidate revision; decide in the existing owner procedure. Refresh on return, never dismiss by viewing. | A narrow verified action only if its command enforces the same authority and stale-state checks. |
| Close or move on | Read the outcome and resume/remaining questions; follow the issue or existing workstream management instructions. | Propose closure when the intention has been achieved; only the owner changes lifecycle. |

Primary navigation uses **Today · Workstreams · Projects** alongside the existing personal features. A Workstreams list/detail is the working surface; it is not an issue board. Desktop can show list and detail side by side. Phone uses a list followed by a detail page with a reliable back path. The existing Projects view is not replaced.

### Workstream detail ordering

| Section | First useful content |
| --- | --- |
| Intention | Owner-authored objective, stable workstream code, lifecycle and canonical source link. |
| Needs you | Actual independent unresolved Ask records from the accepted projection; engineering requests link to their authoritative home. Neither a label nor a mention counts. |
| Continue | Full most recent accepted Resume per attached session, checkpoint timestamp and source; identify conflicting or missing accounts. |
| People and agents | Persistent collaborator references (including lead if explicitly recorded), attached sessions and detached history separated. No inference of a primary contact from activity or author name. |
| Linked work and outcomes | Explicit safe links to project areas, issues, PRs and material findings/decisions from accepted checkpoints, with provenance and freshness. Labels on dated checkpoints are not live engineering verdicts. |
| Source health | What was read, latest attempt, last success if known, and unavailable runtime or queue coverage. A running health endpoint does not establish launcher integrity. Do not infer that work is safe to continue. |

For the coordinated-team pattern, the owner contacts the existing lead for contracts, allocation, reviews and integration; named builders remain responsible for their distinct scopes. The detail uses links to the relevant authority records rather than inventing a workstream-level chain of command. For a solo advisor investigation, the same surface can be just one conversation and a resume point.

## Project and workstream workspaces

Beyond the pilot, Projects opens a portfolio with active objectives, meaningful changes and owner requests per accessible project. Selecting a project shows vision, priorities, areas, capabilities, current streams, product health, leadership and proposed next steps. Distinguish missing coverage from no work. Open a [capability](product-understanding.md) or filter the shared workstream list by project, area, objective, advisor, state or needs me. Preserve pinned streams and the device's chosen home.

Inside one stream group the following by the task at hand, with stable links to the underlying selection.

- **Overview and conversation** show the core objective, progress, next step, blocking decision and chosen [agent thread](messaging.md#conversations-inside-the-dashboard).
- **Definition, design and plan** expose requirements, assumptions, acceptance criteria, alternatives, dependencies, sequence and [revision differences](operator-dashboard.md).
- **Work and decisions** connect issues, changes, unanswered choices and original answers. History retains handoffs, significant changes and superseded decisions.
- **Verification** opens [prepared evaluation](product-understanding.md) and prior evidence.
- **Agents and operations** distinguish responsibility, contactability and [executions](agent-operations.md).

Keep conversations and operations scoped when switching views. The pilot's Messages and Infrastructure reads can supply parts of these destinations. On a phone return to the originating question without losing selection. On desktop compare the selected record and chat side by side. Hide routine events from Today and keep them discoverable in history.

### Enduring project understanding (target, not pilot)

Projects opens an enduring product brief with local Overview, Capabilities, Systems and Development sections. These are connected perspectives, not separate tracking systems. Open a capability or subsystem as the central document, with the same compact contextual Discuss entry and explicit pin/return behavior as a delivery. Link intended experience to demonstrated behavior, system boundaries, design rationale, limitations, and relevant workstream/delivery/evaluation records. On phone use focused pages and the same navigation/return semantics. The first fixture needs only one Waydown capability and subsystem; see [product understanding](product-understanding.md#enduring-product-understanding--owner-supported-refinement-28-december). No new canonical knowledge store, graph or live integration. Existing Projects and Cockpit behavior remain unchanged until separately authorized.

### Consolidated objective workspace (target, not pilot)

For the broader workstream experience, [the interaction contract](operator-dashboard.md#workstream-interaction-contract--proposal-28-december-2026) is the detailed design authority proposal, consolidating the room idea from [#10](https://github.com/magtheo/vault-coordinator/pull/10). Its Overview, Definition & plan, Work & evidence and Evaluate views group the same records by owner task. The six-section ordering above remains the narrower Cockpit preview's scope; do not reinterpret that scope as product delivery/evaluation or change it without a separate decision. [Screen designs](workstream-room-screens.html) illustrate the target. Preserve existing personal features and native navigation.

## Phone first

Reuse Today as the interruption entry point; Workstreams is the usual entry point for continuing an intention. Keep calendar and personal tasks available. The engineering section starts with the decision and its coverage. No charts, agent roster or machine statistics above the first request.

Without a [qualified queue source](build.md), replace the first two rows with “Queue coverage unavailable · Open lead checkpoint”. Keep known advisor questions in their own section. Never display zero for unread decisions. The example below assumes a structured queue fixture.

| Today · Kodeverket | Action |
|---|---|
| **Waiting for you · 1 known** · checked 10:42 · partial coverage | Check sources |
| **Choose the review scope** · Lead · Q-17 rev 2 · requested yesterday | Open request |
| Run status unavailable · last success 09:25 | View last observation |
| **Continue** · Product exploration · Which trade-off remains unresolved? | Open advisor chat |
| Project · 2 areas · 1 known hold | View project |

Selecting the request shows its exact wording, who asked, owning project, revision, options and recommendation if supplied, evidence, linked discussion and last observation. The primary action opens the authoritative record. On return, refresh that source and preserve the scroll position. Keep the card until its source resolves or supersedes it. Viewing, copying and navigating never dismiss a request.

When every required source was read successfully and there are no open requests, say “No open requests in the checked sources” and show the time and scope. With a failed source say “Coverage incomplete” even if the known count is zero. Show cached requests as last known. When identity is ambiguous, offer the source list and avoid choosing a target.

## Desktop

Keep the same identifiers and ordering. Select a row to inspect evidence without losing the list.

| Navigation | Filtered list | Selected detail |
|---|---|---|
| Today | Waiting for you · 1 known | Q-17 rev 2 · full question |
| Projects | Kodeverket · Lead | Evidence and source history |
| Workstreams | Product exploration | Related conversation |
| Messages | Review question · reply available | Original thread and participants |
| Infrastructure | yoga · run status unavailable | Last success and failure reason |

Use a stable link for each selection. Back restores filters and selection on either device. Never place credentials, transcripts or question text in a URL.

## What each view contains

- **Waiting for you.** Group by project, then show explicit urgency and oldest outstanding requests first with a stable source ID tie-break. Separate owner decisions, open advisor questions, and operational alerts. Show links to related alerts under the request when explicitly identified. A failing job alone has no decision attached.
- **Projects and areas.** Show responsible lead, relevant area plan, current checkpoint, open engineering requests, runs and holds with source links. Related workstreams appear through explicit references. A missing area leads to an ungrouped row. Personal streams need no project.
- **Workstreams.** Search name, code and intention. Filter by project link, status, waiting for input, explicit blocker or available resume link. Filters can overlap. “Has resume link” says nothing about execution readiness. Show the reason for a dependency when supplied.
- **Workstream detail.** Start with the intention and next unresolved thought. Show the last accepted checkpoint per attached session with date and source. Distinguish referenced collaborators, detached history, rejected records and open questions. Preserve divergent accounts side by side. Link to any owner-maintained plan in the issue. Never turn its checkboxes into another queue.
- **Agents and machines.** Start as linked details on a project. Separate role, recorded session, observed process and host reachability. A verified link may open the named chat. For unavailable or ambiguous destinations, copy a locator or open the source issue. Any operation that can wake a workspace stays outside the read-only interface.
- **Messages and decisions.** Initially link to the originating record. Only a later approved trial could show a preview, an explicit send confirmation, a receipt and a separate disposition. See [communication](communication.md).

## Interaction checks

At 360 CSS pixels and with large text, keep the request and destination readable without horizontal scrolling. Use generous touch targets, keyboard focus, descriptive links, text status labels and high contrast. Allow reduced motion and low-refresh displays. Never rely on a color or pulsing dot. Show absolute timestamps with timezone alongside relative ages on detail.

Test leaving the PWA for a signed-out browser, a private link denied on a second device, a deep link that cannot open, and a refresh while reading a selected row. Preserve a safe way back. Hide inaccessible content when permissions change. Do not silently open a similar chat or mark an item complete.

## Prepare handoff

Future interaction (outside Cockpit v0) from a workstream detail page, separate from the read-only pilot. Accept a conversational request such as “Prepare an independent review of the dashboard” and show editable suggestions. Keep a simple question and link compact.

| Field | Example |
| --- | --- |
| Workstream | Agent Interface |
| Assignment and purpose | Review the proposed interface independently |
| Perspectives | Architecture, reuse, usability and authority |
| Recipient | Recommend an eligible recipient and explain why |
| Required tools | GitHub read access |
| Independence | Required, verify prior involvement |
| Authority | Read-only, linked to its source |
| Context depth | Standard |

**Generate handoff** opens **Preview**. Review the text, evidence, intended audience and missing capabilities. **Copy** copies the reviewed text. **Open destination** is available only for a verified navigation link without activation side effects. Neither action sends anything. Editing a displayed permission cannot grant it. See [recipient selection](assignments.md).

## Ask about the selected record

On desktop, **Ask about this** opens a side panel beside the evidence. Keep the selected row and filters visible. On a phone, open a sheet with the record name, source age and **Back to evidence**. Preserve scroll and draft locally during the interaction. Closing the panel stops capture. Never squeeze the desktop layout onto a phone.

Show the selected context, a text field and optional push-to-talk. **Show evidence** focuses the cited field. **Prepare** opens an editable preview with the recipient, disclosed content and expected effect. Offer **Return to discussion** and **Discard**. Keep the [advisor modes](assistant.md#interaction-modes) distinct from permissions. Check keyboard navigation, large text and a visible stop control at 360 CSS pixels.
