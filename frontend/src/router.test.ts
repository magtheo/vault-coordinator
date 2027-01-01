import { describe, expect, it } from "vitest";
import { parsePath, routePath } from "./router";

/**
 * Routing (cockpit-v0-design.md): stable URLs built from IDs only —
 * never question text, never credentials or transcripts. Home (the
 * operator dashboard) is the default entry; unknown paths land on Home;
 * round-trips hold.
 */

describe("parsePath", () => {
  it("opens Home for /, /home and /overview; the preference resolves / at runtime", () => {
    expect(parsePath("/")).toEqual({ name: "home" });
    expect(parsePath("/home")).toEqual({ name: "home" });
    expect(parsePath("/overview")).toEqual({ name: "home" });
    expect(parsePath("/today")).toEqual({ name: "today" });
    // the per-device setting and the server default both resolve to the
    // same two destinations; one build serves both
    expect(parsePath("/workstreams")).toEqual({ name: "ws" });
  });

  it("parses the ask route from an id only", () => {
    expect(parsePath("/today/ask/1011")).toEqual({ name: "ask", id: 1011 });
  });

  it("parses workstreams, workspace and conversations", () => {
    expect(parsePath("/workstreams")).toEqual({ name: "ws" });
    expect(parsePath("/workstreams/kodeverket")).toEqual({
      name: "workspace",
      project: "kodeverket",
    });
    expect(parsePath("/workstreams/kodeverket/conversations")).toEqual({
      name: "conversations",
      project: "kodeverket",
    });
  });

  it("parses the personal routes", () => {
    expect(parsePath("/tasks")).toEqual({ name: "tasks" });
    expect(parsePath("/calendar")).toEqual({ name: "calendar" });
    expect(parsePath("/projects")).toEqual({ name: "projects" });
  });

  it("never routes on question text — unknown paths land on Home", () => {
    expect(parsePath("/today/ask/not-a-number")).toEqual({ name: "home" });
    expect(parsePath("/today/ask/1011/extra")).toEqual({ name: "home" });
    expect(parsePath("/choose the review scope")).toEqual({ name: "home" });
  });
});

describe("routePath", () => {
  it("round-trips every route", () => {
    const routes = [
      { name: "home" },
      { name: "today" },
      { name: "ask", id: 1011 },
      { name: "ws" },
      { name: "workspace", project: "kodeverket" },
      { name: "conversations", project: "kodeverket" },
      { name: "tasks" },
      { name: "calendar" },
      { name: "projects" },
    ] as const;
    for (const r of routes) {
      expect(parsePath(routePath(r as never))).toEqual(r);
    }
  });

  it("encodes project ids in URLs", () => {
    expect(routePath({ name: "workspace", project: "a b" } as never)).toBe(
      "/workstreams/a%20b",
    );
  });
});

it("preserves the workstream identity on a question deep link", () => {
  const route = { name: "ask" as const, project: "terrain-assets", id: 1011 };
  expect(parsePath(routePath(route))).toEqual(route);
});
