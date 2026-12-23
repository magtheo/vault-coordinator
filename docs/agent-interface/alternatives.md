# Which tools earn a place?

[Design index](vision.md) · Research snapshot, 19 December 2026 · No dependency selected or installed.

Start with the existing PWA, FastAPI service and upstream workstream projection. Three decisions can be made independently. How do we carry a question? How do we verify the dashboard? How does an agent explore a browser when the API cannot answer its question? Buying or building one tool for all three would couple unrelated failure modes.

## Communication

| Candidate | What we can reuse | What could rule it out |
|---|---|---|
| [Orca native mail](https://orca.dev/docs/cli/orchestration) | Already used locally. Address an exact session without introducing another inbox. | Storage is distinct from reading. Terminal agents retrieve messages. Dispatch targets can resume work. No verified route back into a web advisor. |
| [MCP Agent Mail, Rust](https://github.com/Dicklesworthstone/mcp_agent_mail_rust) | Persistent identities, threads, acknowledgements, MCP, CLI and a web inbox. Try its own UI before building a thread viewer if this option is selected. | Another service and archive. Verify identity binding, project isolation, deletion and retention, recipient pickup, duplicate protection and maintenance cost. The [Python project](https://github.com/Dicklesworthstone/mcp_agent_mail) is deprecated. |
| Bespoke transport | Can implement an exact permission model. | New ownership of messages, delivery recovery and operations. Reconsider only after documenting a specific failed requirement and reviewing the [ownership invariants](../design/invariants.md). |

First inspect the installed Orca version against the [two-way proof](connector.md). Its default run-mail check may mark a delivery handled. Never poll a recipient’s mailbox to populate Today. Compare Agent Mail against the same requirements on paper. A new service falls outside the existing-transport trial. No automatic fallback between transports after uncertain delivery.

MCP provides tool access. Verify [ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) and [Claude](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) separately for the actual account, network path, principal and tool permissions. Use [MCP Inspector](https://github.com/modelcontextprotocol/inspector) for protocol tests if an adapter is approved. A successful Inspector call leaves client reachability and background delivery unproven.

## Browser testing and agent exploration

The [frontend manifest](../../frontend/package.json) declares React 18, TypeScript and Vite 5. It declares no Playwright dependency or test script. There is no runner migration in this proposal. The first screen review can use a static fixture and an actual phone.

| Tool | Best fit here | Constraint to test |
|---|---|---|
| [Playwright](https://playwright.dev/docs/emulation) | Comparison baseline for repeatable end-to-end flows, device emulation and [network fixtures](https://playwright.dev/docs/mock). | Emulation cannot establish actual phone behavior. Measure the effort of maintaining tests after a UI change. |
| [WebdriverIO](https://webdriver.io/docs/setuptypes/) | First alternative for a reusable TypeScript automation library. Standalone mode exposes protocol and higher-level commands. Its runner supports [React component testing](https://webdriver.io/docs/component-testing/react/). | Check driver setup, Vite integration, request interception, isolated sessions and diagnostic artifacts in the target CI environment. |
| [Cypress](https://docs.cypress.io/app/component-testing/react/overview) | Component-first review and end-to-end tests. Its documented React 18 and Vite 5 support fits the declared stack. | [Concurrent browser control is limited](https://docs.cypress.io/app/references/trade-offs). Check multi-tab tooling if resume links open new tabs. |
| [Vitest Browser Mode](https://vitest.dev/guide/browser/) | A Vite-oriented testing API with a WebdriverIO provider if avoiding Playwright. | CI still needs a provider. The [current guide](https://vitest.dev/guide/) requires Vite 6.4+ and Node 22.12+. Check versions before adoption. No toolchain upgrade just for the prototype. |
| [Vercel agent-browser](https://github.com/vercel-labs/agent-browser) | First agent exploration candidate. A CLI returns compact interactive element references for an existing agent. | Refresh references after page changes. Inspect screenshots for clipping. Supply independent expected results and an isolated profile. |
| [Stagehand](https://docs.stagehand.dev/) | A programmable SDK combining deterministic page operations with model-assisted actions and structured extraction. | Justify model access, latency, data exposure and variable results with a task that actually needs interpretation. |

For routine state checks, assert the projected IDs, provenance and permissions before opening a browser. For a browser runner, compare **one** challenger with Playwright on the [same fixture](qualification.md#browser-comparison). Prefer WebdriverIO for an extensible library or Cypress for component authoring. Do not maintain two suites. An agent can inspect usability with agent-browser independently of that choice. Keep model judgments out of the release verdict.

[Freefall](https://github.com/walidboulanouar/freefall) belongs in a separate desktop experiment if a real task needs native windows or visual interaction. No candidate receives a logged-in personal browser, production credentials or permission to click through ChatGPT or Claude as a messaging bridge.

## Attended and isolated operation

For a visible decision, compare a native dashboard highlight against screen guidance first. [Freefall](https://github.com/walidboulanouar/freefall) is the candidate for attended native guidance. Check Linux support and the connected-client requirement for live MCP interaction. For web exploration compare Agent Browser’s compact observations with Stagehand’s model-assisted actions on an identical fixture. For a repeatable unattended GUI task assess [Cua](https://github.com/trycua/cua) against the cost of maintaining a disposable desktop. None has demonstrated these properties on our hosts. See [selection criteria](computer-use.md) and the [shared assessment](https://github.com/magtheo/dev-blueprint/pull/271).
