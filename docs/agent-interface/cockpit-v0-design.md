# Cockpit v0: product and interaction design

[Design index](vision.md) · [Experience](experience.md) · [Build path](build.md) · **Refinement 2, 24 December 2026.** Theo approved the direction and asked for refinements before approving the experience. No implementation round, merge, deployment or live read is authorized by this document.

Theo rejected the Cockpit v0 interface in [PR #5](https://github.com/magtheo/vault-coordinator/pull/5) at `274816d`. It presents individual fields correctly but is a data viewer, not the operational workspace the [experience](experience.md) describes. The verified data layer stays as reviewed. This document proposes the experience to approve **before** another frontend round. Passing tests is not product acceptance.

All screens use the sanitized fixture (`tests/fixtures/workstreams/fixture-kodeverket-12.json` at `274816d`) passed through the pinned projector (`vendor/workstreams/workstreams-26b97da.mjs`). They use no field the contract does not return. Rows in the Personal section are stand-ins for the existing, unchanged TodaySchedule.

## Where the build differs from the design documents

| The documents ask for | PR #5 at `274816d` |
|---|---|
| Primary navigation of Today · Workstreams · Projects next to the personal features ([experience](experience.md#primary-views)) | Tabs are Today · Tasks · Calendar · Projects. There is no Workstreams destination; the cockpit is a compact panel inside the personal Today. |
| Separate owner decisions, open questions and operational alerts ([what each view contains](experience.md#what-each-view-contains)) | One "Waiting for you" list. Warnings are hidden behind a Details expander. |
| Selecting a request shows the exact wording, who asked, project, evidence, linked discussion and last observation ([phone first](experience.md#phone-first)) | There is no request detail. Rows link straight to GitHub. |
| A Workstreams list and detail: side by side on desktop, list then detail with a back path on phone | Only an expanding panel. There is no list, search, filters or side-by-side layout. |
| A stable link for each selection; Back restores filters and selection | There is no routing. View state is held only in memory. |
| Consistent hierarchy and contrast | A separate cockpit stylesheet. Emoji tab icons. `#888` on `#2a2a2a` is about 4:1, below AA for small text. |

## Theo's decisions so far

Given on 24 December 2026, in review of this PR at `e318092`:

1. **Navigation:** one shared Today, with Development first.
2. **Visual system:** applies to the whole app, preserving existing functionality.
3. **Experience:** the direction is approved. Refine it before implementation, around four points:
   - Workstreams should feel like the central workspace.
   - A question should be tied to its collaboration and conversation more strongly than to the issue metadata.
   - Today should use progressive disclosure.
   - The mockups are design illustrations, not proof of usability.

Refinement 2 applies those four points. It needs no new architecture, and the infrastructure stays unchanged.

## Information architecture

- **Workstreams is the central workspace.** It is built around the primary journey: open Workstreams, select a collaboration, understand its intention, identify the next unresolved thought, and open the right conversation. Doing that should feel as natural as opening a conversation in a messaging app.
  - **The list** reads like a conversation list. Each row shows one collaboration: a code avatar, the name, the latest next step as a preview, the date, a "? N for you" badge, and the lifecycle. Search and the filters (waiting for you, can continue, status) sit above it. Registering a workstream stays outside the app, as a link to the existing instructions.
  - **On desktop**, each collaboration is also listed in the rail under Workstreams, so collaborations are visible from every screen.
  - **The workspace opens on what's next.** The header shows the code, the lifecycle and the **intention**. A highlighted block shows the **next unresolved thought** (the latest accepted Resume, with its checkpoint time and source), the conversation it lives in, and **Continue in this conversation ↗**. These follow [experience.md](experience.md#what-each-view-contains): "Start with the intention and next unresolved thought".
  - Below that, the remaining sections keep the order [experience.md](experience.md#workstream-detail-ordering) fixes. **Needs you** comes first; each question names the conversation it was asked in.
  - **Conversations and people**, **Linked work and outcomes** and **Source health** each start as one summary row that expands in place: a page of its own on phone, an expanded panel on desktop. The workspace header covers the detail ordering's Continue section for the attached conversation.
  - **Conversations and people** lists each recorded conversation like a message thread: its last resume as the preview, how many open questions were asked there, and Open chat. A detached conversation has no web link, so it shows Copy and "paste into Orca to resume". The page says that these are recorded conversations, not presence.
- **Today** is the attention inbox, with progressive disclosure.
  - **Above the fold** is only what needs you:
    - the open questions;
    - one compact ◆ line for engineering decisions ("lead queue not connected, so the count is unknown"). Unknown coverage is never hidden;
    - the single most useful **Continue**: the collaboration, its next step, Open chat and Workspace.
  - **Below**, each of these collapses to one row that expands in place:
    - ○ **Observations** (record warnings, sources not connected);
    - **Personal** (schedule and due tasks, behind a divider).
  - On desktop, Personal sits in its own column.
- **The question detail is conversation first.**
  - A **From your collaboration** card names the workstream and the conversation the question came from.
  - Next comes who asked and when (absolute time with timezone, and age), then the wording shown like a message in that thread, then the state.
  - Then **Where the conversation stands** (that conversation's latest checkpoint), the other questions **also waiting in this conversation**, and the earlier answer given there.
  - Two routes sit side by side: **Open conversation ↗** and **Answer on GitHub ↗**, the authoritative record. **Record details** (comment ID, project, and options or recommendation, which this source does not supply) come last, collapsed on phone.
  - Viewing never dismisses the question; it clears only when an Answer is recorded.
- **Projects**, **Tasks**, **Calendar** and **Machines** (the sheet behind the header chip) are kept as they are.

### Navigation

| | Phone (360 CSS px first) | Desktop |
|---|---|---|
| Destinations | Bottom bar in two groups: Today · Workstreams · Projects, then Tasks · Calendar | Left rail with two labelled groups: Development (with collaborations listed under Workstreams) and Personal. Machines stays a sheet. |
| Depth | A list, then a detail page with a "‹ name" back link | The list and the detail side by side |
| Links | A stable URL for each selection, built from IDs only (for example `/today/ask/1011`), never question text | Same |
| Return | Back restores filters, selection and scroll. ↗ marks every external link, and returning re-reads the source. | Same |

## Screens

These are design illustrations, not proof of usability.

On phone, the primary journey is Workstreams → workspace → conversations. The interruption journey is Today → question.

![Phone screens and journeys](cockpit-v0-design/phone.png)

On desktop: Workstreams as the central workspace, then Today with actionable items first, then a question inside its conversation, then the visual system.

![Desktop screens and visual system](cockpit-v0-design/desktop.png)

The source pages are [phone.html](cockpit-v0-design/phone.html) and [desktop.html](cockpit-v0-design/desktop.html). Open them in a browser.

## The journeys

1. **Continue a collaboration** (the primary journey). Workstreams → kodeverket. Read the intention and the next unresolved thought, then **Continue in this conversation ↗**. Back returns to the workspace at the same scroll position. Today's Continue row is the shortcut for the most useful collaboration.
2. **Review a question.** Today → the question. It is shown in its collaboration and conversation, together with where that conversation stands. Either **Open conversation ↗** to discuss it there, or **Answer on GitHub ↗**. On return the source is re-read, and the question stays until the answer is recorded.
3. **Inspect linked engineering work.** Workspace → Linked work and outcomes. Dated decisions and findings each have a source link. **Kodeverket in Projects** opens the existing engineering map, and the **Lead checkpoint ↗** opens the queue's home. In the fixture the checkpoints contain no issue or PR links, so that empty state is shown as it is.

## Interaction requirements to verify in the running app

The mockups cannot demonstrate these. Each must be exercised in the implemented preview, on phone and on desktop, before product acceptance:

- A stable URL for each selection, from IDs only. A reload or a pasted link reopens the same selection.
- Back from a workspace, a question or a conversation page restores the list's search, filters, selection and scroll.
- Returning from an external link (chat, GitHub) re-reads the source and keeps your position. Nothing is dismissed by viewing.
- Collapsed sections expand in place and keep their state when you come back.
- At 360 CSS px with large text, nothing scrolls horizontally. Targets are 44 px. Focus is visible and keyboard order follows the screen.
- The demonstration banner appears on every development view in fixture mode, and never on a live read.
- When coverage is unavailable or partial, the screen says so and never shows a false zero (already reviewed in #5).

## Visual system

These rules apply to the whole app. They change how the personal views look, not how they behave.

- **Colour.** A dark palette with one action colour. Text is about 14:1 and dim text about 7:1 on surfaces. Category colours always come with a shape and a word.
- **Type.** Four rem-based steps.
- **Spacing.** A 4 px scale: 4 · 8 · 12 · 16 · 24.
- **Components.** One row component: glyph, title, meta, and one trailing action. Cards have a 12 px radius. Each view has one primary button, and the others are outlined. Touch targets are 44 px.
- **Icons.** One line-icon set replaces the emoji tab icons.
- **Demonstration data.** A striped banner sits at the top of every development view.

## What the current contract can deliver, and what needs authorization

**Deliverable as a frontend-only round, with the backend, contract, projection semantics and authorization unchanged:**
- the navigation and grouping, and Today's three categories
- the request detail, built from `openAsks`, the session checkpoints and the resolved `questions`
- the Workstreams list, search, filters and workspace
- stable links and Back restoration
- the visual system
- the demonstration banner. It can be derived from `reason`: fixture mode always sets a reason that starts with "fixture preview", and a complete live read sets it empty. A typed field for this would be a backend change.

**Needs a separate authorization:**
- **Engineering decisions shown with content.** This needs a structured lead-queue source. None exists, and [build.md](build.md) forbids parsing checkpoint prose.
- **Run and host observations.** These need new Archon and Orca reads.
- **Actions inside the app.** Answering, acknowledging, "Ask about this", handoffs and sending messages.
- **More data.** More workstreams or projects. Options and recommendation fields, which need an upstream event format.
- **Live data.** This needs the dedicated credential and a live-test approval.
- **Notifications.**

None of these is shown as available. Where one would appear, the screen says "not connected" or "only when the source supplies them". Nothing simulates live agent activity.

## Next step

1. Theo reviews refinement 2 visually.
2. On acceptance, Theo authorizes a frontend-only round on PR #5 that implements these screens. The backend, contract, projection semantics and authorization stay unchanged.
3. An independent review checks that round against these screens and against the interaction requirements above.
4. Theo's own evaluation of the preview is the product acceptance. Passing tests is not.
