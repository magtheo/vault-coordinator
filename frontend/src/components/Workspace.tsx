import { ExtGlyph, ChevronIcon, BackChevronIcon } from "../icons";
import {
  useWs,
  fmtTime,
  fmtAge,
  absTime,
  initialsOf,
  isHttp,
  copyText,
  useContact,
  type Ask,
  type SessionRec,
} from "../ws-data";
import { useEffect, useState } from "react";
import { useRouter, Ext } from "../router";
import { AskRow } from "./WorkstreamsList";
import { loadUi, saveUi, saveScroll, restoreScroll } from "../uiState";

/**
 * The collaboration workspace (cockpit-v0-design.md): opens on what's
 * next — the intention, the next unresolved thought with its checkpoint,
 * the conversation it lives in and Continue in this conversation ↗.
 * Needs you comes first below that; Conversations and people, Linked
 * work and outcomes and Source health are summary rows that expand in
 * place (Conversations is a page of its own on phone, the expanded pane
 * next to the list on desktop via the route).
 */

const SEC_KEY = "ws-workspace";

function SummarySection({
  id,
  label,
  value,
  children,
  onJump,
}: {
  id: string;
  label: string;
  value: string;
  children: React.ReactNode;
  onJump?: () => void;
}) {
  const sectionKey = SEC_KEY + "-" + useWs().project;
  const [open, setOpen] = useState(() => loadUi<{ [k: string]: boolean }>(sectionKey, {})[id] ?? false);
  return (
    <details
      className="sec"
      open={open}
      onToggle={(e) => {
        const now = (e.target as HTMLDetailsElement).open;
        if (now !== open) {
          setOpen(now);
          saveUi(sectionKey, { [id]: now });
        }
      }}
    >
      <summary className="summary-row">
        <span>{label}</span>
        <span className="cv">
          {value}
          {onJump ? " ›" : ` ›`}
        </span>
      </summary>
      {onJump ? (
        <button className="row" onClick={onJump}>
          <span className="main">
            <span className="rm" style={{ margin: 0, color: "var(--accent)" }}>
              Open the conversations page
            </span>
          </span>
          <span className="chev">
            <ChevronIcon />
          </span>
        </button>
      ) : (
        children
      )}
    </details>
  );
}

