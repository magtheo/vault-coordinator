/** The app's home: dashboard → workstream → project view, on the URL hash so
 * Back restores the view and scroll position. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdvisorPane, type AdvisorStatus } from "./Advisor";
import { DashboardView, NeedsYou, type Builders, type Model, type Need } from "./DashboardView";
import { Overview, Recorder, request, scopeTargets, type Page, type Seed } from "./Overview";

export function Dashboard() {
  const [hash, setHash] = useState(window.location.hash);
  const [advising, setAdvising] = useState(false);
  const [seed, setSeed] = useState<(Seed & { n: number }) | undefined>();
  const [questions, setQuestions] = useState<Record<string, string>>({});
  const scroll = useRef<Record<string, number>>({});
  const current = useRef(hash);

  useEffect(() => {
    document.body.classList.add("overview-theme");
    const changed = () => {
      // History traversal between pathnames fires popstate without a
      // hashchange (Chromium), so this runs for both events; when the
      // hash did not actually move there is nothing to resync, and the
      // early return keeps the scroll restore from running twice.
      if (window.location.hash === current.current) return;
      scroll.current[current.current] = window.scrollY;
      current.current = window.location.hash;
      setAdvising(false);
      setSeed(undefined);
      setHash(window.location.hash);
    };
    window.addEventListener("hashchange", changed);
    window.addEventListener("popstate", changed);
    return () => {
      window.removeEventListener("hashchange", changed);
      window.removeEventListener("popstate", changed);
      document.body.classList.remove("overview-theme");
    };
  }, []);
  // A block body: newer browsers return a Promise from scrollTo, which React
  // would try to call as the effect's cleanup.
  useLayoutEffect(() => { window.scrollTo(0, scroll.current[hash] ?? 0); }, [hash]);

  const page = useQuery({
    queryKey: ["overview-page"], queryFn: () => request<Page>("/api/overview/page"),
    retry: false, networkMode: "always",
  });
  // Same rule as the project view: no cache, no retry, no stale-as-fresh.
  const q = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => request<Model>("/api/overview/dashboard", { signal: AbortSignal.timeout(20_000) }),
    staleTime: 0, gcTime: 0, retry: false, networkMode: "always",
    refetchOnWindowFocus: false, refetchOnReconnect: false,
  });

  const advisor = useQuery({
    queryKey: ["advisor"], queryFn: () => request<AdvisorStatus>("/api/overview/advisor"),
    retry: false, networkMode: "always",
  });

  const floor = useQuery({
    queryKey: ["builders"],
    queryFn: () => request<Builders>("/api/overview/builders", { signal: AbortSignal.timeout(10_000) }),
    staleTime: 0, gcTime: 0, retry: false, networkMode: "always",
    refetchOnWindowFocus: false, refetchOnReconnect: false,
  });
  // A failed request is "unreachable", never the previous answer.
  const builders: Builders | undefined = floor.isError
    ? { configured: true, ok: false, error: null, as_of: new Date(floor.errorUpdatedAt).toISOString(),
        workstreams: {}, elsewhere_active: 0, truncated: false }
    : floor.data;

  const go = (to: string) => { window.location.hash = to; };
  const back = () => (window.history.length > 1 ? window.history.back() : go(""));

  const onProject = hash === "#/project";
  const scope = onProject ? page.data?.workstreams.find((w) => w.project)?.id ?? null
    : hash.startsWith("#/ws/") ? decodeURIComponent(hash.slice(5)) : null;
  const model = q.isError ? undefined : q.data;
  const stream = page.data?.workstreams.find((w) => w.id === scope);
  const items = model
    ? [...model.attention, ...model.records].filter((i) => !scope || i.ws === scope)
    : [];
  const prepare = (next: Seed) => {
    setSeed({ ...next, n: Date.now() });
    setAdvising(false);
    setTimeout(() => document.getElementById("record")?.scrollIntoView(), 0);
  };
  const recorder = (item: Need, target: string) => <Recorder fixed={{ target, title: item.title }} />;
  const off = advisor.data && !advisor.data.ready;
  const advisorButton = (
    <button onClick={() => setAdvising(true)} disabled={!model}>Advisor{off ? " · off" : ""}</button>
  );
  const unreachable = q.isError && (
    <div className="card needsyou"><p>
      <b>Dashboard unreachable at {new Date(q.errorUpdatedAt).toLocaleTimeString("en-GB")}.</b>{" "}
      {(q.error as Error).message}
    </p></div>
  );
  const pane = advising && (
    <AdvisorPane key={scope ?? "all"} title={stream?.name ?? "everything"} items={items} status={advisor.data}
      draft={questions[scope ?? ""] ?? ""}
      onDraft={(v) => setQuestions({ ...questions, [scope ?? ""]: v })}
      onClose={() => setAdvising(false)} onPrepare={prepare} />
  );

  if (onProject) {
    return (
      <>
        <Overview onBack={back} actions={advisorButton} seed={seed}
          needs={(extra) => unreachable || (!model ? <div className="card"><p className="empty">Reading GitHub records…</p></div> : (
            <NeedsYou items={model.attention.filter((i) => i.ws === scope)}
              complete={model.workstreams.find((w) => w.id === scope)?.complete ?? model.complete}
              recorder={recorder} extra={(i) => i.kind === "review" && extra} />
          ))} />
        {pane && <div className="ov">{pane}</div>}
      </>
    );
  }

  return (
    <div className="ov">
      {scope && <button className="back" onClick={back}>← Dashboard</button>}
      <div className="head">
        <h1>{stream?.name ?? "Dashboard"}</h1>
        <div>
          <button onClick={() => { q.refetch(); floor.refetch(); }} disabled={q.isFetching}>{q.isFetching ? "Reading…" : "Refresh"}</button>
          {advisorButton}
        </div>
      </div>
      {off && <p className="asof">The advisor is off: no model is chosen or wired. Nothing is sent to any model.</p>}

      {unreachable || (model ? (
        <DashboardView model={model} builders={builders} scope={scope} projectTitle={page.data?.title ?? "overview"}
          onOpenWorkstream={(id) => go(`#/ws/${encodeURIComponent(id)}`)}
          onOpenProject={() => go("#/project")}
          recorder={recorder} />
      ) : page.data ? page.data.workstreams.filter((w) => !scope || w.id === scope).map((w) => (
        // First paint: who is who, before any record has been read.
        <section key={w.id}>
          <div className="card stream">
            <b>{w.name}</b>
            {w.purpose && <p className="purpose">{w.purpose}</p>}
            <p className="empty">Reading GitHub records…</p>
          </div>
        </section>
      )) : <p className="later">{page.isError ? (page.error as Error).message : "Loading…"}</p>)}

      {page.data && (model || q.isError) && (
        <div id="record">
          <Recorder key={`${scope}-${seed?.n ?? 0}`} targets={scopeTargets(page.data, scope)}
            seed={seed} titles={model?.titles} />
        </div>
      )}

      <footer>
        Every item links to its record. This page records decisions as comments. It cannot merge, close or dispatch anything.
      </footer>

      {pane}
    </div>
  );
}
