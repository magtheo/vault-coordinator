# Dashboard and navigation

[Proposal](vision.md) · Illustrative screens with fictional values. No live status is implied.

## Primary views

Start with the existing navigation: Today and Projects, plus Workstreams. Keep each useful on its own. Add Messages and Infrastructure only when the corresponding reads are qualified. Use the same destinations on phone and desktop. Keep agent details, evidence and source health one level down. Preserve the user's filters on return.

- **Today** leads with explicit decisions, relevant failures and a resume point. Separate notifications from requests.
- **Projects** keeps its current role: each project with its areas, lead and evidence. Revisit its place only after the added views have shown their value.
- **Workstreams** opens context, attached sessions and optional conversation links. Open a linked thread without leaving the selected workstream behind.
- **Messages** (later) filters selected conversations by workstream, participant and state. Distinguish “Needs me”, “Waiting for agent”, “Reply available” and “Delivery unknown”. Show the original source and last check. Follow [non-consuming read rules](messaging.md#privacy-and-display). No send button in the first view.
- **Infrastructure** (later) groups observations by host. Show Orca reachability, Archon runs and holds, and messaging connectivity separately. Drill into a host for agents and source health. A mailbox outage says nothing about a running job.

## Phone first

Reuse Today as the entry point. Keep calendar and personal tasks available. The engineering section starts with the decision and its coverage. No charts, agent roster or machine statistics above the first request.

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

Future interaction from a workstream detail page, separate from the read-only pilot. Accept a conversational request such as “Prepare an independent review of the dashboard” and show editable suggestions. Keep a simple question and link compact.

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
