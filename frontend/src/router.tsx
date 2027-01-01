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
  | { name: "ask"; id: number }
  | { name: "ws" }
  | { name: "workspace"; project: string }
  | { name: "conversations"; project: string }
  | { name: "tasks" }
  | { name: "calendar" }
  | { name: "projects" };

export function parsePath(pathname: string): Route {
  const p = pathname.replace(/\/+$/, "") || "/";
  // Home (the operator dashboard) is the default entry; /overview is the
  // standalone dashboard mount, kept as an alias inside the app.
  if (p === "/" || p === "/home" || p === "/overview") return { name: "home" };
  if (p === "/today") return { name: "today" };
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
      return `/today/ask/${r.id}`;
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
  navigate: (path: string) => void;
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

  const navigate = useCallback((path: string) => {
    if (window.location.pathname === path) return;
    window.history.pushState(null, "", path);
    setRoute(parsePath(path));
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
