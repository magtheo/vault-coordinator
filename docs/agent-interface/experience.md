# Dashboard and navigation

[Proposal](vision.md) · Illustrative screens with fictional values. No live status is implied.

## Workstreams-first preview, 24 December 2026

The following changes apply to the proposed operational evaluation of [the reviewed build](https://github.com/magtheo/vault-coordinator/pull/5#issuecomment-8046177302). Keep [the design record](https://github.com/magtheo/vault-coordinator/pull/6#issuecomment-8028680517) as the visual baseline. For this comparison, the preview takes precedence over the illustrative screen order below.

| Destination | First interaction | Limit |
| --- | --- | --- |
| Workstreams | Open a collaboration, search, filter or pin it for this tab. | A dated preview describes the last record. It carries no instruction to act. |
| Workspace | Read the intention and open questions, then resume the selected conversation. Expand findings and sources as needed. | With several attached sessions, choose a conversation. Selection lasts for this visit. A newer checkpoint cannot replace it. |
| Today | Open a question in its originating collaboration. Follow the source to answer. Personal remains available. | Show confirmed questions from fully read sources. List gaps separately. The engineering queue is unknown. The Kodeverket link only opens the checkpoint. |
| Projects and machines | Inspect the existing project and machine views. | No additional execution controls or agent status claims. |

The owner contacts the lead for coordination and an advisor for independent discussion. Keep routine corrections between builders, reviewers and their lead. A review, an unread message and a checkpoint each have their own purpose. Only an explicit unresolved request belongs in the attention count. Keep [messaging](messaging.md) and [assignment preparation](assignments.md) separate. Neither is enabled by this preview.

### Preview setup and rollback

The default build still opens Today and requests Kodeverket only when the capability is enabled. For the comparison, build the frontend with `VITE_WORKSTREAM_TRIAL=true npm run build`. The flag changes the home screen and requested keys. Access still depends on the authenticated server's existing allowlist and capability checks.

| Server mapping key | Required issue in magtheo/workstreams | Exercise |
| --- | --- | --- |
| kodeverket | [#12](https://github.com/magtheo/workstreams/issues/12) | Distinguish a dated resume from current engineering authority |
| agent-interface | [#21](https://github.com/magtheo/workstreams/issues/21) | Select the correct conversation and recover it after navigation |
| terrain-assets | [#8](https://github.com/magtheo/workstreams/issues/8) | Find an artifact review and its source |

For offline checks, use sanitized fixture paths for each mapping with the corresponding issue URL. A mismatched response must be withheld. Run `npm test` with the flag both unset and set. Check the built app at 360 px and desktop width, including Back, refresh, one failed source and two conversations with different checkpoint dates. The legacy /today/ask/{id} link belongs to Kodeverket. New links include the workstream key.

A live preview requires separate authorization for the host, mappings and read credential. Keep credentials server-side. The read capability applies to all configured mappings, so confirm the intended audience before enabling additional mappings. To restore the previous preview, restore its build and server mappings, withdraw any temporary read access and verify the original landing page. The frontend flag alone does not remove server access.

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

## Registry, list endpoint and home preference (rework, 24 December 2026)

Appended, not rewritten: the approved design above is unchanged. This
section records the registry-driven rework of the first slice.

- **The registry is the only source.** Each entry in
  `workstreams_overview.projects` holds only what the app cannot read
  from the workstream itself: the key, the source (repo and issue),
  credentials or a fixture path, and an optional linked source
  (`engineering_queue: {link, label}`). The title, intention,
  conversations and questions keep coming from the issue through the
  pinned projector. Adding a workstream is one configuration entry: no
  code change, no new build. No project keys, repo names, issue numbers
  or source URLs are hard-coded.
- **Linked sources live on the entry.** Where an entry configures a
  linked source, its snapshot carries the link and label; where none is
  configured, the queue is reported as not connected, with no link.
- **The server says which workstreams exist.** `GET /v1/workstreams`
  lists the keys — and only the keys — the calling principal may read,
  under the overview's existing rules and feature flag; unknown and
  inaccessible keys stay indistinguishable. The optional server defaults
  for the home screen and the registration link ride on this endpoint.
  The frontend fetches the list, then requests each overview by key.
- **The home screen is a preference.** Workstreams-first or
  Today-first is a per-device setting the owner can change in the app
  ("Set as home" on either screen); an optional server default applies
  when the device has not chosen. One build serves both.
