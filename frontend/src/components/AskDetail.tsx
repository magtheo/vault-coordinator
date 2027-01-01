import { useWs, absTime, fmtAge, fmtTime, initialsOf, isHttp, copyText } from "../ws-data";
import { BackChevronIcon, ExtGlyph } from "../icons";
import { useRouter, Ext } from "../router";
import { AskRow } from "./WorkstreamsList";
import { loadUi, saveUi } from "../uiState";

/**
 * The question detail, conversation first (cockpit-v0-design.md): the
 * collaboration and conversation card, who asked and when, the wording
 * as a message in that thread, the state, where the conversation
 * stands, the other questions waiting there, the earlier answer, then
 * the two routes (Open conversation ↗ / Answer on GitHub ↗) and Record
 * details last (collapsed on phone). Viewing never dismisses anything.
 */

export function AskDetail({ id }: { id: number }) {
  const ws = useWs();
  const { back, navigate } = useRouter();
  const ask = ws.asks.find((a) => a.id === id);

  if (ws.error) {
    return (
      <div>
        <button className="back" onClick={back}>
          <BackChevronIcon /> Back
        </button>
        <div className="off">
          The source cannot be read right ({ws.error}). The question stays
          open; nothing was dismissed.
        </div>
      </div>
    );
  }

  if (!ws.snap) {
    return <p className="muted">Loading question…</p>;
  }

  if (!ask) {
    return (
      <div>
        <button className="back" onClick={back}>
          <BackChevronIcon /> Back
        </button>
        <div className="off">
          {ws.coverage === "unavailable"
            ? "The source is unavailable, so this question cannot be shown — it stays open in the record."
            : "This question is no longer in the open set. It may have been answered in the record since the last read."}{" "}
          <Ext href="https://github.com/magtheo/workstreams/issues/12" className="l">
            Open the workstream record <ExtGlyph />
          </Ext>
        </div>
      </div>
    );
  }

  const loc = ask.session ?? "";
  const sess = loc ? ws.sessionBy(loc) : undefined;
  const convName = loc ? ws.convName(loc) : "";
  const platform = loc ? ws.convPlatform(loc) : "";
  const latest = sess?.latest ?? null;
  const others = ws.asksIn(loc).filter((a) => a.id !== ask.id);
  const earlier = ws.answeredIn(loc);
  const linkable = isHttp(loc);
  const checkedAt = fmtTime(ws.snap.fetched_at);
  const issue = /issues\/(\d+)/.exec(ws.issueUrl)?.[1];

  return (
    <div className="ask-detail">
      <button className="back" onClick={back}>
        <BackChevronIcon /> Back
      </button>

      <div className="from">
        <span className="av">{initialsOf(ws.title || ws.project)}</span>
        <span className="main">
          <span className="lbl">From your collaboration</span>
          <span style={{ fontWeight: 650, display: "block" }}>{ws.title || ws.project}</span>
          <span className="rm" style={{ margin: 0 }}>
            in conversation <b>{convName || "recorded session"}</b>
            {platform ? ` · ${platform}` : ""}
            {sess?.attached ? "" : " · earlier"}
          </span>
        </span>
      </div>

      <div className="muted" style={{ margin: "14px 0 6px" }}>
        <b style={{ color: "var(--text)" }}>{ask.author || "Ask record"}</b> asked
        {ask.createdAt ? ` · ${absTime(ask.createdAt)}` : ""}
        {ask.createdAt ? ` · ${fmtAge(ask.createdAt)} ago` : ""}
      </div>

      <div className="msg">{ask.text}</div>

      <div className="state-line">
        <span className="open">Open</span> · no answer recorded ·{" "}
        {checkedAt ? `checked ${checkedAt}` : "coverage " + ws.coverage}
      </div>

      <div className="cta">
        {linkable ? (
          <Ext href={loc} className="bigbtn sec">
            Open conversation <ExtGlyph />
          </Ext>
        ) : (
          <button
            className="bigbtn sec"
            onClick={() => copyText(loc, () => undefined)}
            title="No web link — copies the locator to paste into Orca"
          >
            Copy conversation locator
          </button>
        )}
        <Ext href={ask.url} className="bigbtn">
          Answer on GitHub <ExtGlyph />
        </Ext>
      </div>
      <p className="muted" style={{ margin: "12px 0 0" }}>
        Viewing never dismisses this. On return the source is re-read; it
        clears when an answer is recorded in the workstream issue.
      </p>

      {latest?.resume && (
        <>
          <div className="sh">Where the conversation stands</div>
          <div className="blk">
            {latest.resume}
            {latest.decisions ? (
              <div className="rm">
                <b>Recorded:</b> {latest.decisions}
              </div>
            ) : null}
            <div className="rm">
              {latest.createdAt ? `checkpoint ${absTime(latest.createdAt)}` : "checkpoint date unknown"}
              {latest.url ? (
                <>
                  {" · "}
                  <Ext href={latest.url} className="l">
                    source <ExtGlyph />
                  </Ext>
                </>
              ) : null}
            </div>
          </div>
        </>
      )}

      {others.length > 0 && (
        <>
          <div className="sh">Also waiting in this conversation</div>
          <div className="card">
            {others.map((a) => (
              <AskRow
                key={String(a.url ?? a.id)}
                ask={a}
                project={ws.project}
                onOpen={() => (a.id != null ? navigate(`/today/ask/${a.id!}`) : undefined)}
              />
            ))}
          </div>
        </>
      )}

      {earlier.length > 0 && (
        <>
          <div className="sh">Earlier answer here</div>
          {earlier.map((q) =>
            (q.answers ?? []).map((ans) => (
              <div className="blk" key={String(ans.url ?? ans.id)} style={{ marginBottom: 8 }}>
                {ans.decisions || "Answer recorded in the workstream issue."}
                <div className="rm">
                  {ans.createdAt ? `${absTime(ans.createdAt)} · ` : ""}
                  {ans.author || ""}{" "}
                  {ans.url ? (
                    <Ext href={ans.url} className="l">
                      <ExtGlyph />
                    </Ext>
                  ) : null}
                </div>
              </div>
            )),
          )}
        </>
      )}

      <details
        className="rec"
        open={loadUi<{ recOpen?: boolean }>("ask-detail", {}).recOpen ?? false}
        onToggle={(e) =>
          saveUi("ask-detail", { recOpen: (e.target as HTMLDetailsElement).open })
        }
      >
        <summary>
          Record details{ask.id != null ? ` · #${issue ?? ""} comment ${ask.id}` : ""} ›
        </summary>
        <div className="rec-body">
          <dl className="rec-dl">
            <dt>Project</dt>
            <dd>{ws.title || ws.project}</dd>
            <dt>Comment</dt>
            <dd>
              <Ext href={ask.url} className="l">
                {ask.url.replace(/^https?:\/\/github\.com\//, "")} <ExtGlyph />
              </Ext>
            </dd>
            <dt>Options / recommendation</dt>
            <dd className="muted">not supplied by this source</dd>
          </dl>
        </div>
      </details>
    </div>
  );
}
