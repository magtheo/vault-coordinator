import { describe, expect, it } from "vitest";
import { resolveConversation, selectConversation, type SessionRec } from "./ws-data";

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

describe("resolveConversation priority (B's addendum)", () => {
  const attached = [s("a", "2026-12-01T09:00:00Z"), s("b", "2026-12-02T09:00:00Z")];
  const detached = { ...s("d", "2026-12-10T09:00:00Z"), attached: false };

  it("an addressable URL wins over the session's in-app choice", () => {
    const r = resolveConversation({
      routeName: "workspace",
      search: "?conversation=b",
      sessionChoice: "a", // an in-app choice exists for a
      attached,
      asksIn: () => 0,
    });
    expect(r.selected?.session).toBe("b");
    expect(r.automatic).toBe(false);
  });

  it("an opened link naming a DETACHED conversation is ignored: the default applies", () => {
    // useContact passes ws.attached (attached sessions only); the query
    // names a locator that is not among them — the detached record —
    // so the locator is ignored and the default applies.
    const r = resolveConversation({
      routeName: "workspace",
      search: "?conversation=" + encodeURIComponent(detached.session),
      sessionChoice: undefined,
      attached,
      asksIn: () => 0,
    });
    expect(r.selected?.session).toBe("b"); // the default (most recent ATTACHED)
    expect(r.selected?.session).not.toBe(detached.session);
    expect(r.automatic).toBe(true);
    expect(r.autoLabel).toBe("most recent");
  });

  it("a non-attached record can never be selected, even if present", () => {
    const r = resolveConversation({
      routeName: "workspace",
      search: "?conversation=" + encodeURIComponent(detached.session),
      sessionChoice: detached.session,
      attached: [attached[0], attached[1], detached],
      asksIn: () => 0,
    });
    expect(r.selected?.session).not.toBe(detached.session);
    expect(r.selected?.attached).not.toBe(false);
  });

  it("no query: the session's in-app choice applies", () => {
    const r = resolveConversation({
      routeName: "workspace",
      search: "",
      sessionChoice: "a",
      attached,
      asksIn: () => 0,
    });
    expect(r.selected?.session).toBe("a");
    expect(r.automatic).toBe(false);
  });

  it("no query and no choice: the default rule with its automatic label", () => {
    const r = resolveConversation({
      routeName: "workspace",
      search: "",
      sessionChoice: undefined,
      attached,
      asksIn: asksFor("a"),
    });
    expect(r.selected?.session).toBe("a");
    expect(r.autoLabel).toBe("has your questions");
  });

  it("off the workspace route the query never applies", () => {
    const r = resolveConversation({
      routeName: "today",
      search: "?conversation=b",
      sessionChoice: "a",
      attached,
      asksIn: () => 0,
    });
    expect(r.selected?.session).toBe("a");
  });
});
