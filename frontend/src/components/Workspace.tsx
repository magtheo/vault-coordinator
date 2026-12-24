import { ExtGlyph, ChevronIcon, BackChevronIcon } from "../icons";
import {
  useWs,
  fmtTime,
  fmtAge,
  absTime,
  initialsOf,
  isHttp,
  copyText,
  CHECKPOINT_LINK,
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
  const [open, setOpen] = useState(() => loadUi<{ [k: string]: boolean }>(SEC_KEY, {})[id] ?? false);
  return (
    <details
      className="sec"
      open={open}
      onToggle={(e) => {
        const now = (e.target as HTMLDetailsElement).open;
        if (now !== open) {
          setOpen(now);
          saveUi(SEC_KEY, { [id]: now });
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
    restoreScroll("workspace");
    return () => saveScroll("workspace");
  }, []);

  const issue = ws.issueUrl ? /issues\/(\d+)/.exec(ws.issueUrl)?.[1] : undefined;
  const conv = ws.latestResume;
  const convLinkable = conv ? isHttp(conv.locator) : false;
  const openInConv = conv ? ws.asksIn(conv.locator).length : 0;
  const checkedAt = ws.snap ? fmtTime(ws.snap.fetched_at) : "";
  const queue = ws.snap?.engineering_queue;

  const detachedCount = ws.detached.length;
  const datedRecords = ws.attached.filter((s) => s.latest?.decisions || s.latest?.findings).length;

  function saveScrollAndGo(fn: () => void): void {
    saveScroll("workspace");
    fn();
  }

  const hero = conv ? (
    <div className="hero">
      <div className="lbl">Next unresolved thought</div>
      <div className="thought">{conv.latest.resume}</div>
      <div className="rm">
        latest checkpoint · {conv.latest.createdAt ? absTime(conv.latest.createdAt) : "date unknown"}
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
          <span className="cname" style={{ display: "block" }}>{ws.convName(conv.locator)}</span>
          <span className="rm" style={{ margin: 0 }}>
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
  ) : ws.coverage === "unavailable" ? (
    <div className="off">
      The source is unavailable — the next unresolved thought is unknown, not
      zero.{" "}
      <Ext href={CHECKPOINT_LINK} className="l">
        Lead checkpoint <ExtGlyph />
      </Ext>
    </div>
  ) : (
    <div className="off">No accepted checkpoint recorded yet.</div>
  );

  return (
    <div className="ws-workspace">
      <button className="back ws-list-back" onClick={back}>
        <BackChevronIcon /> Workstreams
      </button>
      <div className="code">
        {(ws.title || project).toUpperCase()} {issue ? `· #${issue}` : ""}
        {ws.status ? (
          <span className="pill" style={{ marginLeft: 6 }}>
            {ws.status}
          </span>
        ) : null}
      </div>
      <h1 className="pt" style={{ padding: "2px 0" }}>{ws.title || project}</h1>
      <div style={{ fontSize: "0.90625rem", marginTop: 2 }}>
        <span className="lbl" style={{ marginRight: 6 }}>
          Intention
        </span>
        {ws.intention || "Intention not recorded."}
      </div>

      <div style={{ height: 12 }} />
      {hero}

      <div className="sh">
        Needs you ·{" "}
        {ws.coverage === "complete" || ws.coverage === "partial"
          ? `${ws.asks.length} question${ws.asks.length === 1 ? "" : "s"}`
          : "unknown"}
      </div>
      {ws.coverage !== "complete" && ws.coverage !== "partial" ? (
        <div className="card">
          <div className="row" style={{ minHeight: 48 }}>
            <span className="k dec">◆</span>
            <span className="main">
              <span className="rm" style={{ margin: 0, color: "var(--text)" }}>
                Engineering decisions: not connected, unknown
              </span>
            </span>
            <Ext href={asTextQueue(queue?.link)} className="act sec">
              Checkpoint <ExtGlyph />
            </Ext>
          </div>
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
                  ? saveScrollAndGo(() => navigate(`/today/ask/${a.id!}`))
                  : undefined
              }
            />
          ))}
        </div>
      )}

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
            <p style={{ margin: "8px 0" }}>
              <Ext href={CHECKPOINT_LINK} className="l">
                Engineering checkpoint <ExtGlyph />
              </Ext>{" "}
              <span className="muted">(owner-maintained plan)</span>
            </p>
            {ws.issueUrl ? (
              <p style={{ margin: "8px 0" }}>
                <Ext href={ws.issueUrl} className="l">
                  Workstream issue {issue ? `#${issue}` : ""} <ExtGlyph />
                </Ext>
              </p>
            ) : null}
            {ws.attached.map((s: SessionRec) =>
              s.latest?.decisions ? (
                <div className="blk" key={s.session} style={{ marginTop: 8 }}>
                  <b>Recorded:</b> {s.latest.decisions}
                  <div className="rm">
                    {s.latest.createdAt ? absTime(s.latest.createdAt) : ""} ·{" "}
                    <span className="muted">dated record, not a live verdict</span>
                  </div>
                </div>
              ) : null,
            )}
            {datedRecords === 0 && (
              <p className="muted" style={{ margin: "8px 0 0" }}>
                The checkpoints carry no issue or PR links; that empty state is
                shown as it is.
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
              <Ext href={asTextQueue(queue?.link) || CHECKPOINT_LINK} className="l">
                checkpoint <ExtGlyph />
              </Ext>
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
