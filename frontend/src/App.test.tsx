import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { setToken } from "./token";

/**
 * App-level entry tests (review findings F1/F3/F4/F5 on the retargeted
 * #7): the workstreams-first redirect fires only for a bare "/" entry —
 * never for /home or a dashboard deep link — so the dashboard stays
 * reachable in every mode; a saved "today" preference is honoured on
 * entry; the preference is read from localStorage (per experience.md);
 * Home resets a dashboard sub-view.
 */

type FeatureBody = { features: Record<string, boolean> };

const T0 = "2026-01-01T00:00:00Z";

function backend(homeDefault = "today"): ReturnType<typeof vi.fn> {
  return vi.fn(async (url: string) => {
    const path = new URL(url, "http://localhost").pathname;
    const body: unknown =
      path === "/v1/capabilities"
        ? { features: { workstreams_overview: true } } satisfies FeatureBody
        : path === "/v1/workstreams"
          ? { projects: [], home_default: homeDefault, registration_url: "" }
          : path === "/api/machines"
            ? { machines: [] }
            : path === "/api/tasks"
              ? { tasks: [], sync_status: {} }
              : path === "/api/schedule/today"
                ? { events: [], date: "2026-01-01" }
                : path === "/api/labels"
                  ? []
                  : path === "/api/projects/overview"
                    ? { projects: [] }
                    : path === "/api/overview/page"
                      ? { title: "t", mission: "m", cycle_heading: "c", design_heading: "d",
                          later_text: "l", targets: [], review_lead: "r", review_name: "n",
                          tracking_heading: "t", workstreams: [] }
                      : path === "/api/overview/dashboard"
                        ? { generated_at: T0, complete: true, failures: [], workstreams: [],
                            attention: [], records: [], titles: {} }
                        : path === "/api/overview/advisor"
                          ? { enabled: false, provider: "", model: "", ready: false }
                          : path === "/api/overview/builders"
                            ? { configured: false, ok: false, error: null, as_of: T0,
                                workstreams: {}, elsewhere_active: 0, truncated: false }
                            : path === "/api/overview/tracking"
                              ? []
                              : {};
    return new Response(JSON.stringify(body), { status: 200 });
  });
}

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
}

function at(path: string) {
  window.history.pushState(null, "", path);
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 200 })));
  setToken("test-token");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  at("/");
});

describe("app entry (home route resolution)", () => {
  it("redirects a bare / entry to workstreams on the saved preference and keeps the dashboard reachable at /home", async () => {
    vi.stubGlobal("fetch", backend("today"));
    localStorage.setItem("vc-home", JSON.stringify({ mode: "workstreams" }));
    at("/");
    renderApp();
    await waitFor(() => expect(window.location.pathname).toBe("/workstreams"));
    await screen.findByRole("heading", { name: "Workstreams" });

    // The dashboard is reachable in the workstreams-first mode: Home
    // points at /home, which never redirects.
    const homeButtons = screen.getAllByRole("button", { name: "Home" });
    expect(homeButtons.length).toBeGreaterThanOrEqual(1);
    homeButtons[0].click();
    await waitFor(() => expect(window.location.pathname).toBe("/home"));
    await screen.findByRole("heading", { name: "Dashboard" });
  });

  it("honours a saved today preference on a bare / entry", async () => {
    vi.stubGlobal("fetch", backend("today"));
    localStorage.setItem("vc-home", JSON.stringify({ mode: "today" }));
    at("/");
    renderApp();
    await waitFor(() => expect(window.location.pathname).toBe("/today"));
    await screen.findByRole("heading", { name: "Today" });
  });

  it("follows the registry workstreams default when no preference is saved", async () => {
    vi.stubGlobal("fetch", backend("workstreams"));
    at("/");
    renderApp();
    await waitFor(() => expect(window.location.pathname).toBe("/workstreams"));
    await screen.findByRole("heading", { name: "Workstreams" });
  });

  it("never redirects a dashboard deep link, and Home resets the sub-view", async () => {
    vi.stubGlobal("fetch", backend("workstreams"));
    localStorage.setItem("vc-home", JSON.stringify({ mode: "workstreams" }));
    at("/#/ws/game");
    renderApp();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy());
    expect(window.location.pathname).toBe("/");

    // The scoped sub-view is showing; Home must clear the hash and the
    // dashboard must hear it (back to the top view).
    expect(screen.getByRole("button", { name: /← Dashboard/ })).toBeTruthy();
    screen.getAllByRole("button", { name: "Home" })[0].click();
    await waitFor(() => expect(window.location.pathname).toBe("/home"));
    expect(window.location.hash).toBe("");
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /← Dashboard/ })).toBeNull(),
    );
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
  });
});
