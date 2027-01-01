/** Overview as controller (M0): live GitHub records (read by the server
 * through `gh`) plus a two-step decision recorder. Comments only. */
import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchJson } from "../api";
import { Rows, type TimelineRow } from "./DashboardView";
import "./overview.css";

interface Source { label: string; url: string; ok: boolean; as_of: string }
interface Comment { author: string; at: string; url: string; headline: string }
interface Ack { state: "waiting" | "responded"; author?: string; at?: string; url?: string; same_account_later: number }
interface Board { url: string; ref: string; path: string; name: string }
interface Item { source: Source; title: string | null; state: string | null; latest_at: string | null }
interface Data {
  generated_at: string;
  cycle: { source: Source; approved_at: string | null; approval_url: string | null; goal: string | null };
  rows: TimelineRow[];
  review: { source: Source; state: string | null; batches: Comment[]; latest: Comment | null; acceptances: Comment[]; boards: Board[] };
  design: { source: Source; approved_at: string | null; approval_url: string | null; approved: string | null; limit: string | null; boundary: string | null };
  later: { source: Source };
  decisions: { repo: string; number: number; url: string; ok: boolean; fetched_at: string; decision: Comment | null; ack: Ack | null }[];
}
export interface Page {
  title: string; mission: string; cycle_heading: string; design_heading: string; later_text: string;
  targets: [string, string][]; review_lead: string; review_name: string; tracking_heading: string;
  workstreams: { id: string; name: string; purpose: string; project: boolean; repos: string[] }[];
}
interface Posted { url: string; repo: string; number: number; login: string; posted_at: string }
interface Preview { login: string; repo: string; number: number; body: string; title: string; revision: string }

const TEMPLATES = ["Approve", "Request changes", "Reject"];
const STORE = "vc_decisions";

export const hm = (iso: string | number) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const stamp = (iso: string) => `${day(iso)} ${hm(iso)}`;

/** Messages a person can act on, instead of "Failed to fetch" or "502: …". */
export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  try {
    return await fetchJson<T>(url, { signal: AbortSignal.timeout(45_000), cache: "no-store", ...init });
  } catch (e) {
    const { name, message } = e as Error;
    // A lost connection during the post leaves the outcome unknown.
    const unsure = url === "/api/overview/decision"
      ? " The comment may or may not have been posted: check the record before retrying." : "";
    if (name === "TimeoutError") throw new Error(`The dashboard server did not answer in time.${unsure}`);
    if (e instanceof TypeError) throw new Error(`Could not reach the dashboard server. Check that it is still running.${unsure}`);
    throw new Error(message.replace(/^\d{3}: /, ""));
  }
}

export const post = <T,>(url: string, body: unknown) =>
  request<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-VC-Overview": "1" },
    body: JSON.stringify(body),
  });

/** Every live line carries this: link to the record + when it was read. */
function AsOf({ source }: { source: Source }) {
  return (
    <span className="asof">
      <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a>
      {source.ok
        ? <> · as of {hm(source.as_of)}</>
        : <b className="down"> · unreachable at {hm(source.as_of)}</b>}
    </span>
  );
}

const Ext = ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className={className}>{children}</a>
);

interface Slots {
  onBack?: () => void;
  /** The shared needs-you list; the argument adds this page's review detail. */
  needs: (reviewExtra: ReactNode) => ReactNode;
  actions?: ReactNode;
  seed?: Seed & { n: number };
}

