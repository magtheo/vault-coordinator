import { useEffect, useState } from "react";
import { useWs, CHECKPOINT_LINK, initialsOf, isHttp, copyText, type Ask } from "../ws-data";
import { useRouter, Ext } from "../router";
import { AskRow } from "./WorkstreamsList";
import { TodaySchedule } from "./TodaySchedule";
import { loadUi, saveUi } from "../uiState";
import { ExtGlyph } from "../icons";

/**
 * Today as the attention inbox (cockpit-v0-design.md): above the fold
 * only what needs you — the open questions, the engineering-decisions
 * line (unknown coverage is never hidden) and the single most useful
 * Continue. Below, Observations and Personal collapse to one row each
 * and expand in place (Personal sits in its own column on desktop).
 */

function useIsDesktop(): boolean {
  const [is, setIs] = useState(() => window.matchMedia("(min-width: 900px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const on = () => setIs(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return is;
}

export function TodayView() {
  const ws = useWs();
  const { navigate } = useRouter();
  const isDesktop = useIsDesktop();
  const [personalOpen, setPersonalOpen] = useState(
    () => loadUi<{ open?: boolean }>("today-personal", {}).open ?? false,
  );
  const [obsOpen, setObsOpen] = useState(
    () => loadUi<{ open?: boolean }>("today-obs", {}).open ?? false,
  );

  const checkedAt = ws.snap ? fmtTimeOf(ws.snap.fetched_at) : "";
  const queue = ws.snap?.engineering_queue;
  const queueDown = !queue || queue.coverage === "unavailable" || queue.coverage === "";
  const warnings = (ws.snap?.projection.warnings ?? []) as Array<{ id?: number; url?: string; message: string }>;
  const best = ws.latestResume;
  const bestMeta = best
    ? (ws.sessionBy(best.locator)?.metadata ?? {}) as Record<string, string>
    : {};

  function flip(
    cur: boolean,
    set: (v: boolean) => void,
    key: string,
  ): boolean {
    saveUi(key, { open: !cur });
    set(!cur);
    return !cur;
  }

  const personal = (
    <div className="personal-body">
      <TodaySchedule onSelectTask={() => undefined} onToast={() => undefined} />
    </div>
  );

  return (
    <div className="today-view">
      <h1 className="pt">Today</h1>
      <div className="page-sub">
        <span>{checkedAt ? `checked ${checkedAt}` : ws.coverage === "unavailable" ? "coverage unavailable" : ""}</span>
        <button className="btn-s" onClick={ws.refresh} aria-label="Refresh today">
          ↻ Refresh
        </button>
      </div>

      <div className="today-cols">
        <div className="today-main">
          <div className="card">
            <div className="panel-head">
              <span>Needs you</span>
              <span>
                {ws.coverage === "complete" || ws.coverage === "partial"
                  ? `${ws.asks.length} question${ws.asks.length === 1 ? "" : "s"} · decisions ${queueDown ? "unknown" : "checked"}`
                  : "questions unknown"}
              </span>
            </div>
            {ws.coverage !== "complete" && ws.coverage !== "partial" ? (
              <div className="row" style={{ minHeight: 48 }}>
                <span className="main">
                  <span className="rm" style={{ margin: 0, color: "var(--text)" }}>
                    The workstream source is unavailable — questions unknown,
                    not zero.
                    {ws.failedMessage ? ` (${ws.failedMessage})` : ""}
                  </span>
                </span>
              </div>
            ) : ws.asks.length === 0 ? (
              <div className="row" style={{ minHeight: 48 }}>
                <span className="main">
                  <span className="rm" style={{ margin: 0 }}>
                    No open questions in the checked sources
                    {checkedAt ? ` — checked ${checkedAt}` : ""}.
                  </span>
                </span>
              </div>
            ) : (
              ws.asks.map((a: Ask) => (
                <AskRow
                  key={String(a.url ?? a.id ?? a.text)}
                  ask={a}
                  project={ws.project}
                  onOpen={() => (a.id != null ? navigate(`/today/ask/${a.id!}`) : undefined)}
                />
              ))
            )}
            <div className="row" style={{ minHeight: 48 }}>
              <span className="k dec">◆</span>
              <span className="main">
                <span className="rm" style={{ margin: 0, color: "var(--text)" }}>
                  Engineering decisions:{" "}
                  {queueDown
                    ? "lead queue not connected, so the count is unknown"
                    : `checked via the lead queue`}
                </span>
              </span>
              <Ext href={queue?.link || CHECKPOINT_LINK} className="act sec">
                {queueDown ? "Checkpoint" : "Open lead checkpoint"} <ExtGlyph />
              </Ext>
            </div>
          </div>

          {best && (
            <>
              <div className="sh" style={{ margin: "12px 0 0" }}>Continue</div>
              <div className="card">
                <div className="wsrow" style={{ cursor: "default" }}>
                  <span className="av">{initialsOf(ws.title || ws.project)}</span>
                  <span className="main" style={{ flex: 1, minWidth: 0 }}>
                    <span className="wst">
                      <b>{ws.title || ws.project}</b>
                      {best.latest.createdAt ? <span>{best.latest.createdAt.slice(0, 10)}</span> : null}
                    </span>
                    <span className="prev" style={{ display: "block" }}>
                      {best.latest.resume!.slice(0, 160)}
                    </span>
                    <span className="rm" style={{ display: "block" }}>
                      {ws.convName(best.locator)} · {bestMeta.Platform || "recorded session"}
                    </span>
                    <span style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {isHttp(best.locator) ? (
                        <Ext href={best.locator} className="act">
                          Open chat <ExtGlyph />
                        </Ext>
                      ) : (
                        <button
                          className="act sec"
                          onClick={() => copyText(best.locator, () => undefined)}
                        >
                          Copy resume link
                        </button>
                      )}
                      <button
                        className="act sec"
                        onClick={() => navigate(`/workstreams/${encodeURIComponent(ws.project)}`)}
                      >
                        Workspace
                      </button>
                    </span>
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="card" style={{ marginTop: 12 }}>
            <details
              className="sec"
              open={obsOpen}
              onToggle={(e) => {
                const now = (e.target as HTMLDetailsElement).open;
                if (now !== obsOpen) flip(obsOpen, setObsOpen, "today-obs");
              }}
            >
              <summary className="summary-row">
                <span>
                  <span className="k obs" style={{ width: 16, height: 16, fontSize: "0.5625rem", marginRight: 6 }}>
                    ○
                  </span>
                  Observations
                </span>
                <span className="cv">
                  {warnings.length} record warning{warnings.length === 1 ? "" : "s"} ·{" "}
                  {queueDown ? "lead queue not connected" : "lead queue checked"} ›
                </span>
              </summary>
              <div style={{ padding: "0 12px 12px" }}>
                {warnings.length === 0 && !queueDown ? (
                  <p className="muted" style={{ margin: "8px 0" }}>
                    No record warnings.
                  </p>
                ) : null}
                {warnings.slice(0, 10).map((w, i) => (
                  <p className="muted" key={w.id ?? i} style={{ margin: "6px 0" }}>
                    {w.message}
                    {w.url ? (
                      <>
                        {" · "}
                        <Ext href={w.url} className="l">
                          source <ExtGlyph />
                        </Ext>
                      </>
                    ) : null}
                  </p>
                ))}
                {queueDown && (
                  <p className="muted" style={{ margin: "6px 0" }}>
                    Lead queue not connected — engineering decisions unknown.{" "}
                    <Ext href={queue?.link || CHECKPOINT_LINK} className="l">
                      checkpoint <ExtGlyph />
                    </Ext>
                  </p>
                )}
              </div>
            </details>
          </div>
        </div>

        <div className="today-personal">
          <div className="sh" style={{ marginTop: 12 }}>
            Personal <span className="muted" style={{ textTransform: "none", letterSpacing: 0 }}>· existing, unchanged</span>
          </div>
          <div className="card">
            <details
              className="personal-details"
              open={isDesktop || personalOpen}
              onToggle={(e) => {
                const now = (e.target as HTMLDetailsElement).open;
                if (!isDesktop && now !== personalOpen)
                  flip(personalOpen, setPersonalOpen, "today-personal");
              }}
            >
              <summary>
                <span>Schedule and due tasks</span>
                <span className="cv">{isDesktop ? "" : personalOpen ? "collapse" : "expand ›"}</span>
              </summary>
              <div style={{ padding: "0 12px 12px" }}>{personal}</div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

function fmtTimeOf(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
