import { when } from "./logic";
import type { View } from "./types";

const MARK: Record<string, string> = { done: "✓", active: "●", gated: "○", open: "●", unknown: "?" };

export function Home({ view, go }: { view: View; go: (path: string) => void }) {
  const { project, judgment, workstream } = view;
  const room = `/workstream/${workstream.id}`;
  const next = workstream.ownership.find((o) => o.current);
  return (
    <article>
      <p className="crumb">Home</p>
      <h1>{project.name}</h1>
      <p className="lede">{project.mission}</p>
      <section className="focus">
        <p className="muted">Current objective</p>
        <h2><a href={project.cycle_url} target="_blank" rel="noreferrer">{project.cycle_title} ↗</a></h2>
        {project.active.map((p) => (
          <p key={p.number}>Active now: <a href={p.url} target="_blank" rel="noreferrer">PR #{p.number} · {p.title} ↗</a></p>
        ))}
        <ul className="progress" aria-label="Progress">
          {project.progress.map((s) => (
            <li key={s.label} className={s.state}>
              <span aria-hidden="true">{MARK[s.state]}</span>
              <span>{s.label}<small>{s.note}</small></span>
            </li>
          ))}
        </ul>
      </section>

      <h3>Needs your judgment</h3>
      <section className={`judgment ${judgment.state}`}>
        <p className="pill">{judgment.label}</p>
        <h2>{judgment.title}</h2>
        <p><strong>What is asked:</strong> {judgment.asked}</p>
        <p><strong>What waits on it:</strong> {judgment.waits}</p>
        <div className="actions">
          <button type="button" className="action" onClick={() => go(room)}>Open workstream →</button>
          <button type="button" className="quiet" onClick={() => go(`${room}?tab=evidence`)}>Inspect evidence</button>
        </div>
      </section>

      <h3>Active workstream</h3>
      <section className="card">
        <h2>{workstream.name}</h2>
        <p className="muted">Last updated {when(workstream.updated_at)} <span className="badge live">LIVE</span></p>
        {next && <p>Next actor: <strong>{next.actor}</strong> — {next.text}</p>}
        <button type="button" className="quiet" onClick={() => go(room)}>Enter the workstream room →</button>
      </section>
    </article>
  );
}
