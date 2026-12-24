# Cockpit v0: product and interaction design

[Design index](vision.md) · [Experience](experience.md) · [Build path](build.md) · **Proposal awaiting Theo's approval, 24 December 2026.** No implementation round, merge, deployment or live read is authorized by this document.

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

## Information architecture

- **Today** is the attention inbox. It has two sections behind a hard divider.
  - **Development** comes first, in three groups that are never mixed:
    - ◆ **Engineering decisions**: the lead's queue. In v0 this is the single row "Lead queue not connected · Open lead checkpoint ↗". It shows no count, because unknown is not zero.
    - ? **Questions for you**: independent unresolved workstream Asks, oldest first. Each opens the request detail.
    - ○ **Observations**: information only, with nothing to decide (projection warnings, and sources that are not connected).
  - A **Continue** row gives the most recent accepted Resume and an Open chat button.
  - **Personal** comes second: the existing schedule and due tasks, unchanged in behaviour.
- **Request detail** puts the type label and the exact wording first, then:
  - the state (open, no answer recorded, time checked)
  - who asked, when (absolute time with timezone, and age), the workstream, the project, the conversation it was asked in and the source record
  - **Why it is open**: the asking session's latest checkpoint
  - the workstream intention, and earlier answers in the same conversation

  The primary action, **Answer on GitHub ↗**, opens the authoritative record. **Discuss in chat ↗** opens the conversation the question came from. Viewing never dismisses the request; it clears only when an Answer is recorded.
- **Workstreams** is a primary destination: search, the filters (waiting for you, has resume link, status, project), and the list. v0 has one registered stream, and the shape stays the same when more are added.
- **The workspace** keeps the six sections in the order [experience.md](experience.md#workstream-detail-ordering) fixes. A header shows the code, the lifecycle, the intention and the latest resume.
  - **Needs you** lists the open questions.
  - **Continue** gives one resume point per attached conversation.
  - **People and agents** separates three groups: attached conversations, detached history (with copy and a "paste into Orca" hint) and referenced collaborators.
  - **Linked work and outcomes** lists dated decisions and findings with their sources, links the existing Projects view, and links the lead checkpoint.
  - **Source health** lists each source and says plainly when one is not connected.
- **Projects**, **Tasks**, **Calendar** and **Machines** (the sheet behind the header chip) are kept as they are.

### Navigation

| | Phone (360 CSS px first) | Desktop |
|---|---|---|
| Destinations | Bottom bar in two groups: Today · Workstreams · Projects, then Tasks · Calendar | Left rail with two labelled groups: Development and Personal. Machines stays a sheet. |
| Depth | A list, then a detail page with a "‹ name" back link | The list and the detail side by side |
| Links | A stable URL for each selection, built from IDs only (for example `/today/ask/1011`), never question text | Same |
| Return | Back restores filters, selection and scroll. ↗ marks every external link, and returning re-reads the source. | Same |

## Screens

Phone. Journey 1, reviewing a question: Today → request detail → answer in #12 → back, and Today refreshes. Journeys 2 and 3, continuing a collaboration and inspecting linked work: Workstreams → workspace → Continue, then Linked work and Source health.

![Phone screens and journeys](cockpit-v0-design/phone.png)

Desktop: Today with development and personal side by side; a question reviewed with the inbox and the detail side by side; the workstream workspace; the visual system.

![Desktop screens and visual system](cockpit-v0-design/desktop.png)

The source pages are [phone.html](cockpit-v0-design/phone.html) and [desktop.html](cockpit-v0-design/desktop.html). Open them in a browser.

## The three journeys

1. **Review a question.** Today → tap the question → read the wording, the context and why it is open. Optionally **Discuss in chat ↗** first. Then **Answer on GitHub ↗**. Back on Today, the source is re-read, and the row stays until the answer is recorded.
2. **Continue a collaboration.** Use Today's Continue row, or Workstreams → kodeverket → Continue → **Open chat ↗**. A detached Orca session has no web link, so it is shown as text with Copy and the hint "paste into Orca to resume". It is never shown as a live or online agent.
3. **Inspect linked engineering work.** Workspace → Linked work. Dated decisions and findings each have a source link. **Kodeverket in Projects** opens the existing engineering map, and the **Lead checkpoint ↗** opens the queue's home. In the fixture the checkpoints contain no issue or PR links, so that empty state is shown as it is.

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

## Decisions for Theo

1. **Navigation.** Recommended: one shared Today, with Development first and Personal behind a divider. This follows [phone first](experience.md#phone-first): "Reuse Today as the interruption entry point". The alternative is a separate development inbox tab, with the personal Today left exactly as it is.
2. **Scope of the visual system.** Recommended: the whole app, for consistency. The alternative is the cockpit views only.
3. **Approve or redirect the experience.** On approval, a frontend-only round on PR #5 implements these screens and an independent review checks it against them. Theo's own evaluation of the preview remains the product acceptance.
