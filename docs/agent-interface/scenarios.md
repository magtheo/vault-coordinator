# Walk through the work before choosing tools

[Design index](vision.md) · Proposed review with Theo · Use sanitized examples and the [screen sketches](experience.md).

For each case, first show how the task is completed today. Repeat with the proposed view or a paper sketch. Ask which step disappeared, what the owner had to read and where a mistake would become visible. Preserve any case where a direct link wins.

| Situation | Expected interaction | Evidence of success |
|---|---|---|
| Morning after an unattended run | Open Today. See the lead’s exact question once, alongside source health. Open the recorded decision. | Two references to the same queue revision produce one decision. A failed run reader is visible. |
| At work with only a phone | Inspect the recommendation and affected revision. Follow the authoritative link or defer. | Returning to Today preserves position and refreshes the request. Opening it changes nothing. |
| Advisor challenges project direction | Discuss two options privately. Leave the conversation without forwarding either. | Zero outbound requests, including after refresh. No private draft appears in another agent’s view. |
| Advisor needs one fact | Preview the evidence question, source, verified recipient and expiry. In a separately approved trial confirm once and retrieve the linked reply. | Count manual actions in both directions. Stored mail alone leaves the question unresolved. |
| Lead requests a decision | Distinguish an evidence question from a blocker whose answer could resume a run. | The latter opens the existing decision procedure. An advisor cannot clear it. |
| Agent seems stuck | Inspect last observed run, host and attached session separately. | Lost connectivity shows unknown. A replacement session cannot inherit a send. |
| Resume after two weeks | Find the goal, last useful reasoning and original discussion. Compare with a direct bookmark. | Correct destination within the proposed one-minute target, or a recorded failure. |
| Work completes while Theo is away | Return to the outcome and evidence. | Completion with no remaining decision adds no owner question. Missing evidence stays visible. |

## One conversation, three different outcomes

1. “Could we change the Waydown rollout order?” stays in discussion. Exploring an idea creates no engineering request.
2. “Which record establishes the current rollout order?” can become an evidence-only draft. A response may cite conflicting records. The advisor brings the conflict back to Theo.
3. “Start Waydown now” could initiate work. The interface points to the authorized engineering process. Even an explicitly confirmed evidence request cannot be repurposed to start work.

For each case, ask Theo whether the outcome is appropriate before optimizing the interaction. Mark assumptions as open in the PR. Reuse the [historical regression examples](roadmap.md#regression-examples) to challenge the design. Record the selected disposition in [#264](https://github.com/magtheo/dev-blueprint/issues/264).
