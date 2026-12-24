import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getWorkstreamsOverview } from "./workstreams-api";
import { useRouter } from "./router";
import type { WorkstreamsOverview } from "./types";

/**
 * One shared read of the P1-verified workstreams overview, consumed by
 * Today, Workstreams and the question views. Re-fetches on entry and on
 * window focus (returning from an external chat/GitHub link re-reads
 * the source; nothing is dismissed by viewing). Presentation-only
 * derivations live here; every field below exists in the contract.
 */

export type Ask = {
  id?: number;
  url: string;
  text: string;
  session?: string;
  author?: string | null;
  createdAt?: string | null;
  answers?: Array<{
    id?: number;
    url: string;
    createdAt?: string;
    author?: string | null;
    session?: string;
    decisions?: string;
  }>;
  resolvedBy?: { id?: number; url?: string; createdAt?: string } | null;
};

export type SessionLatest = {
  resume?: string;
  createdAt?: string;
  updatedAt?: string | null;
  url?: string;
  author?: string | null;
  findings?: string;
  decisions?: string;
  references?: string;
};

export type SessionRec = {
  session: string;
  attached?: boolean;
  detachedAt?: string | null;
  metadata?: Record<string, string>;
  latest?: SessionLatest | null;
};

export type WsSnapshot = WorkstreamsOverview;

const PROJECT = "kodeverket";

export const CHECKPOINT_LINK =
  "https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/kodeverket.md";
export const REGISTER_LINK = "https://github.com/magtheo/workstreams#readme";

export function isHttp(url: string): boolean {
  return /^https:\/\//.test(url);
}

export function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function issueNumber(issueUrl: string): string {
  const m = /issues\/(\d+)/.exec(issueUrl);
  return m ? m[1] : "";
}

