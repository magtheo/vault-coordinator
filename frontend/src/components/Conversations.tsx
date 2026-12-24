import { useEffect } from "react";
import {
  useWs,
  fmtTime,
  initialsOf,

} from "../ws-data";
import { BackChevronIcon, ExtGlyph } from "../icons";
import { useRouter, Ext } from "../router";
import { ConversationRow } from "./WorkstreamsList";
import { saveScroll, restoreScroll } from "../uiState";
import { useContact } from "../ws-data";

/**
 * Conversations and people (cockpit-v0-design.md): each recorded
 * conversation shown like a message thread — its last resume as the
 * preview, how many open questions were asked there, Open chat. A
 * detached conversation has no web link, so it shows Copy and "paste
 * into Orca to resume". These are recorded conversations, not presence.
 */

export function Conversations({ project }: { project: string }) {
  const ws = useWs();
  const { back, navigate } = useRouter();
  const { choose } = useContact(ws);
  useEffect(() => {
    restoreScroll("conversations-" + project);
    return () => saveScroll("conversations-" + project);
  }, []);

  if (ws.coverage !== "complete") return (
    <div className="off">Conversations unconfirmed · {ws.coverage}
      <button className="btn-s" onClick={back}>Back</button>
    </div>
  );
  const checkedAt = ws.snap ? fmtTime(ws.snap.fetched_at) : "";

  return (
    <div className="ws-conversations">
      <button
        className="back"
        onClick={() => back()}
      >
        <BackChevronIcon /> {ws.title || project}
      </button>
      <h1 className="pt" style={{ fontSize: "1.1875rem" }}>Conversations and people</h1>
      <div className="page-sub">
        <span>{checkedAt ? `checked ${checkedAt}` : ""}</span>
      </div>

      <div className="sh">Attached · continue here</div>
      {ws.attached.length === 0 ? (
        <div className="card">
          <div className="row" style={{ minHeight: 48 }}>
            <span className="rm" style={{ margin: 0 }}>No attached conversations recorded.</span>
          </div>
        </div>
      ) : (
        <div className="card">
          {ws.attached.map((s) => (
            <ConversationRow
              key={s.session}
              s={s}
              onChoose={() => {
                choose(s.session);
                // the choice is addressable: the workspace route carries it
                navigate(`/workstreams/${encodeURIComponent(project)}?conversation=${encodeURIComponent(s.session)}`);
              }}
            />
          ))}
        </div>
      )}

      {ws.detached.length > 0 && (
        <>
          <div className="sh">Earlier · detached</div>
          <div className="card">
            {ws.detached.map((s) => (
              <ConversationRow key={s.session} s={s} />
            ))}
          </div>
        </>
      )}

      <div className="sh">Collaborators</div>
      <div className="card">
        {ws.answered.length >= 0 && (ws.snap?.projection as Record<string, unknown>) ? null : null}
        {(ws.snap?.projection as Record<string, unknown> | undefined)?.collaborators &&
        Array.isArray((ws.snap!.projection as Record<string, unknown>).collaborators) &&
        ((ws.snap!.projection as Record<string, unknown>).collaborators as unknown[]).length > 0 ? (
          ((ws.snap!.projection as Record<string, unknown>).collaborators as Array<
            Record<string, unknown>
          >).map((c, i) => {
            const name = typeof c.name === "string" ? c.name : "collaborator";
            const url = typeof c.url === "string" ? c.url : "";
            const purpose = typeof c.purpose === "string" ? c.purpose : "";
            return (
              <div className="row" key={i} style={{ minHeight: 48 }}>
                <span className="av round" style={{ width: 32, height: 32, fontSize: "0.75rem" }}>
                  {initialsOf(name)}
                </span>
                <span className="main">
                  <span className="rt" style={{ fontWeight: 500 }}>
                    {url ? (
                      <Ext href={url} className="l">
                        {name}
                      </Ext>
                    ) : (
                      name
                    )}
                  </span>
                  {purpose && <span className="rm">{purpose}</span>}
                </span>
              </div>
            );
          })
        ) : (
          <div className="row" style={{ minHeight: 48 }}>
            <span className="rm" style={{ margin: 0 }}>None recorded.</span>
          </div>
        )}
      </div>

      <p className="muted" style={{ padding: "10px 0 0", margin: 0 }}>
        These are recorded conversations, not presence. Nothing here claims an
        agent is online or working.
      </p>
      {ws.issueUrl && <Ext href={ws.issueUrl} className="l">Workstream record <ExtGlyph /></Ext>}
      <p className="muted" style={{ margin: "8px 0 0" }}>
        <button
          className="back"
          onClick={() => navigate(`/workstreams/${encodeURIComponent(project)}`)}
        >
          Open the workspace
        </button>
      </p>
    </div>
  );
}
