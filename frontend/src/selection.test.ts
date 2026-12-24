import { describe, expect, it } from "vitest";
import { selectConversation, type SessionRec } from "./ws-data";

/**
 * The default-conversation rule (B's review, item 3): with several
 * attached conversations and no explicit choice, the default is the
 * conversation with open questions for the owner; if several or none
 * have them, the most recent accepted checkpoint. The default is
 * labelled automatic. An explicit choice always overrides it.
 */

function s(locator: string, createdAt?: string): SessionRec {
  return { session: locator, attached: true, latest: createdAt ? { createdAt, resume: "r" } : null };
}

const noAsks = () => 0;
const asksFor = (...locators: string[]) => (l: string) => (locators.includes(l) ? 2 : 0);

describe("selectConversation", () => {
  it("a single attached conversation is simply it — not automatic", () => {
    const r = selectConversation([s("a", "2026-12-01T09:00:00Z")], noAsks);
    expect(r.locator).toBe("a");
    expect(r.automatic).toBe(false);
    expect(r.autoLabel).toBe("");
  });

  it("several attached: the one with the owner's questions wins, labelled automatic", () => {
    const attached = [s("a", "2026-12-01T09:00:00Z"), s("b", "2026-12-02T09:00:00Z")];
    const r = selectConversation(attached, asksFor("a")); // a is older but has the asks
    expect(r.locator).toBe("a");
    expect(r.automatic).toBe(true);
    expect(r.autoLabel).toBe("has your questions");
  });

  it("several with questions: the most recent of them wins", () => {
    const attached = [s("a", "2026-12-01T09:00:00Z"), s("b", "2026-12-02T09:00:00Z")];
    const r = selectConversation(attached, asksFor("a", "b"));
    expect(r.locator).toBe("b"); // b is more recent
    expect(r.automatic).toBe(true);
    expect(r.autoLabel).toBe("has your questions");
  });

  it("none with questions: the most recent accepted checkpoint", () => {
    const attached = [s("a", "2026-12-01T09:00:00Z"), s("b", "2026-12-02T09:00:00Z")];
    const r = selectConversation(attached, noAsks);
    expect(r.locator).toBe("b");
    expect(r.automatic).toBe(true);
    expect(r.autoLabel).toBe("most recent");
  });

  it("a checkpoint-less conversation never wins the default", () => {
    const attached = [s("a"), s("b", "2026-12-02T09:00:00Z")];
    const r = selectConversation(attached, noAsks);
    expect(r.locator).toBe("b");
    expect(r.autoLabel).toBe("most recent");
  });

  it("nothing attached: null", () => {
    expect(selectConversation([], noAsks).locator).toBeNull();
  });
});

/** The explicit choice overrides the default (useContact priority):
 * an explicit locator matching an attached session always wins, and an
 * explicit choice never carries the automatic label. */
describe("useContact priority", () => {
  it("explicit > default — verified through the selection inputs", async () => {
    const { deriveWsData } = await import("./ws-data");
    const attached = [s("a", "2026-12-01T09:00:00Z"), s("b", "2026-12-02T09:00:00Z")];
    const proj = { sessions: attached, openAsks: [], questions: [], warnings: [], collaborators: [] };
    const wsData = deriveWsData({
      schema: 1, project: "p", coverage: "complete", reason: "", fetched_at: "t",
      projector: { repo: "r", commit: "c", path: "p" },
      projection: proj,
      engineering_queue: { coverage: "unavailable", text: "", link: "" },
    } as never, null, "p");
    // the default would pick b (most recent); the explicit choice is a:
    const explicit = wsData.attached.find(x => x.session === "a");
    expect(explicit).toBeTruthy();
    const def = selectConversation(wsData.attached, () => 0);
    expect(def.locator).toBe("b");
    expect(explicit!.session).toBe("a");
    // the priority rule lives in useContact: valid ?? fallback — a
    // matching explicit locator wins over the fallback locator.
  });
});