export function fmtTime(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function fmtAge(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (isNaN(ms) || ms < 0) return "";
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

export function absTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return asText(iso);
  return d.toLocaleString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

export function copyText(text: string, onDone: () => void): void {
  void navigator.clipboard?.writeText(text).then(onDone, () => undefined);
}

/** Initials from WORDS only — punctuation and dashes never contribute
 * (the workspace title with its em-dash showed "K—" before). */
export function initialsOf(name: string): string {
  const words = name
    .split(/[\s—–\-_:.,;!?()\[\]#]+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter((w) => w.length > 0);
  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export type WsData = {
  snap: WsSnapshot | null;
  error: string | null;
  failedMessage: string;
  loading: boolean;
  refresh: () => void;
  /** fixture mode: reason starts with "fixture preview" (never a typed field) */
  demo: boolean;
  coverage: WsSnapshot["coverage"] | "unknown";
  project: string;
  title: string;
  status: string;
  intention: string;
  issueUrl: string;
  asks: Ask[];
  answered: Ask[];
  sessions: SessionRec[];
  attached: SessionRec[];
  detached: SessionRec[];
  sessionBy: (locator: string) => SessionRec | undefined;
  convName: (locator: string) => string;
  convPlatform: (locator: string) => string;
  latestResume: { locator: string; latest: SessionLatest } | null;
  asksIn: (locator: string) => Ask[];
  answeredIn: (locator: string) => Ask[];
};

export const WsContext = createContext<WsData | null>(null);

export function deriveWsData(
  snap: WsSnapshot | null,
  error: string | null = null,
  project = PROJECT,
): Omit<WsData, "snap" | "error" | "loading" | "refresh"> {
  if (error) snap = null;
  const projection = (snap?.projection ?? {}) as Record<string, unknown>;
  const sessions = Array.isArray(projection.sessions)
    ? (projection.sessions as SessionRec[])
    : [];
  const asks = Array.isArray(projection.openAsks) ? (projection.openAsks as Ask[]) : [];
  const answered = (Array.isArray(projection.questions) ? (projection.questions as Ask[]) : [])
    .filter((q) => q.resolvedBy)
    .map((q) => ({ ...q, session: q.session ?? q.answers?.[0]?.session }));
  const byLocator = new Map(sessions.map((s) => [s.session, s]));
  const attached = sessions.filter((s) => s.attached === true);
  const detached = sessions.filter((s) => s.attached !== true);

  const resumes = attached
    .filter((s) => s.latest?.resume)
    .map((s) => ({ locator: s.session, latest: s.latest as SessionLatest }));
  resumes.sort(
    (a, b) =>
      new Date(b.latest.createdAt ?? 0).getTime() - new Date(a.latest.createdAt ?? 0).getTime(),
  );

  // A failed read (401 or anything else) renders as unavailable or
  // unauthorized — never as complete coverage with zero asks.
  const coverage: WsData["coverage"] = error
    ? "unavailable"
    : snap
      ? (snap.coverage as WsData["coverage"])
      : "unknown";

  return {
    demo: !error && (snap?.reason ?? "").startsWith("fixture preview"),
    coverage,
    failedMessage: error ?? "",
    // the routing slug (the allowlist key), not the response display field
    project,
    title: asText(projection.title),
    status: asText(projection.status),
    intention: asText(projection.intention),
    issueUrl: asText(projection.issueUrl),
    asks,
    answered,
    sessions,
    attached,
    detached,
    sessionBy: (l) => byLocator.get(l),
    convName: (l) => {
      const s = byLocator.get(l);
      const meta = (s?.metadata ?? {}) as Record<string, string>;
      return meta.Workspace || meta.Platform || l.replace(/^https?:\/\//, "").slice(0, 40);
    },
    convPlatform: (l) => {
      const meta = (byLocator.get(l)?.metadata ?? {}) as Record<string, string>;
      return meta.Platform || "";
    },
    latestResume: resumes[0] ?? null,
    asksIn: (l) => asks.filter((a) => a.session === l),
    answeredIn: (l) => answered.filter((a) => a.session === l),
  };
}

const trial = import.meta.env.VITE_WORKSTREAM_TRIAL === "true";
const records: Record<string, number> = { kodeverket: 12, "agent-interface": 21, "terrain-assets": 8 };
const projects = trial ? Object.keys(records) : [PROJECT];
export const Portfolio = createContext<WsData[] | null>(null);

export function usePortfolio() {
  const selected = useWs();
  return useContext(Portfolio) ?? [selected];
}

// The choice lives only in this signed-in session. A detached contact
// must never cause another participant to inherit the shortcut.
const Contacts = createContext<{
  choices: Map<string, string>;
  choose: (project: string, locator: string) => void;
}>({ choices: new Map(), choose: () => {} });

export function useContact(ws: WsData) {
  const { choices, choose } = useContext(Contacts);
  const locator = choices.get(ws.project);
  const selected = locator ? ws.attached.find(s => s.session === locator)
    : ws.attached.length === 1 ? ws.attached[0] : undefined;
  return {
    selected: ws.coverage === "complete" ? selected : undefined,
    choose: (value: string) => choose(ws.project, value),
  };
}

export function WorkstreamsProvider({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const { route } = useRouter();
  const [choices, setChoices] = useState(new Map<string, string>());
  const [reads, setReads] = useState<Record<string, { snap: WsSnapshot | null; error: string | null }>>({});
  const generation = useRef(0);
  const refresh = useCallback(() => {
    if (!enabled) return;
    const current = ++generation.current;
    for (const project of projects) {
      const save = (snap: WsSnapshot | null, error: string | null) => {
        if (generation.current === current)
          setReads(prev => ({ ...prev, [project]: { snap, error } }));
      };
      getWorkstreamsOverview(project)
        .then(snap => {
          if (snap.coverage === "unavailable") {
            save(null, "Source unavailable");
            return;
          }
          if (
              snap.projection.issueUrl !== `https://github.com/magtheo/workstreams/issues/${records[project]}`) {
            save(null, "Workstream identity mismatch");
            return;
          }
          save(snap, null);
        })
        .catch(() => save(null, "Read failed"));
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setReads({});
      setChoices(new Map());
      return;
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      generation.current++;
      window.removeEventListener("focus", refresh);
    };
  }, [refresh, enabled]);

  const all = projects.map(project => {
    const read = enabled ? reads[project] : undefined;
    const { snap, error } = read ?? { snap: null, error: null };
    return { snap, error, loading: !read, refresh, ...deriveWsData(snap, error, project) };
  });
  const key = "project" in route ? route.project ?? PROJECT : PROJECT;
  const selected = all.find(ws => ws.project === key);
  const choose = (project: string, locator: string) =>
    setChoices(prev => new Map(prev).set(project, locator));
  return (
    <Portfolio.Provider value={all}>
      <Contacts.Provider value={{ choices, choose }}>
        <WsContext.Provider value={selected ?? all[0]}>
          {selected || !enabled ? children : <a href="/workstreams">Unknown workstream · Back to Workstreams</a>}
        </WsContext.Provider>
      </Contacts.Provider>
    </Portfolio.Provider>
  );
}

export function useWs(): WsData {
  const v = useContext(WsContext);
  if (!v) throw new Error("useWs outside provider");
  return v;
}
