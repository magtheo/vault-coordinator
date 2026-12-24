import { describe, expect, it } from "vitest";
import { deriveWsData, type WsSnapshot } from "./ws-data";
import type { WorkstreamsOverview } from "./types";

/**
 * Coverage-state presentation (false-zero gating, carried from the
 * B-reviewed round): coverage unavailable → no counts, "not connected"
 * lines; complete + zero → the approved checked-zero phrasing;
 * complete + asks → the actionable rows. Pure derivations here; the
 * component tests assert the rendered result.
 */

function snap(partial: Partial<WorkstreamsOverview> = {}): WsSnapshot {
  return {
    schema: 1,
    project: "kodeverket",
    coverage: "complete",
    reason: "",
    fetched_at: "2026-12-24T09:42:00Z",
    projector: { repo: "magtheo/workstreams", commit: "26b97da", path: "src/workstreams.mjs" },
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
            resume: "Pricing-model confirmation still open.",
            createdAt: "2026-11-12T10:00:00Z",
            url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1012",
          },
        },
        {
          session: "orca:dev-server:kodeverket-planning",
          attached: false,
          metadata: { Platform: "Orca", Workspace: "kodeverket-planning" },
          latest: null,
        },
      ],
      history: [],
      questions: [],
      openAsks: [
        {
          id: 1011,
          url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1011",
          text: "Choose the review scope for the pricing migration.",
          session: "https://chat.example/kodeverket/review-42",
          author: "kodeverket-lead",
          createdAt: "2026-11-11T09:00:00Z",
          answers: [],
        },
      ],
      warnings: [{ id: 1, message: "first checkpoint lacks attachment metadata" }],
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

describe("deriveWsData", () => {
  it("derives demo mode from the reason prefix only", () => {
    expect(deriveWsData(snap({ reason: "fixture preview: sanitized offline document" })).demo).toBe(true);
    expect(deriveWsData(snap({ reason: "" })).demo).toBe(false);
    // a live read never shows the banner
    expect(deriveWsData(snap({ reason: "some partial read note", coverage: "partial" })).demo).toBe(false);
  });

  it("never exposes a count for unread decisions", () => {
    const d = deriveWsData(snap({ coverage: "unavailable", reason: "fixture preview: source unavailable" }));
    expect(d.coverage).toBe("unavailable");
    // the asks array is present in the model but views must not render its length as a "known" count when unavailable
    expect(d.asks.length).toBe(1);
  });

  it("joins asks to their conversation and finds the earlier answers", () => {
    const d = deriveWsData(snap());
    expect(d.convName("https://chat.example/kodeverket/review-42")).toBe("kodeverket-review");
    expect(d.convName("orca:dev-server:kodeverket-planning")).toBe("kodeverket-planning");
    expect(d.asksIn("https://chat.example/kodeverket/review-42")).toHaveLength(1);
    expect(d.asksIn("orca:dev-server:kodeverket-planning")).toHaveLength(0);
    expect(d.latestResume?.locator).toBe("https://chat.example/kodeverket/review-42");
    expect(d.attached).toHaveLength(1);
    expect(d.detached).toHaveLength(1);
  });

  it("answers land in answeredIn by session, with the recorded decisions", () => {
    const s = snap();
    s.projection.questions = [
      {
        url: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1005",
        text: "https://github.com/magtheo/workstreams/issues/12#issuecomment-1005",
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
    const d = deriveWsData(s);
    expect(d.answered).toHaveLength(1);
    expect(d.answeredIn("https://chat.example/kodeverket/review-42")).toHaveLength(1);
    expect(d.answeredIn("orca:dev-server:kodeverket-planning")).toHaveLength(0);
    expect(d.answered[0].answers![0].decisions).toContain("Pricing stays manual");
  });
});

describe("initialsOf (words only, punctuation never contributes)", () => {
  it("drops the em-dash phrase from a title and takes word initials", async () => {
    const { initialsOf } = await import("./ws-data");
    expect(initialsOf("kodeverket — the teaching platform workstream")).toBe("KT");
    expect(initialsOf("kodeverket")).toBe("KO");
    expect(initialsOf("kodeverket-review")).toBe("KR");
    expect(initialsOf("hermes dual-bot")).toBe("HD");
    expect(initialsOf("a.b. c")).toBe("AB"); // words a, b — first two words win
    expect(initialsOf("...")).toBe("..");
  });
});

describe("uiState persistence", () => {
  it("list state and section state survive a remount (Back)", async () => {
    const { loadUi, saveUi, sectionOpen, setSectionOpen } = await import("./uiState");
    saveUi("ws-list", { q: "kode", fWaiting: true });
    expect(loadUi("ws-list", { q: "", fWaiting: false })).toEqual({
      q: "kode",
      fWaiting: true,
    });
    expect(sectionOpen("ws-workspace", "health")).toBe(false);
    setSectionOpen("ws-workspace", "health", true);
    expect(sectionOpen("ws-workspace", "health")).toBe(true);
    setSectionOpen("ws-workspace", "health", false);
    expect(sectionOpen("ws-workspace", "health")).toBe(false);
    expect(sectionOpen("ws-workspace", "other", false)).toBe(false);
  });
});
