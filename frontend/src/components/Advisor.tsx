/** Advisor pane: what would be shared, a question, proposed actions the owner
 * must take through the recorder. No model is wired. */
import { useEffect, useRef, useState } from "react";
import type { Item } from "./DashboardView";
import { post, type Seed } from "./Overview";

export interface AdvisorStatus { enabled: boolean; provider: string; model: string; ready: boolean }
interface Reply { answer: string; proposals: (Seed & { why: string })[] }

/** Remounted per scope by the parent, so a switch asks for a fresh context. */
export function AdvisorPane({ title, items, status, draft, onDraft, onClose, onPrepare }: {
  title: string; items: Item[]; status?: AdvisorStatus; draft: string; onDraft: (v: string) => void;
  onClose: () => void; onPrepare: (seed: Seed) => void;
}) {
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [shared, setShared] = useState<string | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const unique = [...new Map(items.map((i) => [i.url, i])).values()];
  const refs = unique.filter((i) => !removed.has(i.url)).map((i) => i.url);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setNote("");
    try { await work(); } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  };
  const context = async () => (await post<{ text: string }>("/api/overview/advisor/context", { refs })).text;
  const chosen = unique.filter((i) => !removed.has(i.url));
  const waiting = chosen.filter((i) => "ask" in i).length;
  const failed = chosen.filter((i) => !i.ok).length;
  const read = chosen.map((i) => i.as_of).sort()[0];
  const toggle = (url: string) => {
    const next = new Set(removed);
    if (!next.delete(url)) next.add(url);
    setRemoved(next);
    setShared(null);
  };

  return (
    <aside className="advisor" role="dialog" aria-label="Advisor">
      <div className="head">
        <h2 tabIndex={-1} ref={heading}>Advisor: {title}</h2>
        <button onClick={onClose}>Close</button>
      </div>
      {status && !status.ready && (
        <p className="card advisor-off">
          The advisor is off: {status.enabled ? "no model is wired." : "no model has been chosen."}{" "}
          Nothing is sent to any model. You can inspect and copy what it would see.
        </p>
      )}

      <p>
        It would see {chosen.length} records: {waiting} waiting for you and {chosen.length - waiting} others
        {failed > 0 && `, ${failed} unreachable`}
        {read && `, read at ${new Date(read).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`}.
        Titles, status and links only.
      </p>
      <details className="context">
        <summary>Choose records ({refs.length} of {unique.length})</summary>
        {unique.map((i) => (
          <label key={i.url}>
            <input type="checkbox" checked={!removed.has(i.url)} onChange={() => toggle(i.url)} />
            <span>{i.title} <em>({i.label})</em></span>
          </label>
        ))}
      </details>
      <button onClick={() => run(async () => setShared(await context()))} disabled={busy}>
        Prepare the exact text
      </button>
      {shared !== null && (
        <details className="context">
          <summary>Show the exact text ({shared.length} characters)</summary>
          <pre>{shared || "Nothing selected."}</pre>
        </details>
      )}

      <label className="question">Your question
        <textarea rows={3} value={draft} onChange={(e) => onDraft(e.target.value)} />
      </label>
      <button className="cta" disabled={busy || !status?.ready || !draft.trim()}
        onClick={() => run(async () => setReply(await post<Reply>("/api/overview/advisor/ask", { refs, question: draft })))}>
        Ask
      </button>
      <button disabled={busy || !draft.trim()}
        onClick={() => run(async () => {
          await navigator.clipboard.writeText(`${draft}\n\n${await context()}`);
          setNote("Copied. Nothing was sent.");
        })}>
        Copy question and context
      </button>
      {note && <p role="status">{note}</p>}

      {reply && (
        <div className="card">
          <p>{reply.answer}</p>
          {reply.proposals.map((p, n) => (
            <div className="d-line" key={n}>
              <b>Proposed: comment on {p.target}</b> {p.why}
              <button onClick={() => onPrepare(p)}>Prepare this — you review before posting</button>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
