import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { contextText, emptyDraft, quoteReply, recordHashes, shownReply, UNKNOWN_HASH } from "./logic";
import type { View } from "./types";

const view: View = {
  generated_at: "2000-01-02T00:00:00+00:00",
  errors: [],
  project: { name: "Example", mission: "m", cycle_title: "Cycle 1", cycle_goal: null, cycle_url: "u", active: [], progress: [] },
  judgment: { title: "Lantern review", asked: "a", waits: "w", state: "open", label: "Open" },
  workstream: {
    id: "assets", name: "Assets", title: "Assets", url: "u", updated_at: null, objective: "o",
    ownership: [], stages: [], note: null, timeline: [],
    sessions: { configured: false, ok: false, error: null, sessions: [] }, locator: null,
  },
  plan: { rulings: [], links: [] },
  evidence: {
    subject: "Lantern", record: { ok: true, url: "u", error: null }, candidates: [], checks: [],
    finding: null, limits: [], look_for: [], boards_ok: true, boards: [],
  },
  advisor: {
    ready: true, model: "m", label: "m (local)", system_prompt: "advise",
    sections: [{ id: "a", title: "Revisions", text: "EX-01a abc" }, { id: "b", title: "Limits", text: "offline" }],
  },
  decision: {
    types: ["Approve exact revision", "Request changes", "Hold / Defer", "Reject"],
    targets: [{ id: "o/r#1", label: "Request" }],
    revisions: [{ id: "EX-01a", sha256: "aaaaaaaaaaaa" }],
    request_url: "https://github.com/o/r/issues/1",
  },
};

const sent: { path: string; body: any }[] = [];
let failChat = false;
let reply = "";

beforeEach(() => {
  sent.length = 0;
  failChat = false;
  reply = "Looks fine.\nRecommended disposition: Hold / Defer";
  sessionStorage.clear();
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async (path: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    sent.push({ path, body });
    const json = (status: number, data: unknown) => new Response(JSON.stringify(data), { status });
    if (path.endsWith("/data")) return json(200, view);
    if (path.endsWith("/advisor/chat")) {
      return failChat
        ? json(502, { detail: "The advisor could not be reached" })
        : json(200, { reply, elapsed_ms: 1200, label: "m (local)" });
    }
    if (path.endsWith("/preview")) {
      return json(200, { token: "t1", body: "BODY", login: "me", target: "o/r#1", target_title: "T", url: "https://x", target_updated_at: "2000-01-01T00:00:00Z" });
    }
    return json(409, { detail: "Nothing posted. The record changed since your preview" });
  }));
  window.history.pushState(null, "", "/workstream/assets?tab=evaluate");
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("logic", () => {
  it("shares only ticked sections, with edits", () => {
    expect(contextText(view.advisor.sections, { b: { include: false }, a: { text: "edited" } }))
      .toBe("## Revisions\nedited");
  });
  it("quotes a reply without writing the owner's ruling or direction", () => {
    const draft = quoteReply({ ...emptyDraft(view), text: "mine" }, "Why.\n**Recommended disposition:** Request changes.");
    expect(draft).toEqual({ ...emptyDraft(view), text: "mine", quote: "Why." });
  });
});

describe("unasked rulings", () => {
  const unasked = "How should I weigh the key finding for these revisions?";
  const menu = "Recommended disposition: Approve exact revision | Request changes | Hold / Defer | Reject";

  it("hides a volunteered ruling however it is written", () => {
    for (const extra of [
      "Recommended disposition: Approve exact revision",
      "**Recommended disposition:** **Approve exact revision**",
      "'Recommended disposition: Approve exact revision'.",
      "Recommendation: approve.",
      "## Recommendation\n\nApprove exact revision.",
      "I would recommend approving these revisions.",
      "Recommendation: accept as is, by sha256.",
      "I'd accept them.",
    ]) {
      expect(shownReply(`The finding is minor.\n\n${extra}`, unasked), extra)
        .toEqual({ body: "The finding is minor.", ruling: "", hidden: true });
    }
    expect(shownReply("Weigh it lightly. Recommended disposition: Reject", "list every step still needed"))
      .toEqual({ body: "Weigh it lightly.", ruling: "", hidden: true });
  });

  it("shows an asked-for ruling on its own line", () => {
    for (const q of ["What do you recommend?", "Which would you do?", "Give me your ruling"]) {
      expect(shownReply("Fine. Recommended disposition: Hold / Defer", q), q)
        .toEqual({ body: "Fine.", ruling: "Hold / Defer", hidden: false });
    }
    expect(shownReply("Recommended disposition: Reject", "do not recommend anything").ruling).toBe("");
  });

  it("never shows the template menu line, and leaves other advice alone", () => {
    for (const q of [unasked, "What do you recommend?"]) {
      expect(shownReply(`Why.\n${menu}`, q).body).toBe("Why.");
      expect(shownReply(`Why.\n${menu}`, q).ruling).toBe("");
    }
    const gating = "Accepting does not admit anything into the manifest. I recommend checking the hashes.";
    expect(shownReply(gating, unasked)).toEqual({ body: gating, ruling: "", hidden: false });
  });

  it("applies to the rendered reply and to the quote", async () => {
    render(<App />);
    fireEvent.click(await screen.findByText("Discuss with Advisor (carries this evidence)"));
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "list every step" } });
    fireEvent.click(screen.getByText("Ask"));
    expect(await screen.findByText("Looks fine.")).toBeTruthy();
    expect(screen.queryByText(/Recommended disposition/i)).toBeNull();
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "What do you recommend?" } });
    fireEvent.click(screen.getByText("Ask"));
    expect((await screen.findByText("Advisor's recommended disposition:")).parentElement!.textContent)
      .toBe("Advisor's recommended disposition: Hold / Defer");
    expect(screen.getAllByText("Advisor's recommended disposition:")).toHaveLength(1);
  });
});

