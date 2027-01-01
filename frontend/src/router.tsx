import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

/**
 * Cockpit v0 routing (design: docs/agent-interface/cockpit-v0-design.md).
 * Stable client-side routes built from IDs only — never question text,
 * never credentials or transcripts. A reload or a pasted link reopens
 * the same selection; Back (history) restores the previous view, whose
 * list state (search, filters, scroll, collapsed sections) is persisted
 * by the views themselves (see uiState.ts).
 */

export type Route =
  | { name: "home" }
  | { name: "today" }
  | { name: "ask"; id: number; project?: string }
  | { name: "ws" }
  | { name: "workspace"; project: string }
  | { name: "conversations"; project: string }
  | { name: "tasks" }
  | { name: "calendar" }
  | { name: "projects" };

export function parsePath(pathname: string): Route {
  const p = pathname.replace(/\/+$/, "") || "/";
  // "/", /home and the /overview alias are the HOME route: "/" resolves
  // at runtime from the per-device preference (localStorage) with the
  // optional server default as the fallback — one build serves both
  // preferences. The operator dashboard is the default entry; a
  // workstreams-first home is the trial deployment's advertised default.
  if (p === "/" || p === "/home" || p === "/overview") return { name: "home" };
  if (p === "/today") return { name: "today" };
  const scoped = /^\/workstreams\/([a-z0-9-]+)\/ask\/(\d+)$/.exec(p);
  if (scoped) return { name: "ask", project: scoped[1], id: Number(scoped[2]) };
  const ask = /^\/today\/ask\/(\d+)$/.exec(p);
  if (ask) return { name: "ask", id: Number(ask[1]) };
  if (p === "/workstreams") return { name: "ws" };
  const conv = /^\/workstreams\/([^/]+)\/conversations$/.exec(p);
  if (conv) return { name: "conversations", project: decodeURIComponent(conv[1]) };
  const ws = /^\/workstreams\/([^/]+)$/.exec(p);
  if (ws) return { name: "workspace", project: decodeURIComponent(ws[1]) };
  if (p === "/tasks") return { name: "tasks" };
  if (p === "/calendar") return { name: "calendar" };
  if (p === "/projects") return { name: "projects" };
  return { name: "home" };
}

export function routePath(r: Route): string {
  switch (r.name) {
    case "home":
      return "/";
    case "today":
      return "/today";
    case "ask":
      return r.project ? `/workstreams/${encodeURIComponent(r.project)}/ask/${r.id}` : `/today/ask/${r.id}`;
    case "ws":
      return "/workstreams";
    case "workspace":
      return `/workstreams/${encodeURIComponent(r.project)}`;
    case "conversations":
      return `/workstreams/${encodeURIComponent(r.project)}/conversations`;
    case "tasks":
      return "/tasks";
    case "calendar":
      return "/calendar";
    case "projects":
      return "/projects";
  }
}

type RouterValue = {
  route: Route;
  navigate: (path: string, opts?: { replace?: boolean }) => void;
  back: () => void;
};

const RouterContext = createContext<RouterValue | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => parsePath(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(parsePath(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((path: string, opts?: { replace?: boolean }) => {
    // Split the query off before parsing: routes are parsed from the
    // pathname only; the query (for example ?conversation=) rides along.
    // The hash is part of the URL too: the dashboard drives its sub-views
    // from it, so a navigate that carries (or clears) a hash must count
    // as a change and must be announced — pushState alone fires no
    // hashchange, and the dashboard would keep its scoped sub-view.
    const u = new URL(path, window.location.origin);
    const samePath = window.location.pathname === u.pathname && window.location.search === u.search;
    const sameHash = window.location.hash === u.hash;
    if (samePath && sameHash && !opts?.replace) return;
    const next = u.pathname + u.search + u.hash;
    if (opts?.replace) {
      window.history.replaceState(null, "", next);
      setRoute(parsePath(u.pathname));
      return;
    }
    window.history.pushState(null, "", next);
    if (!sameHash) window.dispatchEvent(new Event("hashchange"));
    setRoute(parsePath(u.pathname));
  }, []);

  const back = useCallback(() => {
    window.history.back();
  }, []);

  return (
    <RouterContext.Provider value={{ route, navigate, back }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterValue {
  const v = useContext(RouterContext);
  if (!v) throw new Error("router outside provider");
  return v;
}

/** External link marked with ↗ (never routes; opens in a new context). */
export function Ext({
  href,
  children,
  className,
  style,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
      {children}
    </a>
  );
}
