import type { Draft, Section, View } from "./types";

export type Overrides = Record<string, { include?: boolean; text?: string }>;

/** The sections the owner has left ticked, with their edits applied. */
export function sharedSections(sections: Section[], overrides: Overrides): Section[] {
  return sections
    .filter((s) => overrides[s.id]?.include !== false)
    .map((s) => ({ ...s, text: overrides[s.id]?.text ?? s.text }));
}

export function contextText(sections: Section[], overrides: Overrides): string {
  return sharedSections(sections, overrides).map((s) => `## ${s.title}\n${s.text}`).join("\n\n");
}

export function emptyDraft(view: View): Draft {
  return { target: view.decision.targets[0]?.id ?? "", type: "", text: "", quote: "" };
}

const DISPOSITION = /^\W*recommended disposition\W*?:.*$/gim;

/** Carry an advisor reply into the draft as a labelled quote. The ruling and the
 *  owner's direction are never written for them. */
export function quoteReply(draft: Draft, reply: string): Draft {
  const quote = reply.replace(DISPOSITION, "").replace(/\n{3,}/g, "\n\n").trim();
  return { ...draft, quote: quote.slice(0, 6000) };
}

/** What each ruling does, shown wherever the choice is made. */
export function outcomes(view: View): { type: string; effect: string }[] {
  const next = view.workstream.ownership.find((o) => o.when === "changes")?.actor ?? "the asset lead";
  return [
    { type: "Approve exact revision", effect: "Accepts these exact hashes only. It does not admit them into the asset manifest and does not authorize integration or game use; that is a separate owner decision recording the manifest entry." },
    { type: "Request changes", effect: `Nothing is accepted. The next action passes to ${next} for new revisions with new hashes.` },
    { type: "Hold / Defer", effect: "Nothing is accepted or rejected. The next action stays with you and later stages stay blocked." },
    { type: "Reject", effect: `These revisions are refused and later stages stay blocked. The next action passes to ${next}.` },
  ];
}

export function when(iso: string | null | undefined): string {
  if (!iso) return "unknown";
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}