describe("decision gate", () => {
  it("needs a preview and the checkbox, and shows a conflict", async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText("Decision type"), { target: { value: "Hold / Defer" } });
    const previewButton = screen.getByText("Step 1 · Preview") as HTMLButtonElement;
    expect(previewButton.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Direction for the lead"), { target: { value: "wait" } });
    fireEvent.click(previewButton);
    const confirm = (await screen.findByText(/Confirm & Post to GitHub/)) as HTMLButtonElement;
    expect(screen.getByText(/nothing has been sent to GitHub yet/)).toBeTruthy();
    expect(confirm.disabled).toBe(true);
    expect(sent.some((s) => s.path.endsWith("/confirm"))).toBe(false);
    fireEvent.click(screen.getByLabelText(/I approve posting/));
    fireEvent.click(confirm);
    expect(await screen.findByText(/record changed since your preview/)).toBeTruthy();
    expect(screen.queryByText(/Confirm & Post/)).toBeNull();
  });

  it("binds the record's hashes read-only, whatever an old draft stored", async () => {
    sessionStorage.setItem("review.draft", JSON.stringify({ target: "o/r#1", type: "Reject", text: "AI text",
      revisions: [{ id: "EX-01a", sha256: "cccccccccccc" }] }));
    render(<App />);
    expect(await screen.findByText("aaaaaaaaaaaa")).toBeTruthy();
    expect(screen.queryByDisplayValue("aaaaaaaaaaaa")).toBeNull();
    expect((screen.getByLabelText("Direction for the lead") as HTMLTextAreaElement).value).toBe("");
    fireEvent.change(screen.getByLabelText("Decision type"), { target: { value: "Approve exact revision" } });
    fireEvent.change(screen.getByLabelText("Direction for the lead"), { target: { value: "yes" } });
    fireEvent.click(screen.getByText("Step 1 · Preview"));
    await screen.findByText(/receipt here with a link/);
    expect(sent.find((x) => x.path.endsWith("/preview"))!.body.revisions).toEqual(view.decision.revisions);
  });

  it("drops the preview when the draft is edited", async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText("Decision type"), { target: { value: "Reject" } });
    fireEvent.change(screen.getByLabelText("Direction for the lead"), { target: { value: "no" } });
    fireEvent.click(screen.getByText("Step 1 · Preview"));
    await screen.findByText(/Confirm & Post/);
    fireEvent.change(screen.getByLabelText("Direction for the lead"), { target: { value: "no, because" } });
    expect(screen.queryByText(/Confirm & Post/)).toBeNull();
  });

  it("sends a fresh request_id with every preview (N1)", async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText("Decision type"), { target: { value: "Reject" } });
    fireEvent.change(screen.getByLabelText("Direction for the lead"), { target: { value: "no" } });
    fireEvent.click(screen.getByText("Step 1 · Preview"));
    await screen.findByText(/Confirm & Post/);
    fireEvent.change(screen.getByLabelText("Direction for the lead"), { target: { value: "no, because" } });
    fireEvent.click(screen.getByText("Step 1 · Preview"));
    await screen.findByText(/Confirm & Post/);
    const ids = sent.filter((x) => x.path.endsWith("/preview")).map((x) => x.body.request_id as string);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("advisor", () => {
  const open = async () => {
    render(<App />);
    fireEvent.click(await screen.findByText("Discuss with Advisor (carries this evidence)"));
  };
  const ask = () => {
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "ok?" } });
    fireEvent.click(screen.getByText("Ask"));
  };

  it("sends the ticked evidence and carries the reply only as labelled advisor text", async () => {
    await open();
    expect(screen.getByText("2 pinned")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Limits"));
    ask();
    fireEvent.click(await screen.findByText("Quote in Lead Decision Draft"));
    expect(sent.find((s) => s.path.endsWith("/chat"))!.body.context).toBe("## Revisions\nEX-01a abc");
    const untouched = () => {
      expect((screen.getByLabelText("Decision type") as HTMLSelectElement).value).toBe("");
      expect((screen.getByLabelText("Direction for the lead") as HTMLTextAreaElement).value).toBe("");
      expect(screen.getByText(/AI-generated, not your words/)).toBeTruthy();
    };
    untouched();
    expect((screen.getByText("Step 1 · Preview") as HTMLButtonElement).disabled).toBe(true);
    cleanup();
    render(<App />);
    await screen.findByLabelText("Decision type");
    untouched();
    fireEvent.click(screen.getByText("Remove quote"));
    expect(screen.queryByText(/AI-generated, not your words/)).toBeNull();
  });

  it("never invents a reply when the gateway fails", async () => {
    failChat = true;
    await open();
    ask();
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByText("Quote in Lead Decision Draft")).toBeNull();
    expect((screen.getByLabelText("Your question") as HTMLTextAreaElement).value).toBe("ok?");
  });
});