export function Overview({ onBack, needs, actions, seed }: Slots) {
  const queryClient = useQueryClient();
  const page = useQuery({
    queryKey: ["overview-page"],
    queryFn: () => request<Page>("/api/overview/page"),
    retry: false, networkMode: "always",
  });

  // No cache, no retry: a failed read must never leave old data looking live.
  const q = useQuery({
    queryKey: ["overview"],
    queryFn: () => request<Data>("/api/overview", { signal: AbortSignal.timeout(15_000) }),
    staleTime: 0, gcTime: 0, retry: false, networkMode: "always",
    refetchOnWindowFocus: false, refetchOnReconnect: false,
  });

  if (!page.data) {
    return (
      <div className="ov">
        <p className={page.isError ? "down" : "later"}>
          {page.isError ? `Overview unavailable: ${(page.error as Error).message}` : "Loading…"}
        </p>
      </div>
    );
  }

  return (
    <div className="ov">
      {onBack && <button className="back" onClick={onBack}>← Dashboard</button>}
      <div className="head">
        <h1>{page.data.title}</h1>
        <div>
          <button onClick={() => {
            q.refetch();
            queryClient.refetchQueries({ queryKey: ["overview-tracking"] });
            queryClient.refetchQueries({ queryKey: ["dashboard"] });
          }} disabled={q.isFetching}>
            {q.isFetching ? "Reading…" : "Refresh"}
          </button>
          {actions}
        </div>
      </div>
      <p className="mission">{page.data.mission}</p>

      {q.isError ? (
        <div className="card needsyou"><div className="ny-lead">
          <b>Overview unreachable at {hm(q.errorUpdatedAt)}.</b> {(q.error as Error).message}
        </div></div>
      ) : q.data ? <Records data={q.data} page={page.data} needs={needs} />
        : <Skeleton names={["Now", "Needs you", "Being designed", "Later"]} />}

      {(q.data || q.isError) && (
        <div id="record">
          <Recorder key={seed?.n ?? 0} seed={seed}
            targets={scopeTargets(page.data, page.data.workstreams.find((w) => w.project)?.id ?? null)} />
        </div>
      )}

      <Tracking heading={page.data.tracking_heading} />

      {q.data && !q.isError && <OlderDecisions data={q.data} />}

      <footer>
        {q.data && !q.isError && <>Read from GitHub at {stamp(q.data.generated_at)}; every line links to its record. </>}
        This page records decisions as comments. It cannot merge, close or dispatch anything.
      </footer>
    </div>
  );
}

export function Skeleton({ names }: { names: string[] }) {
  return (
    <>
      {names.map((n) => (
        <section key={n}>
          <p className="kicker">{n.toUpperCase()}</p>
          <div className="card"><p className="empty">Reading GitHub records…</p></div>
        </section>
      ))}
    </>
  );
}

function Records({ data, page, needs }: { data: Data; page: Page; needs: Slots["needs"] }) {
  const { cycle, rows, review, design, later } = data;
  const boards = (
    <>
      <div className="boards">
        {review.boards.map((b) => <Thumb key={b.url} board={b} />)}
      </div>
      {review.latest && (
        <div className="asof">
          Latest comment: <Ext href={review.latest.url}>{review.latest.headline.split(" (")[0]}</Ext> · {stamp(review.latest.at)}
        </div>
      )}
    </>
  );
  return (
    <>
      <section>
        <p className="kicker">
          NOW — {page.cycle_heading} ·{" "}
          {!cycle.source.ok ? "APPROVAL UNREACHABLE"
            : cycle.approved_at ? <Ext href={cycle.approval_url!}>APPROVED BY YOU, {day(cycle.approved_at).toUpperCase()}</Ext>
            : "NO APPROVAL COMMENT FOUND"}
        </p>
        <div className="card">
          <div className="goal">
            {cycle.goal ? `Cycle goal: ${cycle.goal}. ` : ""}<AsOf source={cycle.source} />
          </div>
          <Rows rows={rows} />
        </div>
      </section>

      <section>
        <p className="kicker">NEEDS YOU</p>
        {needs(boards)}
      </section>

      <section>
        <p className="kicker">
          BEING DESIGNED ·{" "}
          {!design.source.ok ? "UNREACHABLE"
            : design.approved_at ? `DIRECTION APPROVED BY YOU, ${day(design.approved_at).toUpperCase()} ${hm(design.approved_at)}`
            : "NO APPROVAL COMMENT FOUND"}
        </p>
        <div className="card">
          <div className="d-line">
            <b>{page.design_heading}</b> {design.approved} {design.limit}
          </div>
          {design.boundary && <div className="d-line">{design.boundary}</div>}
          <div className="d-line">
            {design.approval_url && <><Ext href={design.approval_url}>Read the approval →</Ext>{" "}</>}
            <AsOf source={design.source} />
          </div>
        </div>
      </section>

      <section>
        <p className="kicker">LATER · DIRECTION ONLY, NOT COMMITTED</p>
        <div className="later">{page.later_text} <AsOf source={later.source} /></div>
      </section>
    </>
  );
}

