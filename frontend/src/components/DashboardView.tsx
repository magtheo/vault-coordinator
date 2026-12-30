/** The operator dashboard, drawn from one view model. No fetching here, so it
 * renders the same from recorded fixtures as from live reads. */

export interface Item {
  ws: string | null; kind: string; title: string; note: string; at: string | null;
  url: string; label: string; ok: boolean; as_of: string; status?: string;
}
export interface Workstream {
  id: string; name: string; focus: string[]; state: string; needs_you: number;
  complete: boolean; project: boolean; recent: Item[]; built: Item | null;
}
export interface Session { agent: string; workspace: string; repo: string; state: string; age_s: number | null }
export interface Builders {
  configured: boolean; ok: boolean; error: string | null; as_of: string;
  workstreams: Record<string, Session[]>; elsewhere_active: number; truncated: boolean;
}
export interface Model {
  generated_at: string; complete: boolean; failures: Item[]; workstreams: Workstream[];
  attention: Item[]; tasks: Item[]; planning: Item[]; build: Item[]; questions: Item[];
}

const SHOWN = 6;

const hm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** The issue or pull request an item points at, as a recorder target. */
export function targetOf(url: string): string | null {
  const m = url.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/);
  return m ? `${m[1]}#${m[2]}` : null;
}

function Row({ item, onRespond }: { item: Item; onRespond?: (target: string) => void }) {
  const target = targetOf(item.url);
  return (
    <li className="item">
      <a className="item-title" href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
      <div className="asof">
        {item.note}{item.at && ` · ${day(item.at)}`} · <a href={item.url} target="_blank" rel="noreferrer">{item.label}</a>
        {item.ok ? ` · as of ${hm(item.as_of)}` : <b className="down"> · unreachable at {hm(item.as_of)}</b>}
      </div>
      {onRespond && target && <button onClick={() => onRespond(target)}>Respond…</button>}
    </li>
  );
}

function List({ items, onRespond }: { items: Item[]; onRespond?: (target: string) => void }) {
  const rows = (some: Item[]) => (
    <ul className="items">
      {some.map((i) => <Row key={`${i.kind}${i.url}${i.title}`} item={i} onRespond={onRespond} />)}
    </ul>
  );
  return (
    <>
      {rows(items.slice(0, SHOWN))}
      {items.length > SHOWN && (
        <details className="more">
          <summary>Show {items.length - SHOWN} more</summary>
          {rows(items.slice(SHOWN))}
        </details>
      )}
    </>
  );
}

interface SectionProps {
  id: string; title: string; items: Item[]; complete: boolean; empty: string;
  onRespond?: (target: string) => void;
}

function Section({ id, title, items, complete, empty, onRespond }: SectionProps) {
  return (
    <section id={id} aria-label={title}>
      <h2 className="kicker">{title.toUpperCase()}</h2>
      <div className={id === "attention" && items.length ? "card needsyou" : "card"}>
        {items.length > 0 && <List items={items} onRespond={onRespond} />}
        {/* Unknown is not zero. */}
        {!complete && <p className="empty down">Incomplete: some records were unreachable.</p>}
        {complete && items.length === 0 && <p className="empty">{empty}</p>}
      </div>
    </section>
  );
}

