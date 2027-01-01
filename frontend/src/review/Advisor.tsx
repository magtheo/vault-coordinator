import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { chat } from "./api";
import { contextText, recordHashes, sharedSections, shownReply, type Overrides } from "./logic";
import type { Turn, View } from "./types";

interface Props {
  view: View;
  turns: Turn[];
  setTurns: (turns: Turn[]) => void;
  overrides: Overrides;
  setOverrides: (o: Overrides) => void;
  question: string;
  setQuestion: (q: string) => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
  error: string;
  setError: (e: string) => void;
  onClose: () => void;
  onUse: (reply: string) => void;
  onDraft: () => void;
}

function Reply({ turn, question, known, onUse }: {
  turn: Turn; question: string; known: string[]; onUse: (reply: string) => void;
}) {
  const { body, ruling, hidden } = shownReply(turn.content, question, known);
  return (
    <>
      <Markdown>{body}</Markdown>
      {ruling && <p className="ruling"><strong>Advisor's recommended disposition:</strong> {ruling}</p>}
      {hidden && <p className="muted">A ruling recommendation you did not ask for was hidden.</p>}
      {body && (
        <button type="button" className="quiet" onClick={() => onUse(body)}>
          Quote in Lead Decision Draft
        </button>
      )}
    </>
  );
}

export function Advisor(p: Props) {
  const { advisor } = p.view;
  const shared = sharedSections(advisor.sections, p.overrides);
  const end = useRef<HTMLDivElement>(null);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (asked) end.current?.scrollIntoView?.({ block: "nearest" });
  }, [p.turns, p.busy, asked]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || p.busy) return;
    const next: Turn[] = [...p.turns, { role: "user", content }];
    setAsked(true);
    p.setTurns(next);
    p.setQuestion("");
    p.setError("");
    p.setBusy(true);
    try {
      const res = await chat(next.slice(-30), contextText(advisor.sections, p.overrides));
      p.setTurns([...next, { role: "assistant", content: res.reply, ms: res.elapsed_ms, label: res.label }]);
    } catch (e) {
      // No reply is invented: the question goes back into the box.
      p.setTurns(p.turns);
      p.setQuestion(content);
      p.setError(e instanceof Error ? e.message : "the advisor failed");
    } finally {
      p.setBusy(false);
    }
  }

  const set = (id: string, patch: { include?: boolean; text?: string }) =>
    p.setOverrides({ ...p.overrides, [id]: { ...p.overrides[id], ...patch } });

  return (
    <aside className="dock" aria-label="Discuss with Advisor">
      <header className="dockhead">
        <button type="button" className="quiet back" onClick={p.onClose}>← Back to evidence</button>
        <h2>Discuss</h2>
        <button type="button" className="quiet close" onClick={p.onClose}>Close</button>
      </header>
      <div className="dockscroll">
        <p>
          <span className={`badge ${advisor.ready ? "live" : "off"}`}>
            {advisor.ready ? `LIVE · ${advisor.label}` : "Advisor not configured"}
          </span>{" "}
          <span className="badge local">LOCAL · transcript stays in this browser tab</span>
        </p>
        <details className="shared">
          <summary>Shared context (editable/inspectable) · {shared.length} of {advisor.sections.length}</summary>
          <p className="muted">This is everything this page sends with each question (plus the conversation), after these fixed instructions.
            The local gateway may add its own memory, which is not shown here.</p>
          <blockquote className="muted">{advisor.system_prompt}</blockquote>
          {advisor.sections.map((s) => (
            <div key={s.id} className="ctx">
              <label>
                <input type="checkbox" checked={p.overrides[s.id]?.include !== false}
                  onChange={(e) => set(s.id, { include: e.target.checked })} />
                {s.title}
              </label>
              <textarea aria-label={`Shared text: ${s.title}`} rows={4}
                value={p.overrides[s.id]?.text ?? s.text}
                onChange={(e) => set(s.id, { text: e.target.value })} />
            </div>
          ))}
        </details>
        {p.turns.length === 0 && (
          <div className="suggest">
            <p className="muted">The advisor has the record text and hashes, not the images.</p>
            {["How should I weigh the key finding for these revisions?",
              "What would accepting by sha256 unblock, and what stays gated?"].map((q) => (
              <button key={q} type="button" className="quiet" disabled={!advisor.ready || p.busy}
                onClick={() => send(q)}>{q}</button>
            ))}
          </div>
        )}
        {p.turns.map((t, i) => (
          <div key={i} className={`turn ${t.role}`}>
            <p className="muted">
              {t.role === "user" ? "You" : `${t.label} · ${((t.ms ?? 0) / 1000).toFixed(1)} s`}
            </p>
            {t.role === "user" ? <p>{t.content}</p> : (
              <>
                <Reply turn={t} question={p.turns[i - 1]?.content ?? ""}
                  known={recordHashes(p.view)} onUse={p.onUse} />
              </>
            )}
          </div>
        ))}
        {p.busy && <p className="muted" role="status">Waiting for the advisor…</p>}
        {p.error && <p className="notice" role="alert">{p.error}</p>}
        <div ref={end} />
      </div>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); void send(p.question); }}>
        <textarea aria-label="Your question" rows={2} placeholder="Ask about this evidence…"
          value={p.question} onChange={(e) => p.setQuestion(e.target.value)} />
        <div className="actions">
          <button type="submit" className="action" disabled={!advisor.ready || p.busy || !p.question.trim()}>Ask</button>
          <button type="button" className="quiet" onClick={p.onDraft}>Draft decision for Lead</button>
        </div>
      </form>
    </aside>
  );
}
