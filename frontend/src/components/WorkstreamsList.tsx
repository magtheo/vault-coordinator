import { useState } from "react";
import {
  useWs,
  fmtTime,
  fmtAge,
  fmtDate,
  initialsOf,
  isHttp,
  CHECKPOINT_LINK,
  REGISTER_LINK,
  type Ask,
  type SessionRec,
} from "../ws-data";
import { useRouter, Ext } from "../router";
import { ExtGlyph, RefreshIcon, SearchIcon, ChevronIcon } from "../icons";
import { loadUi, saveUi } from "../uiState";

/**
 * The Workstreams list (cockpit-v0-design.md): reads like a conversation
 * list. One row per collaboration — code avatar, name, latest next step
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

export function WorkstreamsList({ compact }: { compact?: boolean }) {
  const ws = useWs();
  const { navigate } = useRouter();
  const [st, setSt] = useState<ListState>(() => loadUi<ListState>(LIST_KEY, FALLBACK));

  function update(patch: Partial<ListState>) {
    setSt((cur) => {
      const next = { ...cur, ...patch };
      saveUi(LIST_KEY, next as unknown as Record<string, unknown>);
      return next;
    });
  }

  const canContinue = Boolean(ws.latestResume);
  const askCount = ws.coverage === "unavailable" ? 0 : ws.asks.length;
  const visible = rowMatches(st, ws.title || ws.project, ws.status, askCount, canContinue);

  const checkedAt = ws.snap ? fmtTime(ws.snap.fetched_at) : "";
  const dateLabel = ws.latestResume?.latest.createdAt
    ? fmtDate(ws.latestResume.latest.createdAt)
    : "";

  const listBody = (
    <>
      {!compact && <button className="back ws-list-back" onClick={() => navigate("/today")}>‹ Today</button>}
      <h1 className="pt">Workstreams</h1>
      <div className="page-sub">
        <span>
          {ws.coverage === "unavailable"
            ? "coverage unavailable"
            : checkedAt
              ? `checked ${checkedAt}`
              : ""}
        </span>
        <button className="btn-s" onClick={ws.refresh} aria-label="Refresh workstreams">
          <RefreshIcon /> Refresh
        </button>
      </div>

      {ws.error ? (
        <div className="card">
          <div className="row" style={{ minHeight: 48 }}>
            <div className="main">
              <div className="rt">Workstreams read failed</div>
              <div className="rm">{ws.error}</div>
            </div>
          </div>
        </div>
      ) : ws.loading && !ws.snap ? (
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
              Can continue
            </button>
            <button
              className={`chip${st.status ? " on" : ""}`}
              onClick={() => update({ status: st.status ? "" : ws.status })}
            >
              Status {ws.status ? `· ${st.status || "any"}` : ""}
            </button>
          </div>

          {visible ? (
            <div className="card">
              <button
                className="wsrow"
                onClick={() => navigate(`/workstreams/${encodeURIComponent(ws.project)}`)}
              >
                <span className="av">{initialsOf(ws.title || ws.project)}</span>
                <span className="main" style={{ flex: 1, minWidth: 0 }}>
                  <span className="wst">
                    <b>{ws.title || ws.project}</b>
                    {dateLabel && <span>{dateLabel}</span>}
                  </span>
                  <span className="prev" style={{ display: "block" }}>
                    {ws.latestResume ? (
                      <>
                        <em>Next:</em> {ws.latestResume.latest.resume!.slice(0, 140)}
                      </>
                    ) : (
                      "No accepted checkpoint yet."
                    )}
                  </span>
                  <span className="badges">
                    {ws.coverage === "unavailable" ? null : ws.asks.length > 0 ? (
                      <span className="qb">? {ws.asks.length} for you</span>
                    ) : null}
                    {ws.status && <span className="pill">{ws.status}</span>}
                    <span className="muted">{ws.attached.length} conversation{ws.attached.length === 1 ? "" : "s"}</span>
                  </span>
                </span>
                <span className="chev">
                  <ChevronIcon />
                </span>
              </button>
            </div>
          ) : (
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

          <div className="card" style={{ marginTop: 12 }}>
            <div className="summary-row">
              <span className="muted">Start a new workstream</span>
              <Ext href={REGISTER_LINK} className="cv summary-cv">
                How to register <ExtGlyph />
              </Ext>
            </div>
          </div>

          {ws.coverage === "unavailable" && (
            <div className="off">
              The workstream source is unavailable — questions unknown, not zero.{" "}
              <Ext href={CHECKPOINT_LINK} className="l">
                Lead checkpoint <ExtGlyph />
              </Ext>
            </div>
          )}
          <p className="muted" style={{ padding: "8px 0 0", margin: 0 }}>
            One row per collaboration: what it is, the next step, how many
            questions wait for you. v0 reads one registered workstream; the
            list keeps this shape when there are more.
          </p>
        </>
      )}
    </>
  );

  if (compact) return <div className="ws-list-pane">{listBody}</div>;
  return <section className="ws-list-page">{listBody}</section>;
}

export function AskRow({ ask, project, onOpen }: { ask: Ask; project: string; onOpen: () => void }) {
  const ws = useWs();
  const conv = ask.session ? ws.convName(ask.session) : "";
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
}: {
  s: SessionRec;
}) {
  const ws = useWs();
  const meta = (s.metadata ?? {}) as Record<string, string>;
  const name = ws.convName(s.session);
  const openCount = ws.asksIn(s.session).length;
  const resume = s.latest?.resume;
  const linkable = isHttp(s.session);
  const [copied, setCopied] = useState(false);

  return (
    <div className="wsrow" style={{ cursor: "default" }}>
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
          {meta.Platform || "Recorded session"}
          {meta.Host ? ` · ${meta.Host}` : ""}
          {` · ${openCount} open question${openCount === 1 ? "" : "s"} asked here`}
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
        <span style={{ marginTop: 10, display: "flex", gap: 8 }}>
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
