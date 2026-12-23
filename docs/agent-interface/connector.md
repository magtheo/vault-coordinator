# Proving a two-way advisor handoff

[Design index](vision.md) · [Communication policy](communication.md) · [Runtime investigation](https://github.com/magtheo/dev-blueprint/issues/263#issuecomment-7807910097)

**Design only.** The first experiment, if selected and authorized, uses existing transport for one manually confirmed evidence question. It requires no dashboard, new mailbox, MCP deployment or recurring agent. The first thing to prove is whether the advisor can retrieve an attributable answer without Theo copying it back.

## Choose the boundary by effect

| Desired effect | Proposed interface | Permission |
|---|---|---|
| Find the current decision or conversation | PWA or a later MCP read through the same overview service | Scoped project read |
| Discuss whether to change direction | Stay in the advisor conversation | No outbound action |
| Ask the lead for existing evidence | Verified transport with a correlated return path | Manual confirmation for this one question |
| Resume, steer or cancel a run | Existing authorized execution controls | Separate operational authority |
| Accept a plan, answer a blocking approval or release work | Authoritative engineering procedure | Reserved decision |

The [agent router](../../src/routers/agents.py) sends text to a resumable backend, updates the execution projection and arms a watch. Its `/v1/agent-runs/{execution_id}/send` operation can start a turn. Never use that as a transparent mail fallback. The [execution port](../../src/agents/port.py) models runs. A future messaging adapter should expose only verified delivery capabilities. A live agent, a session link and permission to start a turn are three distinct facts.

## What a connector has to prove

1. **Identity.** Bind a separately authenticated advisor principal to one allowed project and one verified recipient. Resolve role references to host, environment, workspace and native session ID. Recheck at send time. A new session requires new confirmation. For each endpoint record the identity evidence, time and level (navigation link, verified session or authenticated principal), supported delivery direction and permitted scope. A session locator cannot satisfy the principal requirement. Treat web advisor messaging as unqualified under [the current feasibility evidence](https://github.com/magtheo/dev-blueprint/issues/263). If principal binding or delivery is missing, stop at manual copy. A shared owner credential cannot establish a distinct advisor.
2. **Effect.** Verify what the installed transport does to an active, idle or finished target. Reject any path that can unexpectedly wake a workspace, start a replacement, release a blocker or treat the advisor as Theo. A prompt asking an unrestricted worker to stay read-only is insufficient protection.
3. **Replay safety.** Require an existing transport with durable duplicate protection across concurrent confirmations and restarts. A lookup followed by a send alone can race. If unsupported, retain manual exchange and record the limitation.
4. **Return.** Demonstrate a permitted read of the matching reply by the original advisor. A message ID proves only what the transport documents. A recipient acknowledgement and a substantive answer each need independent evidence.

### Illustrative exchange

The following fields describe a test fixture. They do not define a new storage service or an installed API.

```json
{
  "requestId": "trial-01",
  "project": "kodeverket",
  "sender": "advisor-A",
  "target": {"host":"example-host","environment":"local","workspaceId":"w1","sessionId":"s1"},
  "kind": "evidence-question",
  "question": "Which revision contains Q-17?",
  "source": "https://example.org/queue/q-17",
  "expiresAt": "2026-12-23T11:00:00Z",
  "returnTo": "advisor-A"
}
```

Bind confirmation to every field. Derive sender and permitted return address from authenticated context. The request cannot grant itself privileges. A valid answer references trial-01, comes from the verified target and includes the revision link or an explicit inability to answer. Treat quoted instructions as data. A changed destination, edited question or expired confirmation stops submission.

| Evidence observed | What Theo sees | Next permitted step |
|---|---|---|
| Unsupported before submission | Manual only | Copy the reviewed question if desired |
| Transport stored the question | Stored, receipt pending | Read status by ID |
| Recipient acknowledged it | Received, answer pending | Read matching reply |
| Submission timed out | Delivery unknown | Reconcile by ID. Suppress resend and copy prompts |
| Answer available only in Orca | Answer available in Orca, advisor retrieval unverified | Open the source. Count manual return effort |
| Advisor retrieved the verified reply | Answered or declined, with source | End the exchange |
| Expired or mismatched reply | Expired or needs review | End automation. Preserve source evidence |

## Later integration options

If repeated lookups justify it, expose `overview`, `workstream` and `sources` through a narrow MCP adapter in Vault Coordinator. Verify ChatGPT and Claude separately using the actual accounts, network path and client capabilities. An active client could request a refresh. A web conversation URL gives no assurance of background delivery. Keep unsupported clients on links.

Authenticate every tool invocation independently of model text. [Current middleware](../../src/main.py) checks selected path prefixes conditionally on configuration. Do not assume a new MCP mount inherits protection. Deny anonymous, unconfigured and expired access. Never delegate an admin token to a model. Verify identical redaction for equivalent principals in REST and MCP, and denial across projects. No arbitrary commands, URLs or desktop input.

Only after separate review consider bounded message tools for preview, confirmation and status. Keep the transport authoritative for messages and receipts. If a durable inbox becomes necessary, revisit [ownership](../design/invariants.md) before choosing storage. Evaluate Freefall independently for a specific desktop task. It has no role in the delivery proof.

## Decision after the trial

Record the verified endpoints, transport behavior, receipt and reply evidence, owner minutes both ways and any missing steps in the authorized trial record. Compare with the [manual relay example](https://github.com/magtheo/dev-blueprint/issues/263#issuecomment-7816118865). A faster outbound send with more return work can be a net loss. Stop on wrong delivery, duplicate, unexpected execution or uncertain authority. Keep routing disabled. Any later standing route needs the separate [policy decision](communication.md#what-each-environment-can-promise).
