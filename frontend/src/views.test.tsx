import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { WorkstreamsProvider, useWs, Portfolio, WsContext, deriveWsData, usePortfolio, useRegistry, useContact, type WsData, type WsSnapshot } from "./ws-data";
import type { WorkstreamsOverview } from "./types";
import { TodayView } from "./components/TodayView";
import { AskDetail } from "./components/AskDetail";
import { WorkstreamsList } from "./components/WorkstreamsList";

/**
 * Component-level coverage-state and question-detail tests: the
 * false-zero rule in the rendered output, and the conversation-first
 * question detail built from the verified model.
 *
 * The components read routing through useRouter; tests wrap them in a
 * minimal router stub via WsContext + a history-backed location. The
 * router module reads window.location at provider mount only, so the
 * views under test receive navigate/back through a manual provider —
 * we mount RouterProvider? No: these components call useRouter, so the
 * tests provide the real RouterProvider with jsdom's history (jsdom
 * implements pushState/popstate).
 */

import { RouterProvider } from "./router";

function snap(partial: Partial<WorkstreamsOverview> = {}): WsSnapshot {
  return {
    schema: 1,
    project: "kodeverket",
    coverage: "complete",
    reason: "fixture preview: sanitized offline document (not live GitHub data)",
    fetched_at: "2026-12-24T09:42:00Z",
    projector: { repo: "magtheo/workstreams", commit: "26b97da6", path: "src/workstreams.mjs" },
    projection: {
      issueUrl: "https://github.com/magtheo/workstreams/issues/12",
      title: "kodeverket — the teaching platform workstream",
      intention: "Teach Kompakt to deliver one lesson end to end.",
      status: "Paused",
      collaborators: [],
      sessions: [
        {
          session: "https://chat.example/kodeverket/review-42",
          attached: true,
          metadata: { Platform: "Claude Web", Workspace: "kodeverket-review" },
          latest: {
            resume: "Pricing-model confirmation still open; draft v3 updated with the new tiers.",
            createdAt: "2026-11-12T10:00:00Z",
            url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1012",
            decisions: "Scope decision needed from the owner before staging work resumes.",
          },
        },
      ],
      history: [],
      questions: [],
      openAsks: [],
      warnings: [],
      ignored: 0,
      valid: 7,
    },
    engineering_queue: {
      coverage: "unavailable",
      text: "Queue coverage unavailable",
      link: "https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/kodeverket.md",
    },
    ...partial,
  } as WsSnapshot;
}

function wsValue(s: WsSnapshot, extra: Partial<WsData> = {}): WsData {
  return {
    snap: s,
    error: null,
    loading: false,
    refresh: () => undefined,
    ...deriveWsData(s),
    ...extra,
  };
}

function ui(node: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider>{node}</RouterProvider>
    </QueryClientProvider>,
  );
}

describe("TodayView coverage states", () => {
  it("unavailable coverage: no count, 'not connected', never a zero", () => {
    const s = snap({
      coverage: "unavailable",
      reason: "fixture preview: source read failed",
    });
    s.projection.openAsks = [];
    ui(
      <WsContext.Provider value={wsValue(s)}>
        <TodayView />
      </WsContext.Provider>,
    );
    expect(screen.getAllByText(/questions unknown/).length).toBeGreaterThan(0);
    expect(screen.getByText(/lead queue not connected, so the count is unknown/)).toBeTruthy();
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/\b0 questions\b/);
    expect(text).not.toMatch(/\? 0/);
    expect(text).not.toContain("No open questions in the checked sources");
  });

  it("complete with zero asks: the approved checked-zero phrasing", () => {
    const s = snap();
    ui(
      <WsContext.Provider value={wsValue(s)}>
        <TodayView />
      </WsContext.Provider>,
    );
    expect(screen.getByText(/No open questions in the checked sources/)).toBeTruthy();
    expect(screen.getAllByText(/checked \d\d:\d\d/).length).toBeGreaterThan(0);
  });

  it("complete with asks: rows with wording and author, routed by id", () => {
    const s = snap();
    s.projection.openAsks = [
      {
        id: 1011,
        url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1011",
        text: "Choose the review scope for the pricing migration: staging-only, or include production reads?",
        session: "https://chat.example/kodeverket/review-42",
        author: "kodeverket-lead",
        createdAt: "2026-11-11T09:00:00Z",
        answers: [],
      },
    ];
    ui(
      <WsContext.Provider value={wsValue(s)}>
        <TodayView />
      </WsContext.Provider>,
    );
    expect(
      screen.getByText(/Choose the review scope for the pricing migration/),
    ).toBeTruthy();
    expect(screen.getByText(/kodeverket-lead/)).toBeTruthy();
  });

  it("demo banner data is derivable (fixture reason only)", () => {
    const s = snap();
    expect(deriveWsData(s).demo).toBe(true);
  });
});