function Thumb({ board }: { board: Board }) {
  const q = useQuery({
    queryKey: ["overview-board", board.url],
    queryFn: () => request<{ src: string }>(
      `/api/overview/board?${new URLSearchParams({ ref: board.ref, path: board.path })}`),
    retry: false,
  });
  return (
    <figure>
      <Ext href={board.url}>
        {q.data && <img src={q.data.src} alt={board.name} />}
        <figcaption>{board.name}{q.isError && " — image could not be read from GitHub (tried twice)"}</figcaption>
      </Ext>
    </figure>
  );
}

function age(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  return min < 60 ? `${min} min` : min < 2880 ? `${Math.round(min / 60)} h` : `${Math.round(min / 1440)} d`;
}

function Tracking({ heading }: { heading: string }) {
  const q = useQuery({
    queryKey: ["overview-tracking"],
    queryFn: () => request<Item[]>("/api/overview/tracking"),
    staleTime: 0, gcTime: 0, retry: false, networkMode: "always", refetchOnWindowFocus: false,
  });
  return (
    <section>
      <p className="kicker">{heading}</p>
      <div className="card">
        {q.isError ? <div className="d-line down">unreachable at {hm(q.errorUpdatedAt)}</div>
          : !q.data ? <div className="d-line">Reading…</div>
          : q.data.map((i) => (
            <div className="d-line" key={i.source.url}>
              {i.title && <><b>{i.title}</b> · {i.state} · {i.latest_at ? `latest comment ${age(i.latest_at)} ago` : "no comments"}<br /></>}
              <AsOf source={i.source} />
            </div>
          ))}
      </div>
    </section>
  );
}

function AckLine({ ack }: { ack: Ack }) {
  if (ack.state === "responded") {
    return (
      <div className="ack responded">
        <Ext href={ack.url!}>responded — {ack.author} at {hm(ack.at!)}</Ext> ({day(ack.at!)})
      </div>
    );
  }
  return (
    <div className="ack waiting">
      waiting for lead
      {ack.same_account_later > 0 &&
        <span className="sub"> · {ack.same_account_later} later comment(s) from the same account, not counted</span>}
    </div>
  );
}

