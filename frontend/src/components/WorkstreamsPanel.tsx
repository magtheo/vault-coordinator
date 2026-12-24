import { useCallback, useEffect, useState } from "react";
import "../workstreams.css";
import type { WorkstreamsOverview } from "../types";

/**
 * Cockpit v0 (trial 11), UX round — implements the planned experience in
 * docs/agent-interface/experience.md (VC main f3730d17):
 *
 * - Today "Waiting for you" card: projected open asks as individual
 *   actionable rows (exact wording, who asked, primary action
 *   "Open request"), the coverage line with check time, the fallback
 *   "Queue coverage unavailable · Open lead checkpoint" only when the
 *   read coverage is unavailable, and never a zero for unread decisions.
 * - Workstreams list + detail: the six design-doc sections in order —
 *   Intention, Needs you, Continue, People and agents, Linked work and
 *   outcomes, Source health one level down (behind a Details expander,
 *   together with all warnings). Desktop shows list and detail side by
 *   side; phone shows list then detail with an explicit back path.
 * - Continue: the most recent accepted Resume per attached session as a
 *   one-click action (open the recorded chat, or copy the locator).
 * - Plain-language states: "Checked HH:MM", "Coverage incomplete · why"
 *   expandable; absolute timestamps with timezone alongside relative
 *   ages on detail.
 * - No charts, agent rosters or machine statistics above the first
 *   request; Today carries only this card.
 *
 * Everything is read-only: ordinary permitted links, copy locator,
 * user-initiated refresh. Viewing or copying never dismisses a request.
 * No backend changes; if a field were missing it would be escalated,
 * not invented — every field below exists in the P1-verified model.
 */

type Ask = {
  id?: number;
  url: string;
  text: string;
  author?: string | null;
  createdAt?: string | null;
  answers?: unknown[];
};

type SessionLatest = {
  resume?: string;
  createdAt?: string;
  updatedAt?: string | null;
  url?: string;
  author?: string | null;
  findings?: string;
  decisions?: string;
  references?: string;
};

type SessionRec = {
  session: string;
  attached?: boolean;
  detachedAt?: string | null;
  metadata?: Record<string, string>;
  latest?: SessionLatest | null;
};

const CHECKPOINT_LINK =
  "https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/kodeverket.md";

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isHttp(url: string): boolean {
  return /^https:\/\//.test(url);
}

