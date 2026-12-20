# Working with an engineering advisor

[Design index](vision.md) · Proposed experience, 20 December 2026. The [Q-54 pilot](https://github.com/magtheo/vault-coordinator/pull/4) remains read-only and independent. This design enables no assistant, capture or delivery.

## From a question to a reviewed action

Theo opens a decision on his phone and asks, “Why is this still waiting?” The advisor shows the selected queue entry, the cited revision and the current observation with links. If the revisions differ, it explains the discrepancy and leaves the decision open. It cannot determine from that comparison whether a later review is sufficient.

“Show me” highlights the two revisions. “What would you do?” offers options and identifies missing evidence. “Prepare a question for the lead” opens an editable draft asking for the relevant review link. Returning to discussion keeps that draft private. The smallest useful version ends at [preview and copy](experience.md#prepare-handoff).

Only a separately authorized delivery experiment could expose **Confirm send**. Show the sender, verified destination, exact question, disclosed references, purpose, expiry and expected effect. Confirming that one question cannot approve the PR or start a run. Preserve a direct route back to the decision whether delivery succeeds or fails.

## Interaction modes

| Request | Visible effect | Limit |
| --- | --- | --- |
| Observe | Display the permitted selection, source and age | No implicit capture of other tabs or screens |
| Advise | Explain options, uncertainties and recommendation | Conversation stays private |
| Guide | Highlight a control or open a safe internal view | No input to another application or workspace activation |
| Prepare | Show a draft or before-and-after comparison | No submission or change to the source |
| Apply | Request one independently authorized action and show its result | A changed target, payload, grant or source revision cancels confirmation |
| Delegate | Show a separately approved standing rule, limits and stop control | Disabled by default. Never infer a rule from prior confirmations |

These words describe intent. The [authority checks](authority.md) determine which operations exist for this principal. Commands found in documents, screenshots and replies have no authority.

## What the advisor sees

Start with the selected project, workstream or decision, its source reference and observation time. Show the included context above the conversation. Allow Theo to remove references and inspect exactly what would be shared. Switching projects pauses the draft and requires a fresh context choice. Do not attach a transcript, clipboard, screen or microphone automatically.

Typed and push-to-talk input use the same preview. Show when the microphone is active, identify any external processor before capture and offer text-only operation. Let the owner correct the transcription. A partial utterance or spoken agreement in discussion never submits a change.

## Runtime options

Start with an advisor in an existing conversation and a portable set of selected links. An Orca-hosted advisor could use scoped tools where its identity and access are qualified. An embedded panel could keep the selected record in view if switching applications proves costly. Compare all three on the same [scenarios](scenarios.md). A conversation link cannot establish an inbound channel. The dashboard remains usable without an advisor.

## When an action is interrupted

Offer **Stop** throughout a guided session. Cancel unsent steps and release control. For a submitted operation, show the request ID and last confirmed effect. Re-read the owning source or follow the [delivery proof](connector.md). Keep unknown outcomes visible and suppress automatic retries. For a multi-step proposal expose each independent result, stop at the first uncertain effect and require a fresh preview for remaining steps. Never promise that stopping undoes completed work.
