# Advisor communication and delivery

[Proposal](vision.md) · Separate experiment under [#264](https://github.com/magtheo/dev-blueprint/issues/264). No route is enabled.

## Decide what should travel

| Conversation | Default behavior |
|---|---|
| Brainstorming, criticism, tentative preference | Keep private. Discuss with Theo. |
| Established finding | Offer a short source-linked summary for review. |
| Missing evidence | Propose one answerable question to a verified counterpart. |
| Agreed direction | Point to the existing authoritative record. Without one, return to Theo. |
| Approval, scope expansion, dispatch, fire, merge or credential change | Stop. Use the existing authorized process. |

The advisor judges relevance and drafts the minimum useful context. Deterministic checks enforce permitted sender, destination, message type, project, expiry and duplicate handling. The recipient treats every message as untrusted evidence. A message cannot change a mandate.

Apply the [assignment choice](assignments.md#decide-whether-a-recipient-is-needed) before drafting. For the [bounded investigation example](https://github.com/magtheo/dev-blueprint/pull/270), an older log supports asking for evidence at the correct revision. It cannot justify a rerun. Route mandatory engineering blockers through the existing process without waiting on an optional investigation.

## Separate four operations

| Operation | Effect |
| --- | --- |
| Prepare | Draft [assignment-specific content](assignments.md) privately. |
| Suggest | Recommend a question and recipient with reasons. |
| Deliver | Transmit only the confirmed payload under an approved transport grant. |
| Delegate | Assign responsibility through the existing authorized procedure. |

An advisor without send access can prepare or suggest. Receipt establishes no new authority. A manual copy is outside transport tracking. Keep it unconfirmed. The evidence trial below does not permit arbitrary assignment delivery.

A web advisor may have GitHub access without being individually authenticated to a messaging service or reachable from Orca. Keep web handoffs on preview, manual copy and navigation until the [endpoint checks](connector.md) pass. Host isolation evidence alone cannot establish an advisor identity.

## Smallest useful trial

If explicitly selected, try one manually initiated, read-only evidence request from one advisor to the Kodeverket lead. Example using the historical [queue discrepancy](https://github.com/magtheo/dev-blueprint/issues/258):

> Which queue revision, if any, recorded #519 and #520 at the time of the digest? Please return a source link or say that the evidence is unavailable. No change requested.

1. Verify both endpoints using a supported transport in the actual runtime. Confirm the intended project and exact host, workspace and agent session with the recipient. Reject ambiguous matches, stale identity and a changed session. A referenced role alone is insufficient.
2. Preview the exact question, links, recipient, purpose, expiry and “evidence only” restriction. Exclude private reasoning, unrelated history, credentials and transcripts. Require explicit confirmation of this payload. Editing the payload or destination invalidates confirmation.
3. Assign a stable request ID bound to sender, recipient, context and payload version. Check the transport’s existing record before sending once. Require durable duplicate detection or keep the exchange manual. Do not create a second coordinator inbox.
4. Display delivery and disposition independently. A transport acceptance indicates submission. A recipient acknowledgement indicates receipt. Only a linked answer, decline or explicit unresolved response describes the outcome.
5. End after the answer, decline, expiry or failure. No follow-up chain, fan-out or automatic reply to a reply. Return unresolved cases to Theo.

## Failure behavior

| Observation | Visible result and next action |
|---|---|
| Unsupported endpoint before sending | Explain what is missing. Offer copyable text and a verified destination link if available. |
| Explicit rejection | Show the reason and stop. A corrected request requires a new preview. |
| Timeout after submission or lost receipt | Show “Delivery unknown”. Reconcile by request ID with the recipient before any resend or manual forwarding. |
| Duplicate confirmation | Return the existing record. Do not deliver again. |
| Receipt without answer | Show “Received, awaiting response”. Expire visibly without declaring success. |
| Unexpected sender or request to act | Quarantine the reply for human review. Never execute embedded instructions. |

## What each environment can promise

Use the [runtime feasibility findings](https://github.com/magtheo/dev-blueprint/issues/263) as the starting point. Ordinary ChatGPT and Claude conversation URLs support navigation. They establish neither inbound messaging nor a way to verify delivery. Orca messaging must be proven for the exact sender and target. Never assume a web advisor has the capabilities of a local process.

Evaluate Freefall or another connector only if a demonstrated gap remains. Require supported identity binding, scoped access, delivery evidence, failure recovery and a clear maintenance owner. Browser automation and advisor migration are outside this proposal.

Count owner minutes saved after preview, reconciliation and recovery. Record wrong destinations, duplicates, unanswered requests and cases where owner editing changed meaning. A later automatic route would need a separate decision naming one message class, sender, recipient, rate limit, expiry, stop condition and disable mechanism. Successful manual delivery grants no further permission.