export function Workspace({ project }: { project: string }) {
  const ws = useWs();
  const { navigate, back } = useRouter();
  const [copied, setCopied] = useState(false);

  // Scroll restoration on return (Back from a conversation or question);
  // the position is saved when the workspace unmounts.
  useEffect(() => {
    restoreScroll("workspace-" + project);
    return () => saveScroll("workspace-" + project);
  }, []);

  const issue = ws.issueUrl ? /issues\/(\d+)/.exec(ws.issueUrl)?.[1] : undefined;
  const { selected, automatic, autoLabel, attachedCount } = useContact(ws);
  const conv = selected ? { locator: selected.session, latest: selected.latest ?? {} } : null;
  const convLinkable = conv ? isHttp(conv.locator) : false;
  const openInConv = conv ? ws.asksIn(conv.locator).length : 0;
  const checkedAt = ws.snap ? fmtTime(ws.snap.fetched_at) : "";
  const queue = ws.snap?.engineering_queue;

  const detachedCount = ws.detached.length;
  const datedRecords = ws.attached.filter((s) => s.latest?.decisions || s.latest?.findings).length;

  function saveScrollAndGo(fn: () => void): void {
    saveScroll("workspace-" + project);
    fn();
  }

  const hero = conv ? (
    <div className="hero">
      <div className="lbl">Recorded context · verify before acting</div>
      <div className="thought">{conv.latest.resume || "No checkpoint recorded yet."}</div>
      <div className="rm">
        recorded · {conv.latest.createdAt ? absTime(conv.latest.createdAt) : "date unknown"}
        {conv.latest.createdAt ? ` · ${fmtAge(conv.latest.createdAt)}` : ""}
        {conv.latest.url ? (
          <>
            {" · "}
            <Ext href={conv.latest.url} className="l">
              source <ExtGlyph />
            </Ext>
          </>
        ) : null}
      </div>
      <div className="convo">
        <span className="av round">{initialsOf(ws.convName(conv.locator))}</span>
        <span className="main">
          <span className="cname" style={{ display: "block" }}>
            {ws.convName(conv.locator)}
            {automatic && attachedCount > 1 && (
              <button
                className="btn-s"
                style={{ marginLeft: 8, minHeight: 32 }}
                onClick={() => navigate(`/workstreams/${encodeURIComponent(project)}/conversations`)}
              >
                Switch conversation ({attachedCount})
              </button>
            )}
          </span>
          <span className="rm" style={{ margin: 0 }}>
            {automatic && autoLabel ? `automatic · ${autoLabel} · ` : ""}
            {ws.convPlatform(conv.locator) || "Recorded session"} · attached conversation ·{" "}
            {openInConv} open question{openInConv === 1 ? "" : "s"} asked here
          </span>
        </span>
      </div>
      {convLinkable ? (
        <Ext href={conv.locator} className="bigbtn" style={{ marginTop: 10, width: "100%" }}>
          Continue in this conversation <ExtGlyph />
        </Ext>
      ) : (
        <button
          className="bigbtn sec"
          style={{ marginTop: 10, width: "100%" }}
          onClick={() => copyText(conv.locator, () => setCopied(true))}
        >
          {copied ? "Copied" : "Continue in this conversation — copy locator"}
        </button>
      )}
    </div>
  ) : ws.coverage !== "complete" ? (
    <div className="off">Coverage incomplete · verify the original record before continuing.</div>
  ) : ws.attached.length ? (
    <button className="bigbtn" onClick={() => navigate(`/workstreams/${project}/conversations`)}>
      Choose a conversation
    </button>
  ) : (
    <div className="off">No attached conversation recorded.</div>
  );

  return (
    <div className="ws-workspace">
      <button className="back ws-list-back" onClick={back}>
        <BackChevronIcon /> Workstreams
      </button>
      <div className="code">
        {issue ? `#${issue}` : ""}
        {ws.status ? ` · ${ws.status}` : ""}
      </div>
      <h1 className="pt" style={{ padding: "2px 0" }}>{ws.title || project}</h1>
      <div style={{ fontSize: "0.90625rem", marginTop: 2 }}>
        <span className="lbl" style={{ marginRight: 6 }}>
          Intention
        </span>
        {ws.intention || "Intention not recorded."}
      </div>

      <div style={{ height: 12 }} />

      <div className="sh">
        Needs you ·{" "}
        {ws.coverage === "complete"
          ? `${ws.asks.length} question${ws.asks.length === 1 ? "" : "s"}`
          : "unknown"}
      </div>
      {ws.coverage !== "complete" ? (
        <div className="off">
          Questions unconfirmed · {ws.coverage}
          {ws.issueUrl && <Ext href={ws.issueUrl} className="act sec">Inspect source <ExtGlyph /></Ext>}
          {ws.coverage === "partial" && ws.asks.map(a =>
            <p key={a.url}><Ext href={a.url} className="l">{a.text}</Ext> · status unknown</p>)}
        </div>
      ) : ws.asks.length === 0 ? (
        <div className="card">
          <div className="row" style={{ minHeight: 48 }}>
            <span className="main">
              <span className="rm" style={{ margin: 0 }}>
                No open questions in the checked sources
                {checkedAt ? ` — checked ${checkedAt}` : ""}.
              </span>
            </span>
          </div>
        </div>
      ) : (
        <div className="card">
          {ws.asks.map((a: Ask) => (
            <AskRow
              key={String(a.url ?? a.id ?? a.text)}
              ask={a}
              project={project}
              onOpen={() =>
                a.id != null
                  ? saveScrollAndGo(() => navigate(`/workstreams/${project}/ask/${a.id!}`))
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {hero}
      <div className="sh">More</div>
      <div className="card">
        <SummarySection
          id="conversations"
          label="Conversations and people"
          value={`${ws.attached.length} attached${detachedCount ? ` · ${detachedCount} earlier` : ""}`}
          onJump={() =>
            saveScrollAndGo(() =>
              navigate(`/workstreams/${encodeURIComponent(project)}/conversations`),
            )
          }
        >
          <span />
        </SummarySection>
        <SummarySection
          id="linked"
          label="Linked work and outcomes"
          value={`${datedRecords} dated record${datedRecords === 1 ? "" : "s"}`}
        >
          <div style={{ padding: "0 12px 12px" }}>
            {queue?.link && <p style={{ margin: "8px 0" }}>
              <Ext href={queue.link} className="l">
                Engineering checkpoint <ExtGlyph />
              </Ext>{" "}
              <span className="muted">(owner-maintained plan)</span>
            </p>}
            {ws.issueUrl ? (
              <p style={{ margin: "8px 0" }}>
                <Ext href={ws.issueUrl} className="l">
                  Workstream issue {issue ? `#${issue}` : ""} <ExtGlyph />
                </Ext>
              </p>
            ) : null}
            {ws.attached.map((s: SessionRec) =>
              s.latest?.decisions || s.latest?.findings ? (
                <div className="blk" key={s.session} style={{ marginTop: 8 }}>
                  <b>Recorded:</b> {s.latest.decisions} {s.latest.findings}
                  {s.latest.url && <Ext href={s.latest.url} className="l">Source <ExtGlyph /></Ext>}
                  <div className="rm">
                    {s.latest.createdAt ? absTime(s.latest.createdAt) : ""} ·{" "}
                    <span className="muted">dated record, not a live verdict</span>
                  </div>
                </div>
              ) : null,
            )}
            {datedRecords === 0 && (
              <p className="muted" style={{ margin: "8px 0 0" }}>
                No dated findings or decisions recorded.
              </p>
            )}
          </div>
        </SummarySection>
        <SummarySection
          id="health"
          label="Source health"
          value={
            ws.coverage === "unavailable"
              ? "source unavailable"
              : `#${issue ?? ""} read · ${(ws.snap?.projection.warnings ?? []).length} warnings`
          }
        >
          <div style={{ padding: "0 12px 12px" }}>
            <p className="muted" style={{ margin: "8px 0" }}>
              Read: {ws.snap?.projector.repo} · {ws.snap?.projector.path} @{" "}
              {String(ws.snap?.projector.commit ?? "").slice(0, 7)}
            </p>
            <p className="muted" style={{ margin: "8px 0" }}>
              Latest attempt: {ws.snap ? absTime(ws.snap.fetched_at) : "unknown"} ·
              coverage {ws.coverage}
              {ws.snap?.reason ? ` — ${ws.snap.reason}` : ""}
              {ws.coverage === "complete" ? "" : " · last success: unknown"}
            </p>
            <p className="muted" style={{ margin: "8px 0" }}>
              Lead queue:{" "}
              {queue?.coverage === "unavailable"
                ? "not connected"
                : asTextQueue(queue?.coverage) || "unknown"}{" "}
              ·{" "}
              {queue?.link && <Ext href={queue.link} className="l">
                checkpoint <ExtGlyph />
              </Ext>}
            </p>
            {(ws.snap?.projection.warnings ?? []).length > 0 && (
              <>
                <div className="sh">Record warnings</div>
                {(ws.snap?.projection.warnings ?? []).slice(0, 10).map((w: { id?: number; url?: string; message: string }, i: number) => (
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
              </>
            )}
          </div>
        </SummarySection>
      </div>
      <div style={{ height: 12 }} />
    </div>
  );
}

function asTextQueue(v: unknown): string {
  return typeof v === "string" ? v : "";
}
