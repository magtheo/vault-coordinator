import { useCallback, useEffect, useState } from "react";
import { Advisor } from "./Advisor";
import { getView } from "./api";
import { Decision } from "./Decision";
import { Home } from "./Home";
import { checkHashes, emptyDraft, quoteReply, recordHashes, sharedSections, type Overrides } from "./logic";
import { Room, TABS, type Tab } from "./Room";
import type { Draft, Receipt, Turn, View } from "./types";

/** State that survives a reload, kept in this browser only. */
function useStored<T>(store: "sessionStorage" | "localStorage", key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window[store].getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      window[store].setItem(key, JSON.stringify(value));
    } catch {
      /* storage is a convenience, never required */
    }
  }, [store, key, value]);
  return [value, setValue] as const;
}

const MODES: [string, string, string][] = [
  ["LIVE", "GitHub records and timelines", "Read through the local gh login on every load and Refresh."],
  ["LIVE", "Review record parsing", "Hashes, checks and findings come from the record file on its branch."],
  ["LIVE", "Board images", "Fetched from GitHub by the local server."],
  ["LIVE", "Local Orca session discovery", "Sessions on this machine only."],
  ["LIVE", "Advisor chat", "The local model gateway is an agent: it may add its own memory and have its own tools. Advisory-only rests on the instructions sent to it."],
  ["LIVE", "Decision posting and receipt", "One gh issue comment, only after preview and your approval."],
  ["LOCAL", "Advisor transcript and drafts", "Kept in this browser; not synced to Orca or GitHub."],
  ["NOT WIRED", "Remote session wake or messaging", "The recorded locator is a read-only reference."],
  ["NOT WIRED", "Playable 3D client", "Offline boards and the PR link only."],
];

const here = () => window.location.pathname + window.location.search;

export default function App() {
  const [path, setPath] = useState(here);
  const [view, setView] = useState<View | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState("");
  const [modes, setModes] = useState(false);
  const [open, setOpen] = useState(false);
  const [scrollToDraft, setScrollToDraft] = useState(false);
  const [turns, setTurns] = useStored<Turn[]>("sessionStorage", "review.turns", []);
  const [overrides, setOverrides] = useStored<Overrides>("sessionStorage", "review.context", {});
  const [pinned, setPinned] = useStored("sessionStorage", "review.pinned", false);
  const [question, setQuestion] = useStored("sessionStorage", "review.question", "");
  const [draft, setDraft] = useStored<Draft | null>("sessionStorage", "review.draft.v2", null);
  const [receipts, setReceipts] = useStored<Receipt[]>("localStorage", "review.receipts", []);
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setView(await getView());
      setFailure("");
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "could not load");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const pop = () => setPath(here());
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  const go = useCallback((to: string) => {
    window.history.pushState(null, "", to);
    setPath(to);
    window.scrollTo?.(0, 0);
  }, []);

  const url = new URL(path, "http://local");
  const inRoom = url.pathname.startsWith("/workstream/");
  const asked = url.searchParams.get("tab") as Tab;
  const tab: Tab = TABS.includes(asked) ? asked : "overview";

  useEffect(() => {
    if (scrollToDraft && tab === "evaluate" && view) {
      document.getElementById("decision")?.scrollIntoView?.({ block: "start" });
      setScrollToDraft(false);
    }
  }, [scrollToDraft, tab, view]);

  const discuss = () => { setPinned(true); setOpen(true); };
  const toDraft = () => {
    if (!view) return;
    if (window.matchMedia?.("(max-width: 959px)").matches) setOpen(false);
    if (tab !== "evaluate") {
      const to = `/workstream/${view.workstream.id}?tab=evaluate`;
      window.history.pushState(null, "", to);
      setPath(to);
    }
    setScrollToDraft(true);
  };

  const known = view ? recordHashes(view) : [];
  // A quote stored earlier is checked again against the records as they are now.
  const current = view && (draft
    ? { ...draft, quote: checkHashes(draft.quote, known) }
    : emptyDraft(view));
  const docked = open && inRoom && !!view;

  return (
    <div className={`app${docked ? " docked" : ""}`}>
      <header className="status">
        <button type="button" onClick={() => setModes(!modes)} aria-expanded={modes}>
          <span className="badge live">LIVE</span> records, boards, advisor, gated post ·{" "}
          <span className="badge local">LOCAL</span> transcript ·{" "}
          <span className="badge off">NOT WIRED</span> remote wake, 3D client <u>What is live?</u>
        </button>
      </header>
      {modes && (
        <section className="drawer" aria-label="Live and simulated">
          <ul>
            {MODES.map(([mode, name, detail]) => (
              <li key={name}>
                <span className={`badge ${mode === "LIVE" ? "live" : mode === "LOCAL" ? "local" : "off"}`}>{mode}</span>
                <span><strong>{name}</strong><br /><span className="muted">{detail}</span></span>
              </li>
            ))}
          </ul>
          <button type="button" className="quiet" onClick={() => setModes(false)}>Close</button>
        </section>
      )}
      <div className="shell">
        <nav className="rail" aria-label="Primary">
          <strong className="brand">vault</strong>
          <button type="button" aria-current={!inRoom ? "page" : undefined} onClick={() => go("/")}>Home</button>
          {view && (
            <button type="button" aria-current={inRoom ? "page" : undefined}
              onClick={() => go(`/workstream/${view.workstream.id}`)}>Workstream</button>
          )}
        </nav>
        <main>
          {failure && <p className="notice" role="alert">{failure} <button type="button" className="quiet" onClick={refresh}>Retry</button></p>}
          {view && view.errors.length > 0 && (
            <details className="notice">
              <summary>{view.errors.length} source(s) could not be read; affected parts say unknown.</summary>
              <ul>{view.errors.map((e) => <li key={e}>{e}</li>)}</ul>
            </details>
          )}
          {!view && loading && <p className="muted" role="status">Reading the live records…</p>}
          {view && !inRoom && <Home view={view} go={go} />}
          {view && inRoom && current && (
            <Room view={view} tab={tab} loading={loading} go={go} onRefresh={refresh}
              pinned={pinned ? sharedSections(view.advisor.sections, overrides).length : 0}
              onDiscuss={discuss} onDraft={toDraft}
              decision={
                <Decision view={view} draft={current} setDraft={setDraft} receipts={receipts}
                  addReceipt={(r) => setReceipts([r, ...receipts])} onRefresh={refresh} />
              } />
          )}
        </main>
        {docked && current && (
          <Advisor view={view} turns={turns} setTurns={setTurns} overrides={overrides} setOverrides={setOverrides}
            question={question} setQuestion={setQuestion} busy={busy} setBusy={setBusy}
            error={chatError} setError={setChatError} onClose={() => setOpen(false)} onDraft={toDraft}
            onUse={(reply) => { setDraft(quoteReply(current, reply, known)); toDraft(); }} />
        )}
      </div>
    </div>
  );
}