function OlderDecisions({ data }: { data: Data }) {
  return (
    <section>
      <p className="kicker">YOUR EARLIER DECISIONS · LATEST PER ISSUE</p>
      <div className="card">
        {data.decisions.map((d) => {
          const source = { label: `${d.repo.split("/")[1]} #${d.number}`, url: d.url, ok: d.ok, as_of: d.fetched_at };
          return (
            <div className="d-line" key={d.url}>
              {d.decision
                ? <><Ext href={d.decision.url}>{d.decision.headline}</Ext> · {stamp(d.decision.at)}<AckLine ack={d.ack!} /></>
                : d.ok && "No owner-decision comment found. "}
              <AsOf source={source} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function loadPosted(): Posted[] {
  try { return JSON.parse(localStorage.getItem(STORE) ?? "[]"); } catch { return []; }
}

export interface Seed { target: string; template: string | null; text: string }

/** The record choices for one workstream; all of them when there is no scope. */
export function scopeTargets(page: Page, scope: string | null) {
  const repos = page.workstreams.find((w) => w.id === scope)?.repos;
  return {
    list: repos ? page.targets.filter(([v]) => repos.includes(v.split("#")[0])) : page.targets,
    // Preselect only inside a workstream: with no scope there is no safe default.
    preselect: !!repos,
  };
}

interface RecorderProps {
  targets?: ReturnType<typeof scopeTargets>;
  /** Answering one item: the target is not a choice and its title stays visible. */
  fixed?: { target: string; title: string };
  seed?: Seed;
  titles?: Record<string, string>;
}

const OTHER = "__other";

export function Recorder({ targets, fixed, seed, titles = {} }: RecorderProps) {
  // A seed (from "prepare") only fills the draft; posting still takes both steps.
  const list = targets?.list ?? [];
  const first = targets?.preselect ? list[0]?.[0] ?? "" : "";
  const [choice, setChoice] = useState(
    seed ? (list.some(([v]) => v === seed.target) ? seed.target : OTHER) : first);
  const [custom, setCustom] = useState(seed?.target ?? "");
  const [template, setTemplate] = useState(seed?.template ?? "");
  const [text, setText] = useState(seed?.text ?? "");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [posted, setPosted] = useState<Posted[]>(loadPosted);

  const target = fixed?.target ?? (choice === OTHER ? custom.trim() : choice);
  const title = fixed?.title ?? titles[target];
  const needsText = template === "Approve" && !text.trim();
  const draft = { target, template: template || null, text };
  const edit = (set: (v: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setPreview(null);
    setError("");
  };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await work(); }
    catch (e) { setError((e as Error).message); setPreview(null); }
    finally { setBusy(false); }
  };

  const review = () => run(async () => {
    setPreview(await post<Preview>("/api/overview/decision/preview", draft));
  });
  const confirm = () => run(async () => {
    const done = await post<Posted>("/api/overview/decision", { ...draft, login: preview!.login, revision: preview!.revision });
    const next = [done, ...posted].slice(0, 5);
    localStorage.setItem(STORE, JSON.stringify(next));
    setPosted(next);
    setPreview(null);
    setText("");
    setTemplate("");
  });

  const mine = fixed ? posted.filter((p) => `${p.repo}#${p.number}` === fixed.target) : posted;

  return (
    <section>
      {!fixed && <p className="kicker">RECORD A DECISION</p>}
      <div className="card form">
        {fixed ? <p>Answering <b>{fixed.title}</b> ({fixed.target})</p> : (
          <label>Target
            <select value={choice} onChange={edit(setChoice)} disabled={busy}>
              <option value="">Choose a record…</option>
              {list.map(([v, label]) => <option key={v} value={v}>{label}{titles[v] ? ` — ${titles[v]}` : ""}</option>)}
              <option value={OTHER}>Other (repo#number)…</option>
            </select>
          </label>
        )}
        {!fixed && choice === OTHER && (
          <label>Repo#number
            <input value={custom} onChange={edit(setCustom)} placeholder="owner/repo#123" disabled={busy} />
          </label>
        )}
        <label>Template
          <select value={template} onChange={edit(setTemplate)} disabled={busy}>
            <option value="">Free text only</option>
            {TEMPLATES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Text
          <textarea rows={3} value={text} onChange={edit(setText)} disabled={busy}
            placeholder={template === "Approve" ? "What exactly are you approving?" : ""} />
        </label>

        {preview ? (
          <div className="confirm" role="alertdialog">
            <b>Post this comment as {preview.login} on {preview.repo}#{preview.number} “{preview.title}”?</b>
            {template === "Approve" && <p>You are approving: <b>{preview.title || title}</b></p>}
            <pre>{preview.body.replace("<!-- vc-decision -->", "").trim()}</pre>
            <p className="asof">One comment. It does not approve a pull request or start any work.</p>
            <button className="cta" onClick={confirm} disabled={busy}>{busy ? "Posting…" : "Post"}</button>
            <button onClick={() => setPreview(null)} disabled={busy}>Back</button>
          </div>
        ) : (
          <>
            {needsText && <p className="asof">An approval needs text: say what you are approving.</p>}
            <button className="cta" onClick={review} disabled={busy || !target || needsText || (!template && !text.trim())}>
              Review before posting
            </button>
          </>
        )}
        {error && <div className="down" role="alert">{error}</div>}
      </div>
      {mine.map((p) => <PostedCard key={p.url} posted={p} />)}
    </section>
  );
}

/** Polls the target issue every 60 s while the page is open. */
function PostedCard({ posted }: { posted: Posted }) {
  const target = `${posted.repo}#${posted.number}`;
  const params = new URLSearchParams({ target, comment_url: posted.url, login: posted.login });
  const q = useQuery({
    queryKey: ["overview-ack", posted.url],
    queryFn: () => request<{ ok: boolean; fetched_at: string; ack: Ack | null; error: string | null }>(
      `/api/overview/ack?${params}`),
    refetchInterval: 60_000, refetchIntervalInBackground: true,
    staleTime: 0, gcTime: 0, retry: false, networkMode: "always",
  });
  return (
    <div className="card posted">
      <div className="d-line">
        <b>{target}</b> · posted {stamp(posted.posted_at)} · <Ext href={posted.url}>your comment</Ext>
        {q.isError ? <div className="down">unreachable at {hm(q.errorUpdatedAt)}</div>
          : !q.data ? <div className="sub">checking…</div>
          : !q.data.ok ? <div className="down">unreachable at {hm(q.data.fetched_at)} — {q.data.error}</div>
          : <><AckLine ack={q.data.ack!} /><div className="sub">as of {hm(q.data.fetched_at)}</div></>}
      </div>
    </div>
  );
}
