/** The operator dashboard, drawn from one view model. No fetching here, so it
 * renders the same from recorded fixtures as from live reads. */
import { useState, type ReactNode } from "react";

export interface Item {
  ws: string | null; kind: string; title: string; note: string; at: string | null;
  url: string; label: string; ok: boolean; as_of: string; group?: string;
}
/** Something waiting for the owner. Every page draws these from `attention`. */
export interface Need extends Item { ask: string; blocks: string; links: { title: string; url: string }[] }
export interface Source { label: string; url: string; ok: boolean; as_of: string }
export interface TimelineRow {
  title: string; sub: string | null; status: "done" | "doing" | "todo" | "unknown" | "focus";
  when_label: string | null; when: string | null; source: Source | null;
  evidence: (Source & { state: string | null })[];
}
export interface Workstream {
  id: string; name: string; purpose: string; state: string; needs_you: number;
  complete: boolean; project: boolean; built: Item | null;
  timeline: { now: TimelineRow[]; next: TimelineRow[]; later: string | null };
}
export interface Session {
  agent: string; workspace: string; repo: string; state: string; age_s: number | null;
  task: string | null; phase: "active" | "waiting" | "idle" | "done"; pr: number | null;
}
export interface Builders {
  configured: boolean; ok: boolean; error: string | null; as_of: string;
  workstreams: Record<string, Session[]>; elsewhere_active: number; truncated: boolean;
}
export interface Model {
  generated_at: string; complete: boolean; failures: Item[]; workstreams: Workstream[];
  attention: Need[]; records: Item[]; titles: Record<string, string>;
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

const Ext = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className={className}>{children}</a>
);

const Read = ({ source }: { source: { ok: boolean; as_of: string } }) =>
  source.ok ? <> · as of {hm(source.as_of)}</> : <b className="down"> · unreachable at {hm(source.as_of)}</b>;

const CHIP = { done: "✓", doing: "→", todo: "○", unknown: "?", focus: "·" };
const WORD = { done: "done", doing: "in progress", todo: "not started", unknown: "unknown", focus: "focus" };

/** The done / doing / next block, shared by the home and project pages. */
export function Rows({ rows }: { rows: TimelineRow[] }) {
  return (
    <>
      {rows.map((row) => (
        <div className="row" key={row.title} data-status={row.status}>
          <div className={`chip ${row.status}`} role="img" aria-label={WORD[row.status]}>{CHIP[row.status]}</div>
          <div className="main">
            <div className="title">{row.title}</div>
            {row.sub && <div className="sub">{row.sub}</div>}
            {row.evidence.length > 0 && (
              <details>
                <summary>evidence</summary>
                {row.evidence.map((ev) => (
                  <div key={ev.url}><Ext href={ev.url}>{ev.label}</Ext><Read source={ev} />{ev.state && ` · ${ev.state}`}</div>
                ))}
              </details>
            )}
          </div>
          {row.source && (
            <div className="meta">
              <div>
                {row.status === "done" && row.when ? `${day(row.when)} · `
                  : row.status === "doing" ? "in progress · "
                  : row.when_label && `${row.when_label} · `}
                <Ext href={row.source.url}>{row.source.label}</Ext>
              </div>
              <div className={row.source.ok ? "" : "down"}>{row.source.ok ? "as of" : "unreachable at"} {hm(row.source.as_of)}</div>
            </div>
          )}
        </div>
      ))}
    </>
  );
}

interface NeedsProps {
  items: Need[];
  complete: boolean;
  /** Inline recorder for one item; absent where nothing can be posted. */
  recorder?: (item: Need, target: string) => ReactNode;
  /** Extra detail under one item (the project page's asset boards). */
  extra?: (item: Need) => ReactNode;
}