function issueNumber(issueUrl: string): string {
  const m = /issues\/(\d+)/.exec(issueUrl);
  return m ? `#${m[1]}` : "";
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtAge(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (isNaN(ms) || ms < 0) return "";
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

function absTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return asText(iso);
  return d.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

function copyLocator(text: string, onDone: () => void): void {
  void navigator.clipboard?.writeText(text).then(onDone, () => undefined);
}

function CopyLocatorButton({
  text,
  label,
}: {
  text: string;
  label: string;
}): JSX.Element {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="ws-action ws-secondary"
      onClick={() => copyLocator(text, () => setCopied(true))}
    >
      {copied ? "Copied" : label}
    </button>
  );
}

function ResumeAction({ locator }: { locator: string }): JSX.Element {
  const [copied, setCopied] = useState(false);
  if (isHttp(locator)) {
    return (
      <a className="ws-action ws-primary" href={locator} target="_blank" rel="noopener noreferrer">
        Open chat
      </a>
    );
  }
  return (
    <span className="ws-resume-fallback">
      <span className="ws-muted">
        {locator} — paste into Orca to resume
      </span>
      <button
        className="ws-action ws-secondary"
        onClick={() => copyLocator(locator, () => setCopied(true))}
      >
        {copied ? "Copied" : "Copy resume link"}
      </button>
    </span>
  );
}

/** Today "Waiting for you" card (experience.md "Phone first"). */
function WaitingForYou({ data }: { data: WorkstreamsOverview }): JSX.Element {
  const projection = (data.projection ?? {}) as Record<string, unknown>;
  const openAsks = Array.isArray(projection.openAsks)
    ? (projection.openAsks as Ask[])
    : [];
  const sessions = Array.isArray(projection.sessions)
    ? (projection.sessions as SessionRec[])
    : [];
  const title = asText(projection.title) || "Workstream";
  const coverage = data.coverage;
  const checkedAt = fmtTime(asText(data.fetched_at));
  const queue = data.engineering_queue;

  // Most recent accepted Resume across attached sessions (Continue row).
  const resumes = sessions
    .filter((s) => s.attached && s.latest?.resume)
    .map((s) => ({ session: asText(s.session), latest: s.latest as SessionLatest }));
  resumes.sort((a, b) =>
    new Date(b.latest.createdAt ?? 0).getTime() - new Date(a.latest.createdAt ?? 0).getTime(),
  );
  const resume = resumes[0];

  return (
    <div className="ws-card">
      <p className="ws-card-head">
        <strong>Waiting for you</strong>
        {coverage === "unavailable"
          ? "" // never display zero (or any count) for unread decisions
          : openAsks.length > 0
            ? ` · ${openAsks.length} known`
            : ""}
        {checkedAt ? ` · Checked ${checkedAt}` : ""}
      </p>

      {coverage === "unavailable" ? (
        <p className="ws-fallback">
          {asText(queue?.text) || "Queue coverage unavailable"}
          {" · "}
          <a href={asText(queue?.link) || CHECKPOINT_LINK} target="_blank" rel="noreferrer">
            Open lead checkpoint
          </a>
          {data.reason ? <span className="ws-muted"> — {data.reason}</span> : null}
        </p>
      ) : (
        <>
          {coverage === "partial" && (
            <details className="ws-details">
              <summary>Coverage incomplete · why</summary>
              <p className="ws-muted">
                {data.reason || "A source did not answer."} Last check{" "}
                {absTime(asText(data.fetched_at))}. Known requests below are
                last known.
              </p>
            </details>
          )}
          {openAsks.length === 0 ? (
            <p className="ws-empty">
              No open requests in the checked sources
              {checkedAt ? ` — checked ${checkedAt}` : ""}
              {title ? ` — source: ${title}` : ""}
            </p>
          ) : (
            openAsks.map((a) => (
              <div className="ws-ask-row" key={String(a.url ?? a.text)}>
                <p className="ws-ask-text">{asText(a.text)}</p>
                <p className="ws-muted">
                  {a.author ? `Asked by ${a.author}` : "Ask record"}
                  {a.createdAt ? ` · ${fmtAge(a.createdAt)}` : ""}
                </p>
                <a className="ws-action" href={asText(a.url)} target="_blank" rel="noreferrer">
                  Open request
                </a>
              </div>
            ))
          )}
          {resume && (
            <div className="ws-continue-row">
              <p>
                <strong>Continue</strong> · {title} ·{" "}
                {asText(resume.latest.resume).slice(0, 80)}
                {asText(resume.latest.resume).length > 80 ? "…" : ""}
              </p>
              <ResumeAction locator={resume.session} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** The six-section workstream detail (experience.md ordering). */
function WorkstreamDetail({
  data,
  onBack,
}: {
  data: WorkstreamsOverview;
  onBack: () => void;
}): JSX.Element {
  const projection = (data.projection ?? {}) as Record<string, unknown>;
  const sessions = Array.isArray(projection.sessions)
    ? (projection.sessions as SessionRec[])
    : [];
  const attached = sessions.filter((s) => s.attached === true);
  const detached = sessions.filter((s) => s.attached !== true);
  const openAsks = Array.isArray(projection.openAsks)
    ? (projection.openAsks as Ask[])
    : [];
  const warnings = Array.isArray(projection.warnings)
    ? (projection.warnings as Array<{ id?: number; url?: string; message: string }>)
    : [];
  const collaborators = Array.isArray(projection.collaborators)
    ? (projection.collaborators as Array<{ name: string; url: string; purpose?: string }>)
    : [];
  const title = asText(projection.title);
  const status = asText(projection.status);
  const issueUrl = asText(projection.issueUrl);
  const checkedAt = fmtTime(asText(data.fetched_at));
  const queue = data.engineering_queue;
  const locator = JSON.stringify({
    project: data.project,
    coverage: data.coverage,
    source: data.projector,
    fetchedAt: data.fetched_at,
  });

  return (
    <div className="ws-detail">
      <button className="ws-back" onClick={onBack}>
        ← Back to list
      </button>

      <section className="ws-section">
        <h4>Intention</h4>
        <p>
          <strong>{title}</strong>
          {status ? ` — ${status}` : ""}
        </p>
        <p>{asText(projection.intention) || "Intention not recorded."}</p>
        <p className="ws-muted">
          Code {data.project}
          {issueUrl ? (
            <>
              {" · "}
              <a href={issueUrl} target="_blank" rel="noreferrer">
                Canonical source {issueNumber(issueUrl)}
              </a>
            </>
          ) : null}
        </p>
      </section>

      <section className="ws-section">
        <h4>Needs you</h4>
        {data.coverage === "unavailable" ? (
          <p className="ws-fallback">
            {asText(queue?.text) || "Queue coverage unavailable"}
            {" · "}
            <a href={asText(queue?.link) || CHECKPOINT_LINK} target="_blank" rel="noreferrer">
              Open lead checkpoint
            </a>
            <span className="ws-muted"> — requests unknown, not zero</span>
          </p>
        ) : openAsks.length === 0 ? (
          <p className="ws-empty">
            No open requests in the checked sources
            {checkedAt ? ` — checked ${checkedAt}` : ""}
          </p>
        ) : (
          openAsks.map((a) => (
            <div className="ws-ask-row" key={String(a.url ?? a.text)}>
              <p className="ws-ask-text">{asText(a.text)}</p>
              <p className="ws-muted">
                {a.author ? `Asked by ${a.author}` : "Ask record"}
                {a.createdAt ? ` · ${absTime(a.createdAt)}` : ""}
              </p>
              <a className="ws-action" href={asText(a.url)} target="_blank" rel="noreferrer">
                Open request
              </a>
            </div>
          ))
        )}
      </section>

      <section className="ws-section">
        <h4>Continue</h4>
        {attached.length === 0 && <p className="ws-empty">No attached sessions.</p>}
        {attached.map((s) => {
          const meta = (s.metadata ?? {}) as Record<string, string>;
          const latest = s.latest ?? null;
          const locatorStr = asText(s.session);
          return (
            <div className="ws-resume" key={locatorStr}>
              <p>
                <strong>{asText(meta.Platform) || "Session"}</strong>
                {meta.Workspace ? ` — ${meta.Workspace}` : ""}
              </p>
              {latest?.resume ? (
                <>
                  <p className="ws-resume-text">{latest.resume}</p>
                  <p className="ws-muted">
                    Checkpoint {latest.createdAt ? absTime(latest.createdAt) : "date unknown"}
                    {latest.createdAt ? ` (${fmtAge(latest.createdAt)})` : ""}
                    {latest.url ? (
                      <>
                        {" · "}
                        <a href={latest.url} target="_blank" rel="noreferrer">
                          Checkpoint source
                        </a>
                      </>
                    ) : null}
                  </p>
                </>
              ) : (
                <p className="ws-empty">
                  No accepted checkpoint recorded for this session.
                </p>
              )}
              <ResumeAction locator={locatorStr} />
            </div>
          );
        })}
      </section>

      <section className="ws-section">
        <h4>People and agents</h4>
        {collaborators.length === 0 ? (
          <p className="ws-empty">No collaborator references recorded.</p>
        ) : (
          collaborators.map((c, i) => (
            <p className="ws-collab" key={i}>
              {isHttp(c.url) ? (
                <a href={c.url} target="_blank" rel="noreferrer">{c.name}</a>
              ) : (
                c.name
              )}
              {c.purpose ? ` — ${c.purpose}` : ""}
            </p>
          ))
        )}
        {attached.length > 0 && (
          <p className="ws-muted">
            {attached.length} attached session{attached.length === 1 ? "" : "s"}
            {detached.length > 0 ? ` · ${detached.length} detached (below)` : ""}
          </p>
        )}
        {detached.length > 0 && (
          <details className="ws-details">
            <summary>
              {detached.length} detached session{detached.length === 1 ? "" : "s"}
            </summary>
            {detached.map((s) => (
              <p className="ws-muted" key={asText(s.session)}>
                {asText((s.metadata ?? {})["Platform"]) || "Session"} —{" "}
                {asText(s.session).slice(0, 100)}
                {s.detachedAt ? ` · detached ${absTime(s.detachedAt)}` : ""}
              </p>
            ))}
          </details>
        )}
      </section>

      <section className="ws-section">
        <h4>Linked work and outcomes</h4>
        <p>
          <a href={CHECKPOINT_LINK} target="_blank" rel="noreferrer">
            Engineering checkpoint
          </a>{" "}
          <span className="ws-muted">(owner-maintained plan in the issue)</span>
        </p>
        {issueUrl ? (
          <p>
            <a href={issueUrl} target="_blank" rel="noreferrer">
              Workstream issue {issueNumber(issueUrl)}
            </a>
          </p>
        ) : null}
        <p className="ws-muted">
          Checkpoint labels are dated records, not live engineering verdicts.
        </p>
      </section>

      <details className="ws-details ws-source-health">
        <summary>Details — source health and warnings</summary>
        <section className="ws-section">
          <h4>Source health</h4>
          <p className="ws-muted">
            Read: {data.projector?.repo} · {data.projector?.path} @{" "}
            {String(data.projector?.commit ?? "").slice(0, 7)}
          </p>
          <p className="ws-muted">
            Latest attempt: {absTime(asText(data.fetched_at))} · coverage{" "}
            {data.coverage}
            {data.reason ? ` — ${data.reason}` : ""}
          </p>
          <p className="ws-muted">
            Queue coverage: {asText(queue?.coverage) || "unknown"} ·{" "}
            <a href={asText(queue?.link) || CHECKPOINT_LINK} target="_blank" rel="noreferrer">
              lead checkpoint
            </a>
          </p>
          {warnings.length > 0 && (
            <>
              <h4>Warnings</h4>
              {warnings.slice(0, 10).map((w, i) => (
                <p className="ws-warning" key={w.id ?? i}>
                  {asText(w.message)}
                  {w.url ? (
                    <>
                      {" · "}
                      <a href={w.url} target="_blank" rel="noreferrer">source</a>
                    </>
                  ) : null}
                </p>
              ))}
            </>
          )}
        </section>
      </details>

      <p className="ws-actions">
        <CopyLocatorButton text={locator} label="Copy overview locator" />
      </p>
    </div>
  );
}

export function WorkstreamsPanel({ compact }: { compact?: boolean }): JSX.Element {
  const [data, setData] = useState<WorkstreamsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(false);

  const refresh = useCallback(() => {
    setError(null);
    import("../workstreams-api")
      .then((m) => m.getWorkstreamsOverview("kodeverket"))
      .then((snap) => setData(snap))
      .catch((err: Error) => setError(err.message || "read failed"))
      .catch(() => undefined);
  }, []);

  // Re-fetch on entry only (no automatic refresh — contract §UI).
  useEffect(() => {
    refresh();
  }, [refresh]);

  if (error) {
    return (
      <div className="ws-panel">
        <p className="ws-note">
          Workstreams read failed: {error}.{" "}
          <a href={CHECKPOINT_LINK} target="_blank" rel="noreferrer">
            Open the checkpoint
          </a>{" "}
          (source of record).
        </p>
        <button className="ws-action" onClick={refresh}>Retry</button>
      </div>
    );
  }

  if (!data) return <p className="ws-note">Loading workstream…</p>;

  if (compact) return <WaitingForYou data={data} />;

  const projection = (data.projection ?? {}) as Record<string, unknown>;
  const title = asText(projection.title) || "kodeverket";
  const openAsks = Array.isArray(projection.openAsks)
    ? (projection.openAsks as Ask[])
    : [];
  const waiting = data.coverage !== "unavailable" && openAsks.length > 0;

  return (
    <div className={`ws-shell${selected ? " ws-detail-open" : ""}`}>
      <nav className="ws-nav" aria-label="Workstreams">
        <ul className="ws-list-ul">
          <li>
            <button
              className="ws-row"
              aria-pressed={selected}
              onClick={() => setSelected(true)}
            >
              <span className="ws-row-title">{title}</span>
              <span className="ws-muted">
                {asText(projection.status)}
                {waiting ? " · waiting on you" : ""}
              </span>
            </button>
          </li>
        </ul>
      </nav>
      {selected && (
        <WorkstreamDetail data={data} onBack={() => setSelected(false)} />
      )}
    </div>
  );
}
