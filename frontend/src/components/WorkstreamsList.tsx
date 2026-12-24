import { useState } from "react";
import {
  useWs,
  fmtAge,
  fmtDate,
  initialsOf,
  isHttp,
  usePortfolio,
  useContact,
  useRegistry,
  type Ask,
  type SessionRec,
} from "../ws-data";
import { useRouter, Ext } from "../router";
import { ExtGlyph, RefreshIcon, SearchIcon, ChevronIcon, PinIcon } from "../icons";
import { loadUi, saveUi } from "../uiState";

/**
 * The Workstreams list (cockpit-v0-design.md): reads like a conversation
 * list. One row per collaboration — code avatar, name, dated checkpoint
 * as the preview, date, "? N for you" badge (never a zero when coverage
 * is not complete), lifecycle. Search and filters sit above it and
 * survive Back. Registration stays outside the app.
 */

type ListState = { q: string; fWaiting: boolean; fContinue: boolean; status: string };
const LIST_KEY = "ws-list";
const FALLBACK: ListState = { q: "", fWaiting: false, fContinue: false, status: "" };

function rowMatches(
  s: ListState,
  title: string,
  status: string,
  askCount: number,
  canContinue: boolean,
): boolean {
  if (s.q && !title.toLowerCase().includes(s.q.toLowerCase())) return false;
  if (s.fWaiting && askCount === 0) return false;
  if (s.fContinue && !canContinue) return false;
  if (s.status && status !== s.status) return false;
  return true;
}

/** Registration stays outside the app; the link is configuration. */
function RegistrationRow() {
  const { registrationUrl } = useRegistry();
  if (!registrationUrl) return null;
  return (
    <div className="card" style={{ marginTop: 12 }}>
      <div className="summary-row">
        <span className="muted">Start a new workstream</span>
        <Ext href={registrationUrl} className="cv summary-cv">
          How to register <ExtGlyph />
        </Ext>
      </div>
    </div>
  );
}

