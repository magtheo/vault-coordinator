import { useEffect, useState } from "react";
import { usePortfolio, asText } from "../ws-data";
import { useRouter, Ext } from "../router";
import { AskRow } from "./WorkstreamsList";
import { TodaySchedule } from "./TodaySchedule";
import { loadUi, saveUi } from "../uiState";
import { ExtGlyph } from "../icons";

/**
 * Today as the attention inbox (cockpit-v0-design.md): above the fold
 * only what needs you — the open questions, the engineering-decisions
 * line (unknown coverage is never hidden) and partial coverage. Below, Observations and Personal collapse to one row each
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
  const all = usePortfolio();
  const { navigate } = useRouter();
  const isDesktop = useIsDesktop();
  const [personalOpen, setPersonalOpen] = useState(
    () => loadUi<{ open?: boolean }>("today-personal", {}).open ?? false,
  );
  const [obsOpen, setObsOpen] = useState(
    () => loadUi<{ open?: boolean }>("today-obs", {}).open ?? false,
  );

  const complete = all.filter(ws => ws.coverage === "complete");
  const gaps = all.filter(ws => ws.coverage !== "complete");
  const count = complete.reduce((n, ws) => n + ws.asks.length, 0);
  const checkedAt = all.length === 1 && all[0].snap ? fmtTimeOf(all[0].snap.fetched_at) : "";
  const warnings = all.flatMap(ws => (ws.snap?.projection.warnings ?? []).map(w => ({ ...w, project: ws.project })));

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
        <span>{checkedAt ? `checked ${checkedAt}` : gaps.length ? "Coverage incomplete" : "Workstreams checked"}</span>
        <button
          className="btn-s"
          onClick={() => saveUi("vc-home", { mode: "today" })}
          title="Make Today the screen the app opens on"
        >
          Set as home
        </button>
        <button className="btn-s" onClick={all[0]?.refresh ?? (() => undefined)} aria-label="Refresh today">
          ↻ Refresh
        </button>
      </div>

      <div className="today-cols">
        <div className="today-main">
          <div className="card">
            <div className="panel-head">
              <span>Needs you</span>
              <span>
                {gaps.length ? "Coverage incomplete" : `${count} question${count === 1 ? "" : "s"}`}
              </span>
            </div>
            {gaps.map(ws => (
              <button key={ws.project} className="wsrow" onClick={() => navigate(`/workstreams/${ws.project}`)}>
                {ws.project} · {ws.loading ? "Checking…" : "questions unknown"}
                {ws.failedMessage && ` (${ws.failedMessage})`}
                {ws.coverage === "partial" && " · inspect partial records"}
              </button>
            ))}
            {!gaps.length && !count && <p className="row">No open questions in the checked sources</p>}
            {complete.map(ws => ws.asks.map(a => (
              <AskRow key={`${ws.project}:${a.id ?? a.url}`} ask={a} project={ws.project}
                onOpen={() => navigate(a.id == null ? `/workstreams/${ws.project}` : `/workstreams/${ws.project}/ask/${a.id}`)} />
            )))}
            {complete.some(ws => ws.snap?.engineering_queue?.link) ? (
              complete.filter(ws => ws.snap?.engineering_queue?.link).map(ws => (
                <div className="row" key={ws.project}>
                  <span className="main">
                    {asText(ws.snap?.engineering_queue?.text) || "Engineering checkpoint"}
                    <span className="rm" style={{ display: "block" }}>{ws.project}</span>
                  </span>
                  <Ext href={ws.snap!.engineering_queue!.link} className="act sec">
                    Checkpoint <ExtGlyph />
                  </Ext>
                </div>
              ))
            ) : (
              <div className="row">
                <span className="main">Engineering decisions · lead queue not connected, so the count is unknown</span>
              </div>
            )}
          </div>
          {warnings.length > 0 && <div className="card" style={{ marginTop: 12 }}>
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
                  {warnings.length} record warning{warnings.length === 1 ? "" : "s"} ›
                </span>
              </summary>
              <div style={{ padding: "0 12px 12px" }}>
                {warnings.slice(0, 10).map((w, i) => (
                  <p className="muted" key={`${w.project}:${w.id ?? i}`} style={{ margin: "6px 0" }}>
                    {w.project} · {w.message}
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
              </div>
            </details>
          </div>}
        </div>

        <div className="today-personal">
          <div className="sh" style={{ marginTop: 12 }}>
            Personal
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
