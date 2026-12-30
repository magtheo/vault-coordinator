/** Overview as controller (M0): live GitHub records (read by the server
 * through `gh`) plus a two-step decision recorder. Comments only. */
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchJson } from "../api";
import "./overview.css";

interface Source { label: string; url: string; ok: boolean; as_of: string }
interface Comment { author: string; at: string; url: string; headline: string }
interface Ack { state: "waiting" | "responded"; author?: string; at?: string; url?: string; same_account_later: number }
interface Row {
  title: string; sub: string | null; status: "done" | "doing" | "todo" | "unknown";
  when_label: string | null; when: string | null; source: Source;
  evidence: (Source & { state: string | null })[];
}
interface Board { url: string; ref: string; path: string; name: string }
interface Item { source: Source; title: string | null; state: string | null; latest_at: string | null }
interface Data {
  generated_at: string;
  cycle: { source: Source; approved_at: string | null; approval_url: string | null; goal: string | null };
  rows: Row[];
  review: { source: Source; state: string | null; batches: Comment[]; latest: Comment | null; acceptances: Comment[]; boards: Board[] };
  design: { source: Source; approved_at: string | null; approval_url: string | null; approved: string | null; limit: string | null; boundary: string | null };
  later: { source: Source };
  decisions: { repo: string; number: number; url: string; ok: boolean; fetched_at: string; decision: Comment | null; ack: Ack | null }[];
}
export interface Page {
  title: string; mission: string; cycle_heading: string; design_heading: string; later_text: string;
  targets: [string, string][]; review_lead: string; review_name: string; tracking_heading: string;
}
interface Posted { url: string; repo: string; number: number; login: string; posted_at: string }
interface Preview { login: string; repo: string; number: number; body: string; revision: string }

const TEMPLATES = ["Approve", "Request changes", "Reject"];
const STORE = "vc_decisions";

export const hm = (iso: string | number) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const stamp = (iso: string) => `${day(iso)} ${hm(iso)}`;

export const request = <T,>(url: string, init?: RequestInit) =>
  fetchJson<T>(url, { signal: AbortSignal.timeout(45_000), cache: "no-store", ...init });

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

export function Overview({ onBack }: { onBack?: () => void }) {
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
        <button onClick={() => { q.refetch(); queryClient.refetchQueries({ queryKey: ["overview-tracking"] }); }} disabled={q.isFetching}>
          {q.isFetching ? "Reading…" : "Refresh"}
        </button>
      </div>
      <p className="mission">{page.data.mission}</p>

      {q.isError ? (
        <div className="card needsyou"><div className="ny-lead">
          <b>Overview unreachable at {hm(q.errorUpdatedAt)}.</b> {(q.error as Error).message}
        </div></div>
      ) : q.data ? <Records data={q.data} page={page.data} /> : <p className="later">Reading GitHub records…</p>}

      <Recorder targets={page.data.targets} />

      <Tracking heading={page.data.tracking_heading} />

      {q.data && !q.isError && <OlderDecisions data={q.data} />}

      <footer>
        {q.data && !q.isError && <>Read from GitHub at {stamp(q.data.generated_at)}; every line links to its record. </>}
        This page records decisions as comments. It cannot merge, close or dispatch anything.
      </footer>
    </div>
  );
}

const CHIP = { done: "✓", doing: "→", todo: "○", unknown: "?" };