export function WorkstreamsList({ compact }: { compact?: boolean }) {
  const all = usePortfolio();
  const { navigate } = useRouter();
  const [st, setSt] = useState<ListState>(() => loadUi<ListState>(LIST_KEY, FALLBACK));

  function update(patch: Partial<ListState>) {
    setSt((cur) => {
      const next = { ...cur, ...patch };
      saveUi(LIST_KEY, next as unknown as Record<string, unknown>);
      return next;
    });
  }

  const [pins, setPins] = useState<string[]>(() => loadUi("ws-pins", { keys: [] as string[] }).keys);
  function pin(key: string) {
    const keys = pins.includes(key) ? pins.filter(k => k !== key) : [...pins, key];
    setPins(keys);
    saveUi("ws-pins", { keys });
  }
  const visible = all.filter(ws =>
    rowMatches(st, ws.title || ws.project, ws.status, ws.coverage === "complete" ? ws.asks.length : 0,
      ws.coverage === "complete" && ws.attached.length > 0))
    .sort((a,b) => Number(pins.includes(b.project)) - Number(pins.includes(a.project)));
  const statuses = Array.from(new Set(all.map(ws => ws.status).filter(Boolean)));
  const missing = all.filter(ws => ws.coverage !== "complete");

  // The registry may still be loading: an empty portfolio renders a
  // loading note instead of crashing on all[0]. The guard sits after
  // every hook so the hook order never changes between renders.
  if (all.length === 0) {
    return (
      <div>
        <h1 className="pt">Workstreams</h1>
        <p className="muted">Loading collaborations…</p>
      </div>
    );
  }

  const listBody = (
    <>
      <h1 className="pt">Workstreams</h1>
      <div className="page-sub">
        <span>
          {missing.length ? "coverage unavailable or incomplete" : "All workstreams checked"}
        </span>
        <button
          className="btn-s"
          onClick={() => saveUi("vc-home", { mode: "workstreams" })}
          title="Make Workstreams the screen the app opens on"
        >
          Set as home
        </button>
        <button className="btn-s" onClick={all[0]?.refresh ?? (() => undefined)} aria-label="Refresh workstreams">
          <RefreshIcon /> Refresh
        </button>
      </div>

      {all.every(ws => ws.loading) ? (
        <p className="muted">Loading collaborations…</p>
      ) : (
        <>
          <label className="srch">
            <SearchIcon />
            <span className="sr-visually-hidden" style={{ position: "absolute", left: -9999 }}>
              Search collaborations
            </span>
            <input
              value={st.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Search collaborations"
            />
          </label>
          <div className="fil" role="group" aria-label="Filters">
            <button
              className={`chip${st.fWaiting ? " on" : ""}`}
              onClick={() => update({ fWaiting: !st.fWaiting })}
            >
              Waiting for you
            </button>
            <button
              className={`chip${st.fContinue ? " on" : ""}`}
              onClick={() => update({ fContinue: !st.fContinue })}
            >
              Has conversation
            </button>
            <button
              className={`chip${st.status ? " on" : ""}`}
              onClick={() => update({ status: statuses[statuses.indexOf(st.status) + 1] || "" })}
            >
              Status · {st.status || "any"}
            </button>
          </div>

          {visible.length ? visible.map(ws => (
            <div className="card ws-card-row" key={ws.project}>
              <button
                className="wsrow" style={{ flex: 1, minWidth: 0 }}
                onClick={() => navigate(`/workstreams/${encodeURIComponent(ws.project)}`)}
              >
                <span className="av">{initialsOf(ws.title || ws.project)}</span>
                <span className="main" style={{ flex: 1, minWidth: 0 }}>
                  <span className="wst">
                    <b>{ws.title || ws.project}</b>
                    {ws.latestResume?.latest.createdAt && <span>{fmtDate(ws.latestResume.latest.createdAt)}</span>}
                  </span>
                  <span className="prev" style={{ display: "block" }}>
                    {ws.coverage !== "complete" ? (ws.loading ? "Checking…" : "Coverage incomplete · questions unconfirmed") : ws.latestResume ? (
                      <>
                        <em>Last recorded:</em> {ws.latestResume.latest.resume!.slice(0, 140)}
                      </>
                    ) : (
                      "No accepted checkpoint yet."
                    )}
                  </span>
                  <span className="badges">
                    {ws.coverage === "complete" && ws.asks.length > 0 ? (
                      <span className="qb">? {ws.asks.length} for you</span>
                    ) : null}
                    {ws.status && <span className="pill">{ws.status}</span>}

                  </span>
                </span>
                <span className="chev">
                  <ChevronIcon />
                </span>
              </button>
              {all.length > 1 && ws.coverage === "complete" &&
                <button
                  className={`ws-pin${pins.includes(ws.project) ? " on" : ""}`}
                  aria-label={pins.includes(ws.project) ? `Unpin ${ws.title}` : `Pin ${ws.title}`}
                  aria-pressed={pins.includes(ws.project)}
                  onClick={() => pin(ws.project)}
                >
                  <PinIcon />
                </button>}
            </div>
          )) : (
            <div className="card">
              <div className="row" style={{ minHeight: 48 }}>
                <div className="main">
                  <div className="rm" style={{ margin: 0 }}>
                    No collaboration matches the search or filters.
                  </div>
                </div>
              </div>
            </div>
          )}

          <RegistrationRow />

          {missing.length > 0 && (
            <div className="off">
              {missing.map(ws => ws.project).join(", ")} · questions unknown, not zero.
            </div>
          )}
        </>
      )}
    </>
  );

  if (compact) return <div className="ws-list-pane">{listBody}</div>;
  return <section className="ws-list-page">{listBody}</section>;
}

export function AskRow({ ask, project, onOpen }: { ask: Ask; project: string; onOpen: () => void }) {
  const ws = usePortfolio().find(item => item.project === project);
  const conv = ask.session ? ws?.convName(ask.session) : "";
  return (
    <button className="row" onClick={onOpen}>
      <span className="k q">?</span>
      <span className="main">
        <span className="rt">{ask.text}</span>
        <span className="rm" style={{ display: "block" }}>
          {ask.author || "Ask record"}
          {conv ? ` · in ${conv}` : ""} · {project}
          {ask.createdAt ? ` · ${fmtAge(ask.createdAt)}` : ""}
        </span>
      </span>
      <span className="chev">
        <ChevronIcon />
      </span>
    </button>
  );
}

export function ConversationRow({
  s,
  onChoose,
}: {
  s: SessionRec;
  onChoose?: () => void;
}) {
  const ws = useWs();
  const meta = (s.metadata ?? {}) as Record<string, string>;
  const contact = useContact(ws);
  const name = ws.convName(s.session);
  const openCount = ws.asksIn(s.session).length;
  const resume = s.latest?.resume;
  const linkable = isHttp(s.session);
  const [copied, setCopied] = useState(false);

  return (
    <div
      className="wsrow"
      style={{ cursor: onChoose ? "pointer" : "default" }}
      role={onChoose ? "button" : undefined}
      onClick={onChoose}
    >
      <span className={`av round${s.attached ? "" : " dim"}`}>{initialsOf(name)}</span>
      <span className="main" style={{ flex: 1, minWidth: 0 }}>
        <span className="wst">
          <b style={s.attached ? undefined : { color: "var(--text-dim)" }}>{name}</b>
          {s.latest?.createdAt && <span>{fmtDate(s.latest.createdAt)}</span>}
        </span>
        <span className="prev" style={{ display: "block" }}>
          <em>{s.attached ? "Resume:" : "Last resume:"}</em>{" "}
          {resume ? resume.slice(0, 160) : "No accepted checkpoint recorded."}
        </span>
        <span className="rm" style={{ display: "block" }}>
          {s.attached && ws.coverage === "complete" && (
            <button className="btn-s" style={{ minHeight: 44, minWidth: 44 }}
              aria-pressed={contact.selected === s} onClick={() => contact.choose(s.session)}>
              {contact.selected === s ? "Selected for this visit" : "Use for this visit"}
            </button>
          )}
          {meta.Platform || "Recorded session"}
          {meta.Host ? ` · ${meta.Host}` : ""}
          {ws.coverage !== "complete" ? " · questions unconfirmed" : ` · ${openCount} open question${openCount === 1 ? "" : "s"} asked here`}
          {s.latest?.url ? (
            <>
              {" · "}
              <Ext href={s.latest.url} className="l">
                checkpoint <ExtGlyph />
              </Ext>
            </>
          ) : null}
          {!linkable ? " · no web link: paste into Orca to resume" : ""}
        </span>
        <span style={{ marginTop: 10, display: "flex", gap: 8 }} onClick={(e) => e.stopPropagation()}>
          {linkable ? (
            <Ext href={s.session} className="act">
              Open chat <ExtGlyph />
            </Ext>
          ) : (
            <button
              className="act sec"
              onClick={() => {
                navigator.clipboard?.writeText(s.session).then(
                  () => setCopied(true),
                  () => undefined,
                );
              }}
            >
              {copied ? "Copied" : "Copy resume link"}
            </button>
          )}
        </span>
      </span>
    </div>
  );
}