describe("registry-driven workstreams (no hard-coded keys)", () => {
  it("the portfolio holds exactly the keys the registry listed", async () => {
    const { WorkstreamsProvider } = await import("./ws-data");
    // the provider consumes the list endpoint; the mocked fetch returns
    // four registry entries — a new entry appears with no code change.
    const keys = ["kodeverket", "agent-interface", "terrain-assets", "a-fourth"];
    vi.stubGlobal("fetch", vi.fn((url: string) => {
      if (String(url).endsWith("/workstreams")) {
        return Promise.resolve(new Response(JSON.stringify({
          projects: keys, home_default: "workstreams", registration_url: "",
        }), { status: 200 }));
      }
      const key = decodeURIComponent(String(url).match(/project=([^&]+)/)?.[1] ?? "");
      return Promise.resolve(new Response(JSON.stringify({
        schema: 1, project: key, coverage: "unavailable",
        reason: "fixture preview", fetched_at: "t",
        projector: { repo: "r", commit: "c", path: "p" },
        projection: {}, engineering_queue: { coverage: "unavailable", text: "", link: "" },
      }), { status: 200 }));
    }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <RouterProvider>
          <WorkstreamsProvider enabled>
            <Probe />
          </WorkstreamsProvider>
        </RouterProvider>
      </QueryClientProvider>,
    );
    await vi.waitFor(() => {
      expect(document.body.textContent).toContain("a-fourth");
    });
    expect(document.body.textContent).toContain("agent-interface");
    vi.unstubAllGlobals();
  });
});

function Probe(): JSX.Element {
  const all = usePortfolio();
  const reg = useRegistry();
  const sel = useWs();
  const { selected } = useContact(sel);
  return (
    <ul>
      {reg.keys.map(k => <li key={k}>{k}</li>)}
      {all.map(ws => <li key={ws.project}>{`read:${ws.project}`}</li>)}
      <li>{`chosen:${selected?.latest?.resume ?? "none"}`}</li>
    </ul>
  );
}

describe("the addressable conversation query", () => {
  it("a ?conversation= locator selects that conversation on the workspace route", async () => {
    const keys = ["kodeverket", "agent-interface"];
    const attached = [
      { session: "https://chat.example/agent-interface/adapter-session", attached: true,
        metadata: { Platform: "Orca", Workspace: "agent-interface" },
        latest: { createdAt: "2026-12-02T09:00:00Z", resume: "adapter resume" } },
      { session: "https://chat.example/agent-interface/review-desk", attached: true,
        metadata: { Platform: "Claude Web", Workspace: "agent-interface-review" },
        latest: { createdAt: "2026-12-08T09:00:00Z", resume: "review resume" } },
    ];
    vi.stubGlobal("fetch", vi.fn((url: string) => {
      const u = String(url);
      if (u.endsWith("/workstreams")) {
        return Promise.resolve(Response.json({ projects: keys, home_default: "today", registration_url: "" }));
      }
      const key = decodeURIComponent(u.match(/project=([^&]+)/)?.[1] ?? "");
      if (key !== "agent-interface") return Promise.resolve(new Response(null, { status: 404 }));
      return Promise.resolve(Response.json({
        schema: 1, project: key, coverage: "complete", reason: "", fetched_at: "t",
        projector: { repo: "r", commit: "c", path: "p" },
        projection: { title: "agent-interface", sessions: attached, openAsks: [], questions: [],
                      warnings: [], collaborators: [], intention: "i", status: "Active",
                      issueUrl: "https://github.com/magtheo/workstreams/issues/21" },
        engineering_queue: { coverage: "unavailable", text: "", link: "" },
      }));
    }));
    // the older, ask-less conversation — the default would pick the other
    window.history.replaceState(null, "",
      "/workstreams/agent-interface?conversation=https%3A%2F%2Fchat.example%2Fagent-interface%2Fadapter-session");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <RouterProvider>
          <WorkstreamsProvider enabled>
            <Probe />
          </WorkstreamsProvider>
        </RouterProvider>
      </QueryClientProvider>,
    );
    // the query's locator wins over the most-recent default
    await vi.waitFor(() => {
      expect(document.body.textContent).toContain("adapter resume");
    });
    vi.unstubAllGlobals();
  });
});