function Records({ data, page }: { data: Data; page: Page }) {
  const { cycle, rows, review, design, later } = data;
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
          {rows.map((row) => (
            <div className="row" key={row.title} data-status={row.status}>
              <div className={`chip ${row.status}`}>{CHIP[row.status]}</div>
              <div className="main">
                <div className="title">{row.title}</div>
                {row.sub && <div className="sub">{row.sub}</div>}
                {row.evidence.length > 0 && (
                  <details>
                    <summary>evidence</summary>
                    {row.evidence.map((ev) => (
                      <div key={ev.url}><AsOf source={ev} />{ev.state && ` · ${ev.state}`}</div>
                    ))}
                  </details>
                )}
                {row.status === "doing" && row.when && <div className="sub">updated {stamp(row.when)}</div>}
              </div>
              <div className="meta">
                <div>
                  {row.status === "done" && row.when ? `${day(row.when)} · `
                    : row.status === "doing" ? "in progress · "
                    : row.when_label && `${row.when_label} · `}
                  <Ext href={row.source.url}>{row.source.label}</Ext>
                </div>
                {row.source.ok
                  ? <div>as of {hm(row.source.as_of)}</div>
                  : <div className="down">unreachable at {hm(row.source.as_of)}</div>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <p className="kicker">NEEDS YOU</p>
        <div className="card needsyou">
          {!review.source.ok ? <div className="ny-lead"><AsOf source={review.source} /></div> : (
            <>
              <div className="ny-lead">
                <b>{page.review_lead}</b> {review.batches.length} "batch ready" comments; the review is {review.state}.{" "}
                {review.acceptances.length === 0
                  ? "Nothing has been accepted yet: there is no stage-2 acceptance comment."
                  : <>Possible stage-2 acceptance recorded: <Ext href={review.acceptances[0].url}>check it</Ext>.</>}
              </div>
              <div className="boards">
                {review.boards.map((b) => <Thumb key={b.url} board={b} />)}
              </div>
              <div className="ny-items">
                {review.batches.map((b) => (
                  <div key={b.url}><Ext href={b.url}>{b.headline.split(" (")[0]}</Ext> · {stamp(b.at)}</div>
                ))}
                {review.latest && (
                  <div className="latest">Latest: <Ext href={review.latest.url}>{review.latest.headline.split(" (")[0]}</Ext> · {stamp(review.latest.at)}</div>
                )}
                <AsOf source={review.source} />
              </div>
            </>
          )}
          <Ext className="cta" href={review.source.url}>Open the review — {page.review_name} →</Ext>
        </div>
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
        <figcaption>{board.name}{q.isError && " — image unreachable"}</figcaption>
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

export function Recorder({ targets, seed }: { targets: [string, string][]; seed?: Seed }) {
  // A seed (from "prepare") only fills the draft; posting still takes both steps.
  const known = !seed || targets.some(([v]) => v === seed.target);
  const [target, setTarget] = useState(seed ? (known ? seed.target : "") : targets[0][0]);
  const [custom, setCustom] = useState(known ? "" : seed!.target);
  const [template, setTemplate] = useState(seed?.template ?? "");
  const [text, setText] = useState(seed?.text ?? "");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [posted, setPosted] = useState<Posted[]>(loadPosted);

  const draft = { target: target || custom, template: template || null, text };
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

  return (
    <section>
      <p className="kicker">RECORD A DECISION</p>
      <div className="card form">
        <label>Target
          <select value={target} onChange={edit(setTarget)} disabled={busy}>
            {targets.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            <option value="">Other (repo#number)…</option>
          </select>
        </label>
        {!target && (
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
          <textarea rows={3} value={text} onChange={edit(setText)} disabled={busy} />
        </label>

        {preview ? (
          <div className="confirm" role="alertdialog">
            <b>Post this comment as {preview.login} on {preview.repo}#{preview.number}?</b>
            <pre>{preview.body.replace("<!-- vc-decision -->", "").trim()}</pre>
            <p className="asof">One comment. It does not approve a pull request or start any work.</p>
            <button className="cta" onClick={confirm} disabled={busy}>{busy ? "Posting…" : "Post"}</button>
            <button onClick={() => setPreview(null)} disabled={busy}>Back</button>
          </div>
        ) : (
          <button className="cta" onClick={review} disabled={busy || (!template && !text.trim())}>
            Review before posting
          </button>
        )}
        {error && <div className="down" role="alert">{error}</div>}
      </div>
      {posted.map((p) => <PostedCard key={p.url} posted={p} />)}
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
