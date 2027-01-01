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

// Any hex run long enough to pass for a sha256 (16 or 64 characters, or a near miss).
const HASH = /(?<![0-9a-z])[0-9a-f]{16,}(?![0-9a-z])/gi;
export const UNKNOWN_HASH = "⚠ [hash not in the record: removed]";

/** The hashes the live records carry. Owner edits to the shared context add none. */
export function recordHashes(view: View): string[] {
  const quoted = view.advisor.sections.flatMap((s) => s.text.match(HASH) ?? []);
  return [...view.decision.revisions.map((r) => r.sha256), ...quoted].map((h) => h.toLowerCase());
}

/** Removes every hash that is not a record hash or a prefix of one. A record
 *  prefix lengthened with further characters is invented, so it goes too. */
export function checkHashes(text: string, known: string[]): string {
  return text.replace(HASH, (h) => (known.some((k) => k.startsWith(h.toLowerCase())) ? h : UNKNOWN_HASH));
}

// An explicit ask for the advisor's own ruling, and the ways of declining one.
const ASKS = /\brecommend|\bwhich would you\b|\bwhat would you (do|choose|pick|rule|decide)\b|\bwhat do you suggest\b|\bshould i (approve|accept|reject|hold|defer|request)|\b(your|which|what|a) (ruling|recommendation)\b/i;
const DECLINES = /\b(don['’]?t|do not|without|no) (\w+ )?(recommend|ruling)/i;

const MENU = /approve exact revision\W*\|\W*request changes|recommended disposition.*[|<]/i;
const LABEL = /[*_]*\b(recommended (disposition|ruling|decision)|(my )?recommendation)\b[*_]*\s*(:|\bis\b)[*_]*/i;
const HEADING = /^\W*(my )?(recommendation|recommended (disposition|ruling|decision))\W*$/i;
const RULING = /^\W*(approve exact revision|request changes|hold\s*\/\s*defer|reject)\b/i;
const VERDICT = /\b(accept(ing)?|approv\w*|request(ing)? changes|hold|defer\w*|reject\w*)\b/i;
const ADVISES = /\b(i(['’]d| would)? (strongly )?(recommend|suggest|advise)|my recommendation|i(['’]d| would) (accept|approve|reject|hold|defer|request)|you should (accept|approve|reject|hold|defer|request))|^\W*(recommend|suggest)(ed|ing)?\b/i;

export interface Shown {
  body: string;
  /** The advisor's ruling, only when the owner asked for one. */
  ruling: string;
  hidden: boolean;
}

/** An advisor reply as the page may show it. The prompt asks the model not to
 *  volunteer rulings; this is what holds when it does anyway. */
export function shownReply(reply: string, question: string, known: string[] = []): Shown {
  const asked = ASKS.test(question) && !DECLINES.test(question);
  const kept: string[] = [];
  let ruling = "";
  let hidden = false;
  let section = false; // inside an unasked "Recommendation" heading
  let started = false;
  for (const line of checkHashes(reply, known).split("\n")) {
    if (MENU.test(line)) continue;
    if (section) {
      if (line.trim()) { started = true; continue; }
      if (!started) continue;
      section = false;
    }
    if (!asked && HEADING.test(line)) {
      hidden = section = true;
      started = false;
      continue;
    }
    let text = line;
    const label = LABEL.exec(line);
    if (label) {
      const rest = line.slice(label.index + label[0].length);
      const named = RULING.exec(rest);
      const formal = /recommended/i.test(label[1]);
      if (named || (!asked && (formal || VERDICT.test(rest)))) {
        if (asked && named) ruling = (named[1] + rest.slice(named[0].length)).replace(/[*_`]/g, "").trim();
        else hidden = true;
        text = line.slice(0, label.index).replace(/[\s>*_`'"(-]+$/, "");
        if (!text) continue;
      }
    }
    if (!asked) {
      const sentences = text.split(/(?<=[.!?])\s+/);
      const rest = sentences.filter((s) => !(ADVISES.test(s) && VERDICT.test(s)));
      if (rest.length < sentences.length) {
        hidden = true;
        text = rest.join(" ");
        if (!text.trim()) continue;
      }
    }
    kept.push(text);
  }
  return { body: kept.join("\n").replace(/\n{3,}/g, "\n\n").trim(), ruling, hidden };
}

/** Carry an advisor reply into the draft as a labelled quote. The ruling and the
 *  owner's direction are never written for them. */
export function quoteReply(draft: Draft, reply: string, known: string[] = []): Draft {
  const quote = shownReply(reply, "", known).body.replace(/\n{3,}/g, "\n\n").trim();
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