describe("a detached locator in the query is ignored (item 6)", () => {
  it("never auto-selects a detached contact; the default applies without error", async () => {
    const keys = ["kodeverket", "agent-interface"];
    const attached = [
      { session: "https://chat.example/agent-interface/adapter-session", attached: true,
        metadata: { Platform: "Orca", Workspace: "agent-interface" },
        latest: { createdAt: "2026-12-02T09:00:00Z", resume: "adapter resume" } },
      { session: "https://chat.example/agent-interface/review-desk", attached: true,
        metadata: { Platform: "Claude Web", Workspace: "agent-interface-review" },
        latest: { createdAt: "2026-12-08T09:00:00Z", resume: "review resume" } },
    ];
    const detached = { session: "https://chat.example/agent-interface/cleanup-crew", attached: false,
                       metadata: { Platform: "Orca", Workspace: "agent-interface-cleanup" },
                       latest: { createdAt: "2026-12-10T09:00:00Z", resume: "detached resume" },
                       detachedAt: "2026-12-11T09:00:00Z" };
    vi.stubGlobal("fetch", vi.fn((url: string) => {
      const u = String(url);
      if (u.endsWith("/workstreams")) {
        return Promise.resolve(Response.json({ projects: keys, home_default: "today", registration_url: "" }));
      }
      const key = decodeURIComponent(u.match(/project=([^&]+)/)?.[1] ?? "");
      if (key !== "agent-interface") return Promise.resolve(new Response(null, { status: 404 }));
      return Promise.resolve(Response.json({
        schema: 1, project: key, coverage: "complete", reason: "", fetched_at: "t",
        projector: { repo: "r", commit: "c", path: "p" },
        projection: { title: "agent-interface", sessions: [...attached, detached], openAsks: [], questions: [],
                      warnings: [], collaborators: [], intention: "i", status: "Active",
                      issueUrl: "https://github.com/magtheo/workstreams/issues/21" },
        engineering_queue: { coverage: "unavailable", text: "", link: "" },
      }));
    }));
    // the query names the DETACHED conversation — it must be ignored
    window.history.replaceState(null, "",
      "/workstreams/agent-interface?conversation=https%3A%2F%2Fchat.example%2Fagent-interface%2Fcleanup-crew");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <RouterProvider>
          <WorkstreamsProvider enabled>
            <Probe />
          </WorkstreamsProvider>
        </RouterProvider>
      </QueryClientProvider>,
    );
    await vi.waitFor(() => {
      // the default applies instead (most recent with questions / most recent attached)
      expect(document.body.textContent).toContain("chosen:");
      expect(document.body.textContent).not.toContain("chosen:detached resume");
    });
    vi.unstubAllGlobals();
  });
});

describe("developer notes are not in the product UI", () => {
  it("the Workstreams list carries no implementation footnote", () => {
    const s = snap();
    ui(
      <WsContext.Provider value={wsValue(s)}>
        <WorkstreamsList />
      </WsContext.Provider>,
    );
    const text = document.body.textContent ?? "";
    expect(text).not.toContain("v0 reads one registered workstream");
    expect(text).not.toContain("the list keeps this shape");
  });

  it("Today's personal section is a plain label without meta text", () => {
    const s = snap();
    ui(
      <WsContext.Provider value={wsValue(s)}>
        <TodayView />
      </WsContext.Provider>,
    );
    const text = document.body.textContent ?? "";
    expect(text).toContain("Personal");
    expect(text).not.toContain("existing, unchanged");
  });

  it("initials come from words (the avatar never shows a dash)", async () => {
    const { initialsOf } = await import("./ws-data");
    expect(initialsOf("kodeverket — the teaching platform workstream")).not.toContain("—");
  });
});

