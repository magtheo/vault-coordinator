import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getTasks, setUnauthorizedHandler, resetUnauthorizedHandlerForTests } from "./api";
import { clearToken, getToken, setToken } from "./token";

/**
 * Sign-in defect regression tests (lead report msg_b1bd14ff33fb):
 * a 401 storm from parallel requests must clear/notify once, a request
 * that left with an older token must never clear a newer one, and there
 * is no prompt() anywhere — the shell shows the in-app sign-in screen
 * from state instead.
 */

function lastCallArgs(mock: ReturnType<typeof vi.fn>): [string, RequestInit] {
  return mock.mock.calls[mock.mock.calls.length - 1] as [string, RequestInit];
}

describe("401 handling", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ detail: "unauthorized" }), { status: 401 }))),
    );
  });

  afterEach(() => {
    resetUnauthorizedHandlerForTests();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("three concurrent 401s clear the token and notify exactly once", async () => {
    setToken("correct-token");
    let notifications = 0;
    setUnauthorizedHandler(() => {
      notifications += 1;
    });

    const results = await Promise.allSettled([getTasks(), getTasks(), getTasks()]);
    for (const r of results) {
      expect(r.status).toBe("rejected");
    }
    expect(getToken()).toBe("");
    expect(notifications).toBe(1);
  });

  it("a 401 on a request sent with an older token never clears a newer token", async () => {
    // The request leaves with t-old; the user saves t-new before the
    // response lands. The 401 must not destroy the newer token.
    let resolveFetch: ((r: Response) => void) | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          }),
      ),
    );
    setToken("t-old");
    let notifications = 0;
    setUnauthorizedHandler(() => {
      notifications += 1;
    });

    const pending = getTasks();
    expect(resolveFetch).toBeTruthy();
    setToken("t-new");
    resolveFetch!(new Response(JSON.stringify({ detail: "unauthorized" }), { status: 401 }));
    await expect(pending).rejects.toThrow(/401/);

    expect(getToken()).toBe("t-new");
    expect(notifications).toBe(0);
  });

  it("a 401 with no stored token notifies nothing and clears nothing", async () => {
    let notifications = 0;
    setUnauthorizedHandler(() => {
      notifications += 1;
    });
    await expect(getTasks()).rejects.toThrow(/401/);
    expect(getToken()).toBe("");
    expect(notifications).toBe(0);
  });

  it("the request after clearing carries no Authorization header", async () => {
    setToken("correct-token");
    const mock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ detail: "unauthorized" }), { status: 401 })),
    );
    vi.stubGlobal("fetch", mock);
    await expect(getTasks()).rejects.toThrow(/401/);
    const [, init] = lastCallArgs(mock);
    expect((init.headers as Record<string, string>).Authorization).toContain("correct-token");

    localStorage.clear();
    await expect(getTasks()).rejects.toThrow(/401/);
    const [, init2] = lastCallArgs(mock);
    expect((init2.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("clearToken() empties every known key at once", () => {
    setToken("abc");
    expect(localStorage.getItem("vault_token")).toBe("abc");
    expect(localStorage.getItem("workstreams_token")).toBe("abc");
    clearToken();
    expect(localStorage.getItem("vault_token")).toBeNull();
    expect(localStorage.getItem("workstreams_token")).toBeNull();
  });
});