const ago = (s: number) =>
  s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`;

/** Who is on the floor. Undefined while the runtime has not answered yet. */
function LiveBuilders({ builders, streams }: { builders?: Builders; streams: Workstream[] }) {
  return (
    <section id="builders" aria-label="Live builders">
      <h2 className="kicker">LIVE BUILDERS</h2>
      <div className="card">
        {!builders ? <p className="empty">Asking the runtime…</p>
          : !builders.configured ? <p className="empty">No agent runtime is configured.</p>
          : !builders.ok ? <p className="empty down">Runtime unreachable at {hm(builders.as_of)}</p>
          : (
            <>
              {streams.map((w) => {
                const sessions = builders.workstreams[w.id] ?? [];
                return (
                  <div className="item" key={w.id}>
                    <b>{w.name}</b>
                    <ul className="items">
                      {sessions.map((s, n) => (
                        <li className="session" key={n}>
                          <span className={s.state === "done" ? "dot" : "dot on"} />
                          {s.agent} · {s.workspace} <span className="asof">
                            ({s.repo}) · {s.state}{s.age_s !== null && ` · last activity ${ago(s.age_s)} ago`}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {sessions.length === 0 && <div className="asof">No session active in the last day.</div>}
                  </div>
                );
              })}
              <p className="empty asof">
                Local runtime, as of {hm(builders.as_of)}
                {builders.elsewhere_active > 0 && ` · ${builders.elsewhere_active} active on other projects`}
                {builders.truncated && " · listing truncated"}
              </p>
            </>
          )}
      </div>
    </section>
  );
}

export interface ViewProps {
  builders?: Builders;
  model: Model;
  scope: string | null;                    // a workstream id, or null for home
  projectTitle: string;
  onOpenWorkstream: (id: string) => void;
  onOpenProject: () => void;
  onRespond: (target: string) => void;
}

export function DashboardView({ model, builders, scope, projectTitle, onOpenWorkstream, onOpenProject, onRespond }: ViewProps) {
  const mine = (items: Item[]) => (scope ? items.filter((i) => i.ws === scope) : items);
  const streams = scope ? model.workstreams.filter((w) => w.id === scope) : model.workstreams;
  const complete = scope ? streams.every((w) => w.complete) : model.complete;

  return (
    <>
      {model.failures.length > 0 && (
        <section id="failures" aria-label="Unreachable records">
          <div className="card needsyou"><List items={model.failures} /></div>
        </section>
      )}

      <Section id="attention" title="Needs your attention" items={mine(model.attention)} complete={complete}
        empty="Nothing in the tracked records is waiting for you." onRespond={onRespond} />

      <section id="workstreams" aria-label="Workstreams">
        <h2 className="kicker">{scope ? "WORKSTREAM" : "WORKSTREAMS"}</h2>
        {streams.map((w) => (
          <div className="card stream" key={w.id}>
            <div className="stream-head">
              {scope ? <b>{w.name}</b>
                : <button className="link" onClick={() => onOpenWorkstream(w.id)}>{w.name} →</button>}
              <span className={w.needs_you || !w.complete ? "count hot" : "count"}>
                {w.complete ? `${w.needs_you} need you` : `at least ${w.needs_you} need you`}
              </span>
            </div>
            <div className="state">{w.state}</div>
            {w.focus.length > 0 && <ul className="focus">{w.focus.map((f) => <li key={f}>{f}</li>)}</ul>}
            {w.built && (
              <div className="asof">
                <a href={w.built.url} target="_blank" rel="noreferrer">{w.built.title} on {w.built.label}</a>
                {" "}· as of {hm(w.built.as_of)}
              </div>
            )}
            {w.project && (
              <button className="project" onClick={onOpenProject}>Project: {projectTitle} — open →</button>
            )}
            {scope && w.recent.length > 0 && (
              <>
                <h3 className="kicker">RECENT CHANGES</h3>
                <List items={w.recent} />
              </>
            )}
          </div>
        ))}
      </section>

      <LiveBuilders builders={builders} streams={streams} />

      <Section id="tasks" title="Relevant tasks" items={mine(model.tasks)} complete={complete}
        empty="No open pull requests, unstarted phases or batches." />
      <Section id="build" title="Build list" items={mine(model.build)} complete={complete}
        empty="Nothing is queued by an approved plan." />
      <Section id="planning" title="Planning board" items={mine(model.planning)} complete={complete}
        empty="No open drafts." onRespond={onRespond} />
      <Section id="questions" title="Open questions & gaps" items={mine(model.questions)} complete={complete}
        empty="No unanswered decisions or missing records found." onRespond={onRespond} />
    </>
  );
}