describe("WorkstreamsList", () => {
  it("unavailable coverage: no badge count and the honest fallback", () => {
    const s = snap({ coverage: "unavailable", reason: "fixture preview: read failed" });
    ui(
      <WsContext.Provider value={wsValue(s)}>
        <WorkstreamsList />
      </WsContext.Provider>,
    );
    expect(screen.queryByText(/\? \d+ for you/)).toBeNull();
    expect(screen.getByText(/coverage unavailable/)).toBeTruthy();
    expect(screen.getByText(/questions unknown, not zero|source is unavailable/)).toBeTruthy();
  });

  it("complete coverage: the conversation-style row with preview and badge", () => {
    const s = snap();
    s.projection.openAsks = [
      {
        id: 1011,
        url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1011",
        text: "Choose the review scope.",
        session: "https://chat.example/kodeverket/review-42",
        author: "kodeverket-lead",
        createdAt: "2026-11-11T09:00:00Z",
        answers: [],
      },
    ];
    ui(
      <WsContext.Provider value={wsValue(s)}>
        <WorkstreamsList />
      </WsContext.Provider>,
    );
    expect(screen.getByText(/Last recorded:/)).toBeTruthy();
    expect(screen.getByText(/\? 1 for you/)).toBeTruthy();
    expect(screen.getByText(/Paused/)).toBeTruthy();
  });
});

describe("a failed read is never a zero (401-is-not-zero)", () => {
  it("deriveWsData maps an error to unavailable and kills the demo flag", () => {
    const d = deriveWsData(null, "401: unauthorized — sign in to continue");
    expect(d.coverage).toBe("unavailable");
    expect(d.failedMessage).toContain("401");
    expect(d.demo).toBe(false);
  });

  it("TodayView with a failed overview read shows unknown, never a count", () => {
    ui(
      <WsContext.Provider
        value={{
          ...wsValue(null as unknown as WsSnapshot),
          error: "401: unauthorized — sign in to continue",
          failedMessage: "401: unauthorized — sign in to continue",
        }}
      >
        <TodayView />
      </WsContext.Provider>,
    );
    const text = document.body.textContent ?? "";
    expect(text).toContain("questions unknown");
    expect(text).toContain("401");
    expect(text).not.toMatch(/0 questions/);
    expect(text).not.toContain("No open questions in the checked sources");
    expect(text).not.toMatch(/\b0 known\b/);
  });

  it("the demo banner never shows on a failed read", () => {
    ui(
      <WsContext.Provider
        value={{
          ...wsValue(null as unknown as WsSnapshot),
          error: "401: unauthorized — sign in to continue",
        }}
      >
        <TodayView />
      </WsContext.Provider>,
    );
    expect(document.querySelector(".demo-banner")).toBeNull();
  });
});

describe("AskDetail (conversation first)", () => {
  const askSnap = (() => {
    const s = snap();
    s.projection.openAsks = [
      {
        id: 1011,
        url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1011",
        text: "Choose the review scope for the pricing migration: staging-only, or include production reads?",
        session: "https://chat.example/kodeverket/review-42",
        author: "kodeverket-lead",
        createdAt: "2026-11-11T09:00:00Z",
        answers: [],
      },
      {
        id: 1012,
        url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1012",
        text: "Confirm the pricing model before launch, or say what the draft should change.",
        session: "https://chat.example/kodeverket/review-42",
        author: "plan-runner",
        createdAt: "2026-11-12T10:00:00Z",
        answers: [],
      },
    ];
    s.projection.questions = [
      {
        url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1005",
        text: "earlier ask",
        answers: [
          {
            id: 1010,
            url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1010",
            createdAt: "2026-11-10T09:00:00Z",
            author: "magtheo",
            session: "https://chat.example/kodeverket/review-42",
            decisions: "Pricing stays manual until volume justifies automation.",
          },
        ],
        resolvedBy: { id: 1010 },
      },
    ];
    return s;
  })();

  it("leads with the collaboration and conversation card", () => {
    ui(
      <WsContext.Provider value={wsValue(askSnap)}>
        <AskDetail id={1011} />
      </WsContext.Provider>,
    );
    expect(screen.getByText("From your collaboration")).toBeTruthy();
    expect(
      screen.getAllByText(/kodeverket — the teaching platform workstream/).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/kodeverket-review/).length).toBeGreaterThan(0);
    expect(screen.getByText(/kodeverket-lead/)).toBeTruthy();
    expect(
      screen.getByText(
        "Choose the review scope for the pricing migration: staging-only, or include production reads?",
      ),
    ).toBeTruthy();
    expect(screen.getByText(/Last recorded context/)).toBeTruthy();
    expect(screen.getByText(/Also waiting in this conversation/)).toBeTruthy();
    expect(screen.getByText(/Earlier answer here/)).toBeTruthy();
    expect(screen.getByText(/Pricing stays manual until volume justifies automation/)).toBeTruthy();
  });

  it("offers both routes side by side; GitHub is the authoritative record", () => {
    ui(
      <WsContext.Provider value={wsValue(askSnap)}>
        <AskDetail id={1011} />
      </WsContext.Provider>,
    );
    const open = screen.getByText(/Open conversation/) as HTMLAnchorElement;
    expect(open.getAttribute("href")).toBe("https://chat.example/kodeverket/review-42");
    const answer = screen.getByText(/Answer on GitHub/) as HTMLAnchorElement;
    expect(answer.getAttribute("href")).toContain("issuecomment-1011");
  });

  it("record details stay collapsed and hold ids only", () => {
    ui(
      <WsContext.Provider value={wsValue(askSnap)}>
        <AskDetail id={1011} />
      </WsContext.Provider>,
    );
    const details = document.querySelector("details.rec") as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(within(details).getByText(/comment 1011/)).toBeTruthy();
  });

  it("an unknown or no-longer-open id says so honestly — nothing invented", () => {
    ui(
      <WsContext.Provider value={wsValue(askSnap)}>
        <AskDetail id={9999} />
      </WsContext.Provider>,
    );
    expect(
      screen.getByText(/no longer in the open set|source is unavailable/),
    ).toBeTruthy();
  });
});

