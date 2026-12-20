# Private cross-platform messaging

[Design index](vision.md) · Proposal, 20 December 2026. No provider selected. The [Q-54 authorization](https://github.com/magtheo/dev-blueprint/issues/264#issuecomment-7885755024) excludes messaging. The existing [manual handoff proposal](communication.md) does not cover installing a hub.

## The smallest useful exchange

Theo discusses a stale revision privately with a ChatGPT advisor. The advisor prepares one question for a verified Claude Code participant running under Orca. Theo reviews the exact text and destination. In a separately authorized trial, the participant returns a source link or declines. The original advisor retrieves the answer in the same thread. Count every prompt to check, every copied message and time spent recovering from errors. A prompted check can demonstrate transport but leaves automatic notification unproven.

Use a link directly if the advisor can answer from the record. Keep discussion private. Share only the evidence question and permitted references. Use the [existing authority rules](authority.md) for recommendations and reserved decisions. No mailbox post may answer an execution blocker.

## Routing and ownership

| Situation | Path | Limit |
| --- | --- | --- |
| Two Orca participants | Native mail if the exact route is qualified, including between hosts | No copying internal traffic to the hub. Unsupported delivery remains explicit. |
| ChatGPT and Claude Code, or a separately qualified cross-host pair | One self-hosted mailbox on dev-server, accessible to yoga over the private network | Select the route before submission. Never switch transport after uncertain delivery. |
| Human decision or engineering execution | Open the owning project record and use its existing procedure | No activation, approval, fire, merge or reassignment through messages. |

Start with existing clients. Assess MCP Agent Mail Rust first and Agentes.chat only if a concrete gap remains. See [Dev Blueprint #272](https://github.com/magtheo/dev-blueprint/pull/272) for comparisons. Avoid an extra gateway unless required for scoped authentication or transport compatibility. No second mailbox in the coordinator, automatic thread creation, message broker or new task tracker.

The selected transport owns its messages, participants and receipts. Workstreams can link relevant threads and retain reasoning needed to resume. A project role, a persistent messaging identity and a live session are distinct. Verify each binding and its scope at send time. A replacement session needs fresh verification.

## Compatibility before installation

Check the actual ChatGPT web account for a permitted authenticated MCP connection and both read and write access. [OpenAI documents](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) full custom MCP access for Business and Enterprise/Edu. Access on Theo’s Plus account remains unverified. A supported tunnel or authenticated HTTPS endpoint needs its own connectivity check. Tailscale access from a laptop alone proves nothing about a cloud client. Check [Claude Code](https://code.claude.com/docs/en/mcp) in its actual host environment separately.

If either client lacks support, record the blocker and keep manual handoffs. Substituting an API client, subscribing to a hosted provider or exposing a private service requires a separate choice. Never use browser automation to relay chats.

## Privacy and display

Keep the archive and backups private. Before real data, document who can read each thread, retention and deletion across indexes, logs, Git history and backups, and how to revoke each client. Deny access by default. Reject shared credentials that allow impersonation. Self-hosting still sends selected content to the AI providers processing it. Exclude secrets, transcripts and unrelated discussions.

Start the [Messages view](experience.md) with selected thread links. Later use non-consuming list and history reads scoped to the viewer. Key a thread by provider, instance and native ID. Show source, participants, last observation and separate delivery and outcome indicators when supported. An explicit owner request can surface on Today once. Unread traffic alone cannot create one. Hide inaccessible data before building counts. If a read claims a delivery, acknowledges it or clears a turn, offer a source link only.

## Proof and recovery

Apply the [two-way proof](connector.md) to a synthetic request first. Require a stable request ID, fixed payload, expiry, authenticated sender and recipient, duplicate protection and a correlated reply. Test concurrent confirmations, restarts, wrong recipients and revoked access. Keep stored, acknowledged and answered distinct. After a lost receipt show **Delivery unknown**, reconcile by ID and suppress retries across every channel. Never infer success from silence.

Start with deliberate retrieval. Only if nudging is costly, evaluate a bounded notification to an already authorized recipient through an existing watcher or channel. Triggering a new task is different from resuming a particular conversation. The [milestones](roadmap.md#conditional-milestones) keep notification, automatic routing and execution separate.