export function NeedsYou({ items, complete, recorder, extra }: NeedsProps) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className={items.length ? "card needsyou" : "card"}>
      <ul className="items">
        {items.map((i) => {
          const target = targetOf(i.url);
          return (
            <li className="item need" key={i.url}>
              <Ext className="item-title" href={i.url}>{i.title}</Ext>
              <div><b>Asked of you:</b> {i.ask}</div>
              <div><b>Waits on it:</b> {i.blocks}</div>
              {i.note && <div className="asof">{i.note}</div>}
              {i.links.length > 0 && (
                <div className="asof links">{i.links.map((l) => <Ext key={l.url} href={l.url}>{l.title}</Ext>)}</div>
              )}
              {extra?.(i)}
              <div className="asof">
                {i.at && `${day(i.at)} · `}<Ext href={i.url}>{i.label}</Ext><Read source={i} />
              </div>
              {recorder && target && (
                <>
                  <button aria-expanded={open === i.url} onClick={() => setOpen(open === i.url ? null : i.url)}>
                    {open === i.url ? "Close" : "Respond…"}
                  </button>
                  {open === i.url && recorder(i, target)}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {/* Unknown is not zero. */}
      {!complete && <p className="empty down">Incomplete: some records were unreachable.</p>}
      {complete && items.length === 0 && <p className="empty">Nothing in the tracked records is waiting for you.</p>}
    </div>
  );
}

const ago = (s: number) =>
  s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`;

function status(s: Session): string {
  const quiet = s.age_s === null ? "" : ` ${ago(s.age_s)}`;
  if (s.phase === "active") return `working · active${quiet} ago`;
  if (s.phase === "waiting") return `${s.state} · since${quiet} ago`;
  if (s.phase === "done") return `finished${quiet} ago`;
  return s.age_s === null ? "idle · no activity time" : `idle · quiet for${quiet}`;
}

function SessionLine({ s }: { s: Session }) {
  return (
    <li className="session">
      <span className={s.phase === "active" ? "dot on" : "dot"} />
      <b>{s.task ?? "No task title reported"}</b>
      <div className="asof">
        {status(s)} · {s.agent} in {s.workspace} ({s.repo}){s.pr !== null && ` · PR #${s.pr}`}
      </div>
    </li>
  );
}

/** Who is on one workstream. Undefined while the runtime has not answered. */
function Floor({ builders, stream }: { builders?: Builders; stream: Workstream }) {
  if (!builders) return <p className="empty">Asking the runtime…</p>;
  if (!builders.configured) return <p className="empty">No agent runtime is configured.</p>;
  if (!builders.ok) return <p className="empty down">Runtime unreachable at {hm(builders.as_of)}: who is building is unknown.</p>;
  const all = builders.workstreams[stream.id] ?? [];
  const busy = all.filter((s) => s.phase === "active" || s.phase === "waiting");
  const rest = all.filter((s) => !busy.includes(s));
  return (
    <>
      <ul className="items">{busy.map((s, n) => <SessionLine key={n} s={s} />)}</ul>
      {busy.length === 0 && <p className="empty">Nobody is actively building right now.</p>}
      {rest.length > 0 && (
        <details className="more">
          <summary>Idle or finished in the last day ({rest.length})</summary>
          <ul className="items">{rest.map((s, n) => <SessionLine key={n} s={s} />)}</ul>
        </details>
      )}
      <p className="empty asof">
        Local runtime, as of {hm(builders.as_of)}{builders.truncated && " · listing truncated"}
      </p>
      {stream.built && (
        <p className="empty asof">
          <Ext href={stream.built.url}>{stream.built.title} on {stream.built.label}</Ext> · as of {hm(stream.built.as_of)}
        </p>
      )}
    </>
  );
}

function Entry({ item }: { item: Item }) {
  return (
    <li className="item">
      {item.group === "superseded" && <span className="tag">SUPERSEDED</span>}
      <Ext className="item-title" href={item.url}>{item.title}</Ext>
      <div className="asof">
        {item.note}{item.at && ` · ${day(item.at)}`} · <Ext href={item.url}>{item.label}</Ext><Read source={item} />
      </div>
    </li>
  );
}

const GROUPS: [string, string][] = [
  ["open", "Open pull requests"],
  ["draft", "Drafts, no approval asked"],
  ["approved", "Approval recorded"],
  ["waiting", "Your decisions awaiting a reply"],
  ["gap", "Gaps in what this page can see"],
  ["superseded", "Superseded, not current"],
];

/** Every other record, once, with one status. */
function Records({ items, complete }: { items: Item[]; complete: boolean }) {
  const list = (some: Item[]) => (
    <ul className="items">{some.map((i) => <Entry key={`${i.url}${i.title}`} item={i} />)}</ul>
  );
  return (
    <div className="records">
      {GROUPS.map(([group, label]) => {
        const some = items.filter((i) => i.group === group);
        return some.length > 0 && (
          <details className="more" key={group} data-group={group}>
            <summary>{label} ({some.length}{complete ? "" : "+"})</summary>
            {list(some.slice(0, SHOWN))}
            {some.length > SHOWN && (
              <details className="more">
                <summary>Show {some.length - SHOWN} more</summary>
                {list(some.slice(SHOWN))}
              </details>
            )}
          </details>
        );
      })}
    </div>
  );
}

export interface ViewProps {
  builders?: Builders;
  model: Model;
  scope: string | null;                    // a workstream id, or null for home
  projectTitle: string;
  onOpenWorkstream: (id: string) => void;
  onOpenProject: () => void;
  recorder?: NeedsProps["recorder"];
}

export function DashboardView({ model, builders, scope, projectTitle, onOpenWorkstream, onOpenProject, recorder }: ViewProps) {
  const streams = scope ? model.workstreams.filter((w) => w.id === scope) : model.workstreams;

  return (
    <>
      {model.failures.length > 0 && (
        <section id="failures" aria-label="Unreachable records">
          <div className="card needsyou"><ul className="items">
            {model.failures.map((f) => <Entry key={f.title} item={f} />)}
          </ul></div>
        </section>
      )}

      {streams.map((w) => (
        <section id={`ws-${w.id}`} aria-label={w.name} key={w.id}>
          <div className="card stream">
            <div className="stream-head">
              {scope ? <b>{w.name}</b>
                : <button className="link" onClick={() => onOpenWorkstream(w.id)}>{w.name} →</button>}
              <span className={w.needs_you || !w.complete ? "count hot" : "count"}>
                {w.complete ? `${w.needs_you} need you` : `at least ${w.needs_you} need you`}
              </span>
            </div>
            {w.purpose && <p className="purpose">{w.purpose}</p>}
            {w.state && <div className="asof">{w.state}</div>}

            <h3 className="kicker">NOW</h3>
            <Rows rows={w.timeline.now} />
            {w.timeline.now.length === 0 && <p className="empty">{w.complete ? "Nothing recorded as current." : "Unknown."}</p>}
            <h3 className="kicker">NEXT</h3>
            <Rows rows={w.timeline.next} />
            {w.timeline.next.length === 0 && <p className="empty">{w.complete ? "Nothing queued in the records." : "Unknown."}</p>}
            <h3 className="kicker">LATER · DIRECTION ONLY</h3>
            <p className="later">{w.timeline.later ?? "No later direction is recorded."}</p>
            {w.project && (
              <button className="project" onClick={onOpenProject}>Project: {projectTitle} — open →</button>
            )}

            <h3 className="kicker">NEEDS YOU</h3>
            <NeedsYou items={model.attention.filter((i) => i.ws === w.id)} complete={w.complete} recorder={recorder} />

            <h3 className="kicker">BUILDERS</h3>
            <Floor builders={builders} stream={w} />

            <h3 className="kicker">ALL OTHER RECORDS</h3>
            <Records items={model.records.filter((i) => i.ws === w.id)} complete={w.complete} />
          </div>
        </section>
      ))}
      {!scope && builders?.ok && builders.elsewhere_active > 0 && (
        <p className="later">{builders.elsewhere_active} agent sessions on other projects.</p>
      )}
    </>
  );
}
