# Choosing how an agent interacts with software

[Design index](vision.md) · Conditional design for the [advisor](assistant.md). No tool is enabled. [Dev Blueprint #271](https://github.com/magtheo/dev-blueprint/pull/271) records the reusable research question and tool assessments.

## Choose the least access that answers the question

| Need | First choice | Example and evidence |
| --- | --- | --- |
| Understand system state | Scoped application API or MCP read | Compare a source ID and revision with the authoritative record. |
| Show Theo where to look | Built-in navigation and highlighting | Focus the relevant field and preserve the previous selection. No screen capture required. |
| Investigate browser behavior | Isolated browser, e.g. Agent Browser or Stagehand | Reproduce a broken return link, record the destination and check the rendered view. |
| Interpret a native application | Consented window observation, e.g. Freefall | Inspect a specific Godot preview and identify the affected frame. |
| Reproduce a GUI problem unattended | Disposable desktop, e.g. Cua | Run a bounded fixture and retain only approved diagnostic evidence. |

Two unrelated clients are called Freefall: a macOS app and an unofficial Linux client for OpenAI's undocumented Skydive protocol, which needs Skydive access and offers only fixed local commands without arguments ([Dev Blueprint #271](https://github.com/magtheo/dev-blueprint/pull/271)). Either stays a candidate attended interface until qualified separately on the actual desktop.

A denied API call ends that operation. Browser and desktop control must never bypass a denial, click through an approval gate, relay web chats or borrow the owner's signed-in profile. If the tool cannot enforce the required restriction, return instructions for a manual check.

## Attended guidance

1. Identify the host, principal, application, window and proposed observation. Show what leaves the host, which provider receives it and how to stop. Prefer a selected record or cropped fixture. Keep audio permission separate.
2. Start with no input capability. A shared view means the same selection is visible to both participants. For an external browser use a dedicated profile. Bind any visual session to a specific target and expire access when shared context ends.
3. Use hints or highlights in guide mode. Reacquire the target after page changes. A focus change, unexpected dialog, lost connection, manual takeover or scope change pauses interaction and invalidates pending input. Require a new preview before resuming.
4. Verify a result at the owning source. Treat a clicked control as an attempt. On ambiguous submission follow [recovery](assistant.md#when-an-action-is-interrupted). Never try a different channel to repeat it.

## Unattended work

Use a separate machine identity and disposable environment with fixture data, explicit network destinations, no personal profiles, mounted home directories or shared clipboard, and a time limit. Restrict artifacts and delete temporary state. Require independent evidence of cleanup. An unattended worker cannot take over Theo’s active desktop. If isolation fails, stop and report the last known effect.

## Host qualification

Test Fedora KDE Wayland and Debian XFCE/X11 independently if selected. Record client version, actual display session, portal or accessibility grants, capture scope, stop behavior and supported modes. Treat voice, overlays, window selection and live input as separate claims. A simulated dry run proves only the simulated path. Remote hosts need their own verified identity, target binding and disconnect behavior. Never expose an unrestricted desktop tool to a remote advisor.

See [qualification](qualification.md#assistant-and-computer-use) for tests. Withdraw the tool grant and discard the isolated profile to leave the original read-only interface intact.