describe("invented hashes", () => {
  const real = "0123456789abcdef";
  const longer = real + "f".repeat(48); // a record prefix with a made-up tail
  const other = "9".repeat(16);
  const withRecord: View = {
    ...view,
    decision: { ...view.decision, revisions: [{ id: "EX-01a", sha256: real }] },
  };
  const text = `Real ${real}, long \`${longer}\`, other sha256:${other.toUpperCase()}.`;
  const checked = `Real ${real}, long \`${UNKNOWN_HASH}\`, other sha256:${UNKNOWN_HASH}.`;

  it("keeps record hashes and their prefixes only", () => {
    const known = recordHashes(withRecord);
    expect(shownReply(text, "ok?", known).body).toBe(checked);
    expect(shownReply(`Recommended disposition: Reject ${longer}`, "What do you recommend?", known).ruling)
      .toBe(`Reject ${UNKNOWN_HASH}`);
    const full = "ab".repeat(32);
    expect(shownReply(`${full} ${full.slice(0, 16)}`, "ok?", [full]).body).toBe(`${full} ${full.slice(0, 16)}`);
  });

  it("stores the quote with the same removal", () => {
    expect(quoteReply(emptyDraft(view), text, recordHashes(withRecord)).quote).toBe(checked);
  });

  const invented = () => {
    expect(document.body.textContent).not.toContain(longer);
    expect(document.body.textContent).not.toContain(other.toUpperCase());
    expect(sessionStorage.getItem("review.draft.v2")).not.toContain(longer);
  };

  it("never renders or previews an invented hash from a reply", async () => {
    reply = `Matches ${longer}.`;
    render(<App />);
    fireEvent.click(await screen.findByText("Discuss with Advisor (carries this evidence)"));
    fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "ok?" } });
    fireEvent.click(screen.getByText("Ask"));
    fireEvent.click(await screen.findByText("Quote in Lead Decision Draft"));
    invented();
    fireEvent.change(screen.getByLabelText("Decision type"), { target: { value: "Reject" } });
    fireEvent.change(screen.getByLabelText("Direction for the lead"), { target: { value: "no" } });
    fireEvent.click(screen.getByText("Step 1 · Preview"));
    await screen.findByText(/Confirm & Post/);
    expect(sent.find((x) => x.path.endsWith("/preview"))!.body.advisor_quote).toBe(`Matches ${UNKNOWN_HASH}.`);
  });

  it("checks a quote that an earlier page stored", async () => {
    sessionStorage.setItem("review.draft.v2",
      JSON.stringify({ target: "o/r#1", type: "Reject", text: "no", quote: `Matches ${longer}.` }));
    render(<App />);
    fireEvent.click(await screen.findByText("Step 1 · Preview"));
    await screen.findByText(/Confirm & Post/);
    expect(sent.find((x) => x.path.endsWith("/preview"))!.body.advisor_quote).toBe(`Matches ${UNKNOWN_HASH}.`);
    expect(document.body.textContent).not.toContain(longer);
  });
});