describe("operational workstreams", () => {
  it.each(["partial", "incomplete"] as const)("shows a gap alongside a healthy stream (%s)", coverage => {
    const gap = snap({ coverage });
    gap.projection.openAsks = [{ id: 44, text: "Unconfirmed question" }];
    const good = snap();
    good.projection.openAsks = [{ id: 44, text: "Select material", session: "orca:art" }];
    good.projection.sessions = [{ session: "orca:art", metadata: { Workspace: "Art advisor" } }];
    const first = wsValue(gap);
    const second = wsValue(good, { project: "terrain-assets" });
    ui(<Portfolio.Provider value={[first, second]}>
      <WsContext.Provider value={first}><TodayView /></WsContext.Provider>
    </Portfolio.Provider>);
    expect(screen.queryByText("Unconfirmed question")).toBeNull();
    expect(screen.getByText(/questions unknown/)).toBeTruthy();
    expect(screen.getByText(/Art advisor/)).toBeTruthy();
    expect(document.body.textContent).not.toContain("0 questions");
    fireEvent.click(screen.getByText("Select material"));
    expect(location.pathname).toBe("/workstreams/terrain-assets/ask/44");
    history.replaceState(null, "", "/");
  });

  it("pins a workstream without treating its last checkpoint as a new request", () => {
    const first = wsValue(snap());
    const second = wsValue(snap(), { project: "terrain-assets", title: "Terrain assets" });
    ui(<Portfolio.Provider value={[first, second]}>
      <WsContext.Provider value={first}><WorkstreamsList /></WsContext.Provider>
    </Portfolio.Provider>);
    fireEvent.click(screen.getByRole("button", { name: "Pin Terrain assets" }));
    expect(document.querySelector(".wsrow")?.textContent).toContain("Terrain assets");
    expect(document.body.textContent).not.toContain("Next:");
    sessionStorage.removeItem("vc-ui:ws-pins");
  });
});

it("rejects a misconfigured workstream and drops the old projection on refresh", async () => {
  function Probe() {
    const ws = useWs();
    return <button onClick={ws.refresh}>{ws.error || ws.title || "Loading"}</button>;
  }
  // The registry names the keys; each overview read must echo its key.
  // A snapshot answering under another workstream's key is a mismatch.
  const read = vi.spyOn(globalThis, "fetch").mockImplementation(async input => {
    if (!String(input).endsWith("=kodeverket")) {
      if (String(input).endsWith("/workstreams")) {
        return Response.json({ projects: ["kodeverket"], home_default: "today", registration_url: "" });
      }
      return new Response(null, { status: 404 });
    }
    return Response.json(snap());
  });
  try {
    ui(<WorkstreamsProvider enabled><Probe /></WorkstreamsProvider>);
    const old = await screen.findByText(/teaching platform/);
    const wrong = snap();
    wrong.project = "agent-interface";
    read.mockImplementation(async input => {
      if (String(input).endsWith("/workstreams")) {
        return Response.json({ projects: ["kodeverket"], home_default: "today", registration_url: "" });
      }
      return Response.json(wrong);
    });
    fireEvent.click(old);
    expect(await screen.findByText("Workstream identity mismatch")).toBeTruthy();
    expect(screen.queryByText(/teaching platform/)).toBeNull();
  } finally {
    read.mockRestore();
  }
});
