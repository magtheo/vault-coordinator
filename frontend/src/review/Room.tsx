import type { ReactNode } from "react";
import { Boards, Comparison } from "./Boards";
import { outcomes, when } from "./logic";
import type { View } from "./types";

export const TABS = ["overview", "plan", "evidence", "evaluate"] as const;
export type Tab = (typeof TABS)[number];

interface Props {
  view: View;
  tab: Tab;
  loading: boolean;
  pinned: number;
  go: (path: string) => void;
  onRefresh: () => void;
  onDiscuss: () => void;
  onDraft: () => void;
  decision: ReactNode;
}

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">{children} ↗</a>
);

function age(s: number | null) {
  if (s === null) return "age unknown";
  return s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`;
}

function Overview({ view, go }: Pick<Props, "view" | "go">) {
  const ws = view.workstream;
  const room = `/workstream/${ws.id}`;
  return (
    <>
      <h3>Objective</h3>
      <p>{ws.objective ?? "The workstream record could not be read."}</p>

      <h3>Who owns the next action</h3>
      <ol className="owners">
        {ws.ownership.map((o) => (
          <li key={o.when} className={o.current ? "current" : ""}>
            <p className="muted">{o.label}{o.current && " · holds the next action"}</p>
            <p><strong>{o.actor}</strong></p>
            <p>{o.text}</p>
            {o.locator && (
              <p className="muted">
                Recorded session on {o.locator.host}: <code>{o.locator.session}</code>{" "}
                <Out href={o.locator.url}>checkpoint</Out>{" "}
                <span className="badge off">NOT WIRED · read-only reference</span>
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="muted">
        <span className="badge live">LIVE · local Orca sessions</span>{" "}
        {!ws.sessions.ok ? `Discovery unavailable: ${ws.sessions.error ?? "not configured"}.`
          : ws.sessions.sessions.length === 0 ? "No session on these projects on this machine."
          : ws.sessions.sessions.map((s) => `${s.workspace}: ${s.agent}, ${s.state}, ${age(s.age_s)}`).join(" · ")}
      </p>

      <h3>Stage coverage</h3>
      {ws.stages.map((s) => (
        <div key={s.title} className={`row stage ${s.state}`}>
          <p><strong>{s.title}</strong> <span className="muted">· {s.owner}</span></p>
          <p className="pill">{s.label}</p>
          <p className="muted">{s.detail} <Out href={s.url}>source</Out></p>
        </div>
      ))}
      {ws.note && (
        <p className="notice">{ws.note.text} <Out href={ws.note.url}>{when(ws.note.at)}</Out></p>
      )}

      <h3>What changed recently <span className="badge live">LIVE</span></h3>
      <ul className="timeline">
        {ws.timeline.map((t) => (
          <li key={t.url + t.at}>
            <p className="muted">{when(t.at)} · {t.source}</p>
            <p><Out href={t.url}>{t.text}</Out></p>
          </li>
        ))}
      </ul>

      <h3>What you can try / inspect right now</h3>
      <div className="cards">
        <button type="button" className="card" onClick={() => go(`${room}?tab=evidence`)}>
          <strong>Inspect the boards &amp; findings</strong><span>{view.evidence.subject}</span>
        </button>
        {view.project.active.map((p) => (
          <a key={p.number} className="card" href={p.url} target="_blank" rel="noreferrer">
            <strong>Open PR #{p.number} ↗</strong><span>{p.title}</span>
          </a>
        ))}
        <a className="card" href={view.decision.request_url} target="_blank" rel="noreferrer">
          <strong>Inspect the review request ↗</strong><span>{view.decision.request_url.replace("https://github.com/", "")}</span>
        </a>
      </div>
      <p className="muted"><span className="badge off">NOT WIRED</span> A playable 3D client cannot be launched from here: boards and the PR link only.</p>
    </>
  );
}

function Plan({ view }: Pick<Props, "view">) {
  return (
    <>
      <h3>Rulings and constraints <span className="badge live">LIVE · quoted from the records</span></h3>
      {view.plan.rulings.map((r) => (
        <section key={r.title} className="row">
          <p><strong>{r.title}</strong></p>
          <blockquote className={r.ok ? "" : "muted"}>{r.text}</blockquote>
          {r.url && <p><Out href={r.url}>Source</Out></p>}
        </section>
      ))}
      <h3>Canonical sources</h3>
      <ul className="links">
        {view.plan.links.map((l) => <li key={l.url}><Out href={l.url}>{l.label}</Out></li>)}
      </ul>
    </>
  );
}

function Uncovered({ view }: Pick<Props, "view">) {
  return (
    <>
      <h3>What isn't covered (honest limits)</h3>
      <ul>{view.evidence.limits.map((l) => <li key={l}>{l}</li>)}</ul>
    </>
  );
}

function Actions({ onDiscuss, onDraft, discuss }: Pick<Props, "onDiscuss" | "onDraft"> & { discuss: string }) {
  return (
    <div className="actions">
      <button type="button" className="action" onClick={onDiscuss}>{discuss}</button>
      <button type="button" className="quiet" onClick={onDraft}>Draft decision for Lead</button>
    </div>
  );
}

function Finding({ view }: Pick<Props, "view">) {
  const f = view.evidence.finding;
  if (!f) return <p className="notice">The key finding was not found in the live record.</p>;
  return (
    <section className="finding">
      <h3>Key finding for your judgment — {f.title}</h3>
      <p>{f.text}</p>
      <p className="muted">Options</p>
      <ul>{f.options.map((o) => <li key={o}>{o}</li>)}</ul>
      {outcomes(view).filter((o) => o.type === "Hold / Defer" || o.type === "Reject").map((o) => (
        <p key={o.type} className="muted"><strong>{o.type}.</strong> {o.effect}</p>
      ))}
    </section>
  );
}

function Evidence({ view, onDiscuss, onDraft }: Pick<Props, "view" | "onDiscuss" | "onDraft">) {
  const e = view.evidence;
  return (
    <>
      <p className="muted">Primary review subject</p>
      <h2>{e.subject}</h2>
      <Comparison compare={e.compare} boards={e.boards} version={view.generated_at} />
      <Boards boards={e.boards} compare={e.compare} version={view.generated_at} gallery />
      <Actions onDiscuss={onDiscuss} onDraft={onDraft} discuss="Carry this evidence into Advisor" />
      <h3>Exact revision &amp; verification <span className="badge live">LIVE · parsed from the record</span></h3>
      {!e.record.ok && <p className="notice">The record could not be read: {e.record.error}</p>}
      <div className="tablewrap">
        <table>
          <thead><tr><th>Candidate</th><th>sha256 (first 16)</th><th>Tris</th><th>Atlas</th></tr></thead>
          <tbody>
            {e.candidates.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.id}</strong><br /><span className="muted">{c.asset}</span></td>
                <td><code>{c.sha256 ?? "unreadable"}</code></td><td>{c.tris}</td><td>{c.atlas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl>{e.checks.map((c) => <div key={c.label}><dt>{c.label}</dt><dd>{c.value}</dd></div>)}</dl>
      <p><Out href={e.record.url}>Full record</Out></p>
      <Finding view={view} />
      <Uncovered view={view} />
      <Actions onDiscuss={onDiscuss} onDraft={onDraft} discuss="Carry this evidence into Advisor" />
    </>
  );
}

function Evaluate({ view, onDiscuss, onDraft, decision }: Pick<Props, "view" | "onDiscuss" | "onDraft" | "decision">) {
  return (
    <>
      <h2>{view.evidence.subject}</h2>
      <Comparison compare={view.evidence.compare} boards={view.evidence.boards} version={view.generated_at} />
      <Boards boards={view.evidence.boards} compare={view.evidence.compare} version={view.generated_at} />
      <h3>What to look for</h3>
      <ul>{view.evidence.look_for.map((l) => <li key={l}>{l}</li>)}</ul>
      <Finding view={view} />
      <Uncovered view={view} />
      <Actions onDiscuss={onDiscuss} onDraft={onDraft} discuss="Discuss with Advisor (carries this evidence)" />
      {decision}
    </>
  );
}

export function Room(p: Props) {
  const ws = p.view.workstream;
  const room = `/workstream/${ws.id}`;
  const names: Record<Tab, string> = { overview: "Overview", plan: "Plan", evidence: "Evidence", evaluate: "Evaluate" };
  return (
    <article>
      <p className="crumb">
        <button type="button" className="link" onClick={() => p.go("/")}>Home</button> / {p.view.project.name} / [{ws.id}]
      </p>
      <h1>{ws.title}</h1>
      <div className="bar">
        <span className="muted">
          <span className="badge live">LIVE</span> records changed {when(ws.updated_at)} · read {when(p.view.generated_at)}
        </span>
        <span className="actions">
          <button type="button" className="quiet" onClick={p.onRefresh} disabled={p.loading}>
            {p.loading ? "Reading…" : "Refresh"}
          </button>
          <button type="button" className="action" onClick={p.onDiscuss}>
            Discuss with Advisor{p.pinned > 0 && <span className="count"> {p.pinned} pinned</span>}
          </button>
        </span>
      </div>
      <nav className="tabs" aria-label="Workstream views">
        {TABS.map((t) => (
          <button key={t} type="button" aria-current={p.tab === t ? "page" : undefined}
            onClick={() => p.go(`${room}?tab=${t}`)}>{names[t]}</button>
        ))}
      </nav>
      {p.tab === "overview" && <Overview view={p.view} go={p.go} />}
      {p.tab === "plan" && <Plan view={p.view} />}
      {p.tab === "evidence" && <Evidence view={p.view} onDiscuss={p.onDiscuss} onDraft={p.onDraft} />}
      {p.tab === "evaluate" && (
        <Evaluate view={p.view} onDiscuss={p.onDiscuss} onDraft={p.onDraft} decision={p.decision} />
      )}
    </article>
  );
}
