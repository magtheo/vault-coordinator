/** The app's home: dashboard → workstream → project view, on the URL hash so
 * Back restores the view and scroll position. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdvisorPane } from "./Advisor";
import { DashboardView, type Builders, type Model } from "./DashboardView";
import { Overview, Recorder, request, type Page, type Seed } from "./Overview";

export function Dashboard() {
  const [hash, setHash] = useState(window.location.hash);
  const [discuss, setDiscuss] = useState(false);
  const [seed, setSeed] = useState<(Seed & { n: number }) | undefined>();
  const [questions, setQuestions] = useState<Record<string, string>>({});
  const scroll = useRef<Record<string, number>>({});
  const current = useRef(hash);

  useEffect(() => {
    document.body.classList.add("overview-theme");
    const changed = () => {
      scroll.current[current.current] = window.scrollY;
      current.current = window.location.hash;
      setDiscuss(false);
      setHash(window.location.hash);
    };
    window.addEventListener("hashchange", changed);
    return () => {
      window.removeEventListener("hashchange", changed);
      document.body.classList.remove("overview-theme");
    };
  }, []);
  useLayoutEffect(() => window.scrollTo(0, scroll.current[hash] ?? 0), [hash]);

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

  if (hash === "#/project") return <Overview onBack={back} />;

  const scope = hash.startsWith("#/ws/") ? decodeURIComponent(hash.slice(5)) : null;
  const model = q.isError ? undefined : q.data;
  const stream = model?.workstreams.find((w) => w.id === scope);
  const items = model
    ? [...model.attention, ...model.tasks, ...model.planning, ...model.build, ...model.questions]
        .filter((i) => !scope || i.ws === scope)
    : [];
  const respond = (next: Seed) => {
    setSeed({ ...next, n: Date.now() });
    setDiscuss(false);
    setTimeout(() => document.getElementById("record")?.scrollIntoView(), 0);
  };
  const title = stream?.name ?? "everything";

  return (
    <div className="ov">
      {scope && <button className="back" onClick={back}>← Dashboard</button>}
      <div className="head">
        <h1>{stream?.name ?? "Dashboard"}</h1>
        <div>
          <button onClick={() => { q.refetch(); floor.refetch(); }} disabled={q.isFetching}>{q.isFetching ? "Reading…" : "Refresh"}</button>
          <button onClick={() => setDiscuss(true)} disabled={!model}>Discuss</button>
        </div>
      </div>

      {q.isError ? (
        <div className="card needsyou"><p>
          <b>Dashboard unreachable at {new Date(q.errorUpdatedAt).toLocaleTimeString("en-GB")}.</b>{" "}
          {(q.error as Error).message}
        </p></div>
      ) : model ? (
        <DashboardView model={model} builders={builders} scope={scope} projectTitle={page.data?.title ?? "overview"}
          onOpenWorkstream={(id) => go(`#/ws/${encodeURIComponent(id)}`)}
          onOpenProject={() => go("#/project")}
          onRespond={(target) => respond({ target, template: null, text: "" })} />
      ) : <p className="later">Reading GitHub records…</p>}

      <div id="record">
        {page.data && <Recorder key={seed?.n ?? 0} targets={page.data.targets} seed={seed} />}
      </div>

      <footer>
        Every item links to its record. This page records decisions as comments. It cannot merge, close or dispatch anything.
      </footer>

      {discuss && (
        <AdvisorPane key={scope ?? "all"} title={title} items={items}
          draft={questions[scope ?? ""] ?? ""}
          onDraft={(v) => setQuestions({ ...questions, [scope ?? ""]: v })}
          onClose={() => setDiscuss(false)} onPrepare={respond} />
      )}
    </div>
  );
}
