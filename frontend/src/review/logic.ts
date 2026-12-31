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
  return {
    target: view.decision.targets[0]?.id ?? "",
    type: "",
    revisions: view.decision.revisions.map((r) => ({ ...r })),
    text: "",
  };
}

const DISPOSITION = /^\W*recommended disposition\W*?:\s*(.+)$/im;

/** An advisor reply → a draft the owner can edit. Never sends anything. */
export function draftFromReply(view: View, draft: Draft, reply: string): Draft {
  const said = DISPOSITION.exec(reply)?.[1].replace(/[*_`.<>]/g, "").trim().toLowerCase() ?? "";
  const type = view.decision.types.find((t) => said.startsWith(t.toLowerCase())) ?? draft.type;
  const note = reply.replace(DISPOSITION, "").replace(/\n{3,}/g, "\n\n").trim();
  return {
    target: draft.target || view.decision.targets[0]?.id || "",
    type,
    revisions: draft.revisions.length ? draft.revisions : emptyDraft(view).revisions,
    text: draft.text.trim() && !draft.text.includes(note) ? `${draft.text.trim()}\n\n${note}` : note,
  };
}

export function when(iso: string | null | undefined): string {
  if (!iso) return "unknown";
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}
