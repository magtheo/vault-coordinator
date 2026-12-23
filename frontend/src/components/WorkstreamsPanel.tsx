import { useCallback, useEffect, useState } from "react";
import "../workstreams.css";
import type { WorkstreamsOverview } from "../types";

/**
 * Cockpit v0 (trial 11): the Workstreams detail for one registered
 * workstream (#12 kodeverket). Renders the projector's typed snapshot:
 * intention, status, attached sessions with resume points, durable
 * collaborators, independent asks with source links, warnings with
 * source links, and source health. Link-only engineering coverage.
 *
 * Everything here is read-only: ordinary permitted links, copy locator,
 * user-initiated refresh. No automatic refresh, no external activation.
 */

const WORKSTREAM_LINK =
  "https://github.com/magtheo/workstreams/issues/12";
const CHECKPOINT_LINK =
  "https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/kodeverket.md";

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function copyLocator(text: string, onDone: () => void): void {
  void navigator.clipboard?.writeText(text).then(onDone, () => undefined);
}

export function WorkstreamsPanel({ compact }: { compact?: boolean }): JSX.Element {
  const [data, setData] = useState<WorkstreamsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    import("../workstreams-api")
      .then((m) => m.getWorkstreamsOverview("kodeverket"))
      .then((snap) => setData(snap))
      .catch((err: Error) => setError(err.message || "read failed"))
      .finally(() => setLoading(false));
  }, []);

  // Re-fetch on entry only (no automatic refresh — contract §UI).
  useEffect(() => {
    refresh();
  }, [refresh]);

  const projection = (data?.projection ?? {}) as Record<string, unknown>;
  const sessions = Array.isArray(projection.sessions)
    ? (projection.sessions as Array<Record<string, unknown>>)
    : [];
  const attached = sessions.filter((s) => s.attached === true);
  const detachedCount = sessions.length - attached.length;
  const openAsks = Array.isArray(projection.openAsks) ? (projection.openAsks as unknown[]) : [];
  const warnings = Array.isArray(projection.warnings) ? (projection.warnings as unknown[]) : [];
  const collaborators = Array.isArray(projection.collaborators)
    ? (projection.collaborators as Array<Record<string, unknown>>)
    : [];
  const coverage = asText(data?.coverage) || "unknown";
  const reason = asText(data?.reason);

  const locator = JSON.stringify({
    project: data?.project ?? "kodeverket",
    coverage,
    source: data?.projector ?? {},
    fetchedAt: data?.fetched_at ?? "",
  });

  if (loading && !data) return <p className="ws-note">Loading workstream…</p>;

  if (error) {
    return (
      <div className="ws-panel">
        <p className="ws-note">
          Workstreams read failed: {error}.{" "}
          <a href={CHECKPOINT_LINK} target="_blank" rel="noreferrer">Open the checkpoint</a>{" "}
          (source of record).
        </p>
        <button className="ws-refresh" onClick={refresh}>Retry</button>
      </div>
    );
  }

  return (
    <div className="ws-panel">
      {compact ? (
        <p className="ws-compact">
          {coverage === "complete" ? "" : `${coverage}: ${reason} — `}
          {attached.length} attached · {openAsks.length} open ask(s) ·{" "}
          <a href={WORKSTREAM_LINK} target="_blank" rel="noreferrer">workstream #12</a>
        </p>
      ) : (
        <>
          <p className="ws-intention">
            <strong>Intention:</strong> {asText(projection.title)}
            {" — "}
            {String(projection.intention ?? "").slice(0, 300) || "Intention not recorded."}
          </p>
          <p className="ws-status">
            <strong>State:</strong> {asText(projection.status)}
            {openAsks.length > 0 ? " · Waiting on owner" : ""}
            {" · "}
            <a href={WORKSTREAM_LINK} target="_blank" rel="noreferrer">canonical issue</a>
          </p>
          <p className="ws-coverage">
            Source health: {coverage}
            {reason ? ` (${reason})` : ""}; fetched {asText(data?.fetched_at) || "unknown"}
          </p>

          <h4>Attached sessions</h4>
          {attached.length === 0 && <p className="ws-note">None recorded.</p>}
          {attached.map((s) => {
            const meta = (s.metadata ?? {}) as Record<string, string>;
            const latest = (s.latest ?? {}) as Record<string, string>;
            const url = asText(s.session);
            const linkable = /^https:\/\//.test(url);
            return (
              <div className="ws-session" key={String(s.session)}>
                <p>
                  <strong>{asText(meta.Platform) || "Session"}</strong>
                  {meta.Workspace ? ` — ${meta.Workspace}` : ""}
                </p>
                {linkable ? (
                  <p><a href={url} target="_blank" rel="noreferrer">Open conversation</a></p>
                ) : (
                  <p className="ws-note">Session: {url.slice(0, 120)}</p>
                )}
                {latest.Resume && (
                  <p>
                    <strong>Resume:</strong> {latest.Resume.slice(0, 400)}
                    {latest.url && (
                      <>
                        {" · "}
                        <a href={latest.url} target="_blank" rel="noreferrer">Checkpoint</a>
                      </>
                    )}
                  </p>
                )}
              </div>
            );
          })}

          <h4>Open asks</h4>
          {openAsks.length === 0 && <p className="ws-note">None.</p>}
          {openAsks.map((a) => {
            const rec = a as Record<string, unknown>;
            const askUrl = asText(rec.url) || asText(rec.text);
            return (
              <p className="ws-ask" key={String(rec.url ?? rec.text)}>
                <a href={/^https:/.test(askUrl) ? askUrl : WORKSTREAM_LINK} target="_blank" rel="noreferrer">
                  {asText(rec.text).slice(0, 200)}
                </a>
              </p>
            );
          })}

          <h4>Durable collaborators</h4>
          {collaborators.length === 0 && <p className="ws-note">None.</p>}
          {collaborators.map((c, i) => (
            <p className="ws-collab" key={i}>
              <a href={asText(c.url) || "#"} target="_blank" rel="noreferrer">{asText(c.name)}</a>
              {c.purpose ? ` — ${asText(c.purpose).slice(0, 160)}` : ""}
            </p>
          ))}

          {warnings.length > 0 && (
            <>
              <h4>Warnings</h4>
              {warnings.slice(0, 10).map((w, i) => {
                const rec = w as Record<string, unknown>;
                return (
                  <p className="ws-warning" key={i}>
                    {asText(rec.message).slice(0, 240)}
                    {rec.url ? (
                      <>
                        {" · "}
                        <a href={asText(rec.url)} target="_blank" rel="noreferrer">source</a>
                      </>
                    ) : null}
                  </p>
                );
              })}
            </>
          )}

          <p className="ws-engineering">
            <a href={CHECKPOINT_LINK} target="_blank" rel="noreferrer">Engineering checkpoint</a>{" "}
            (link-only; queue coverage unavailable)
          </p>

          {detachedCount > 0 && !expanded && (
            <p>
              <button className="ws-detached-toggle" onClick={() => setExpanded(true)}>
                {detachedCount} detached session(s) hidden
              </button>
            </p>
          )}
          {expanded && (
            <p className="ws-detached">{detachedCount} detached session(s) — see the canonical issue.</p>
          )}
        </>
      )}

      <p className="ws-actions">
        <button
          className="ws-refresh"
          onClick={() => {
            copyLocator(locator, () => setCopied(true));
          }}
        >
          {copied ? "Copied" : "Copy locator"}
        </button>
        <button className="ws-refresh" onClick={refresh}>
          Refresh
        </button>
      </p>
    </div>
  );
}
