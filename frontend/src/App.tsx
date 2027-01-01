import { useState, useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Task } from "./types";
import { TaskList } from "./components/TaskList";
import { TaskDetail } from "./components/TaskDetail";
import { TodaySchedule } from "./components/TodaySchedule";
import { MachinesView } from "./components/MachinesView";
import { ProjectsView } from "./components/ProjectsView";
import { CalendarView } from "./components/CalendarView";
import { Dashboard } from "./components/Dashboard";
import {
  getTasks,
  getToday,
  getMachines,
  getProjectsOverview,
  getLabels,
  setUnauthorizedHandler,
} from "./api";
import { getToken, hasToken, setToken } from "./token";
import { RouterProvider, useRouter } from "./router";
import { WorkstreamsProvider, usePortfolio , useRegistry } from "./ws-data";
import { loadHomePref } from "./uiState";
import { WorkstreamsList } from "./components/WorkstreamsList";
import { Workspace } from "./components/Workspace";
import { Conversations } from "./components/Conversations";
import { AskDetail } from "./components/AskDetail";
import { TodayView } from "./components/TodayView";
import {
  HomeIcon,
  TodayIcon,
  WsIcon,
  ProjectsIcon,
  TasksIcon,
  CalendarIcon,
} from "./icons";

/**
 * Cockpit v0 shell (cockpit-v0-design.md) with the operator dashboard as
 * the default home (overview-controller M0/M1): one visual system for the
 * whole app; phone gets a bottom bar in two groups, desktop a left rail
 * with Development and Personal. Home (the dashboard) is the entry view;
 * Workstreams is the central workspace; the workstreams section mounts in
 * the Today view per the cockpit design. Machines stays a sheet. Personal
 * views keep their behaviour under the new look. A demonstration banner
 * sits on every development view in fixture mode and never on a live read.
 */

export default function App() {
  const queryClient = useQueryClient();
  const [signedIn, setSignedIn] = useState(() => hasToken());

  useEffect(() => {
    setUnauthorizedHandler(() => setSignedIn(hasToken()));
    return () => setUnauthorizedHandler(null);
  }, []);

  // After sign-in every failed query refetches.
  useEffect(() => {
    if (signedIn) queryClient.invalidateQueries();
  }, [signedIn, queryClient]);

  if (!signedIn) {
    return (
      <RouterProvider>
        <SignInScreen onSignedIn={() => setSignedIn(true)} />
      </RouterProvider>
    );
  }

  return (
    <RouterProvider>
      <Development />
    </RouterProvider>
  );
}

/** In-app sign-in, in the visual system, shown once before the first
 * data fetch. Validates the token once; a wrong token gets one clear
 * message. No prompt(), no backend fields. */
function SignInScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const token = value.trim();
    if (!token || busy) return;
    setBusy(true);
    setError(null);
    try {
      const resp = await fetch("/v1/capabilities", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.status === 401) {
        setError("The token was not accepted. Check it and try again.");
        setBusy(false);
        return;
      }
      if (!resp.ok) {
        setError(`Sign-in failed: HTTP ${resp.status}. Try again.`);
        setBusy(false);
        return;
      }
      setToken(token);
      onSignedIn();
    } catch {
      setError("Sign-in could not reach the server.");
      setBusy(false);
    }
  }

  return (
    <div className="signin-wrap">
      <form className="signin-card" onSubmit={submit}>
        <div className="rail-brand">vault</div>
        <h1 className="pt" style={{ fontSize: "1.1875rem" }}>
          Sign in
        </h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Vault access token for this coordinator.
        </p>
        <input
          className="signin-input"
          type="password"
          value={value}
          autoFocus
          autoComplete="current-password"
          onChange={(e) => setValue(e.target.value)}
          aria-label="Vault access token"
        />
        {error && (
          <p className="state-line" role="alert">
            <span className="open">{error}</span>
          </p>
        )}
        <button className="bigbtn" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}

function useCapabilities() {
  return useQuery({
    queryKey: ["capabilities"],
    queryFn: async () => {
      const resp = await fetch("/v1/capabilities", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!resp.ok) throw new Error("capabilities unavailable");
      return (await resp.json()) as { features: Record<string, boolean> };
    },
    staleTime: 300_000,
  });
}

function Development() {
  const enabled = Boolean(useCapabilities().data?.features.workstreams_overview);
  return <WorkstreamsProvider enabled={enabled}><Shell /></WorkstreamsProvider>;
}

function Shell() {
  const { route, navigate } = useRouter();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [showMachines, setShowMachines] = useState(false);
  const queryClient = useQueryClient();
  const capabilitiesQuery = useCapabilities();

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      queryClient.prefetchQuery({ queryKey: ["tasks"], queryFn: () => getTasks() });
      queryClient.prefetchQuery({ queryKey: ["today"], queryFn: getToday });
      queryClient.prefetchQuery({ queryKey: ["labels"], queryFn: getLabels });
      queryClient.prefetchQuery({ queryKey: ["machines"], queryFn: getMachines });
      queryClient.prefetchQuery({ queryKey: ["projects-overview"], queryFn: getProjectsOverview });
    }, 300);
    return () => window.clearTimeout(id);
  }, [queryClient]);

  const handleToast = useCallback((msg: string, ok: boolean) => {
    setToast({ msg, ok });
  }, []);

  const handleMutated = useCallback(
    (msg: string, ok: boolean) => {
      setToast({ msg, ok });
      if (ok) queryClient.invalidateQueries();
    },
    [queryClient],
  );

  const machinesQuery = useQuery({
    queryKey: ["machines"],
    queryFn: getMachines,
    refetchInterval: 60_000,
  });
  const fleetOk = (machinesQuery.data?.machines ?? []).every((m) => m.reachable);

  // Entry resolution for the home route: "/" is the app entry — resolve
  // the opening screen from the per-device preference ("Set as home"),
  // falling back to the trial deployment's registry default, and only
  // while the capability is enabled. The dashboard is the default. The
  // redirect fires for a bare "/" entry only — never for /home (the Home
  // buttons) or a dashboard deep link with a hash — so the dashboard is
  // reachable in every mode, and a saved "today" is honoured on entry.
  const registry = useRegistry();

  const wsEnabled = Boolean(capabilitiesQuery.data?.features.workstreams_overview);
  useEffect(() => {
    if (route.name !== "home") return;
    if (window.location.pathname !== "/" || window.location.hash) return;
    const saved = loadHomePref();
    const workstreamsFirst = saved
      ? saved === "workstreams"
      : registry.homeDefault === "workstreams";
    if (workstreamsFirst && wsEnabled) navigate("/workstreams", { replace: true });
    else if (saved === "today") navigate("/today", { replace: true });
  }, [route.name, registry.homeDefault, wsEnabled, navigate]);

  const wsSubProject =
    route.name === "workspace" || route.name === "conversations" ? route.project : null;
  const isDevelopment =
    route.name === "today" ||
    route.name === "ask" ||
    route.name === "ws" ||
    route.name === "workspace" ||
    route.name === "conversations";

  const view = (() => {
    switch (route.name) {
      case "home":
        return <Dashboard />;
      case "today":
        return wsEnabled ? <TodayView /> : <PersonalToday />;
      case "ask":
        return wsEnabled ? <AskDetail key={route.project} id={route.id} /> : <NotEnabled />;
      case "ws":
        return wsEnabled ? (
          <WorkstreamsList />
        ) : (
          <NotEnabled />
        );
      case "workspace":
        return wsEnabled ? (
          <div className="ws-split">
            <WorkstreamsList compact />
            <Workspace key={route.project} project={route.project} />
          </div>
        ) : (
          <NotEnabled />
        );
      case "conversations":
        return wsEnabled ? (
          <div className="ws-split">
            <WorkstreamsList compact />
            <div>
              <Conversations key={route.project} project={route.project} />
            </div>
          </div>
        ) : (
          <NotEnabled />
        );
      case "tasks":
        return <TaskList onSelectTask={setSelectedTask} onToast={handleToast} />;
      case "calendar":
        return <CalendarView />;
      case "projects":
        return <ProjectsView onSelectTask={setSelectedTask} onToast={handleToast} />;
    }
  })();

  return (
    <div className="app-shell">
      <aside className="rail">
        <div className="rail-brand">vault</div>
        <RailItem on={route.name === "home"} onClick={() => navigate("/home")}>
          <HomeIcon size={18} /> Home
        </RailItem>
        <div className="rg">Development</div>
        <RailItem on={route.name === "today"} onClick={() => navigate("/today")}>
          <TodayIcon size={18} /> Today
        </RailItem>
        <RailItem on={route.name === "ws"} onClick={() => navigate("/workstreams")}>
          <WsIcon size={18} /> Workstreams
          {wsEnabled ? <WsRailBadge /> : null}
        </RailItem>
        {wsEnabled && wsSubProject && (
          <button
            className="ws-sub on"
            onClick={() => navigate(`/workstreams/${encodeURIComponent(wsSubProject)}`)}
          >
            <span>{wsSubProject}</span>
          </button>
        )}
        <RailItem on={route.name === "projects"} onClick={() => navigate("/projects")}>
          <ProjectsIcon size={18} /> Projects
        </RailItem>
        <div className="rg">Personal</div>
        <RailItem on={route.name === "tasks"} onClick={() => navigate("/tasks")}>
          <TasksIcon size={18} /> Tasks
        </RailItem>
        <RailItem on={route.name === "calendar"} onClick={() => navigate("/calendar")}>
          <CalendarIcon size={18} /> Calendar
        </RailItem>
        <div className="rail-fleet">
          <button className={`fleet-chip ${fleetOk ? "ok" : "warn"}`} onClick={() => setShowMachines(true)}>
            <span className="fleet-dot" />
            machines
          </button>
        </div>
      </aside>

      <div className="mainc">
        <header className="top-bar">
          <span className="top-bar-brand">vault</span>
          <button
            className={`fleet-chip ${fleetOk ? "ok" : "warn"}`}
            onClick={() => setShowMachines(true)}
            title="Machines"
          >
            <span className="fleet-dot" />
            fleet
          </button>
        </header>

        {isDevelopment && wsEnabled && <DemoBanner />}

        <main className="content">{view}</main>

        <nav className="tabbar" aria-label="Primary">
          <button
            className={`tab ${route.name === "home" ? "on" : ""}`}
            onClick={() => navigate("/home")}
          >
            <HomeIcon />
            Home
          </button>
          <button
            className={`tab ${route.name === "today" ? "on" : ""}`}
            onClick={() => navigate("/today")}
          >
            <TodayIcon />
            Today
          </button>
          <button
            className={`tab ${route.name === "ws" || route.name === "workspace" || route.name === "conversations" ? "on" : ""}`}
            onClick={() => navigate("/workstreams")}
          >
            <WsIcon />
            Workstreams
          </button>
          <button
            className={`tab ${route.name === "projects" ? "on" : ""}`}
            onClick={() => navigate("/projects")}
          >
            <ProjectsIcon />
            Projects
          </button>
          <span className="tsep" />
          <button
            className={`tab ${route.name === "tasks" ? "on" : ""}`}
            onClick={() => navigate("/tasks")}
          >
            <TasksIcon />
            Tasks
          </button>
          <button
            className={`tab ${route.name === "calendar" ? "on" : ""}`}
            onClick={() => navigate("/calendar")}
          >
            <CalendarIcon />
            Calendar
          </button>
        </nav>

        {showMachines && (
          <MachinesOverlay onClose={() => setShowMachines(false)} onToast={handleToast} />
        )}

        {selectedTask && (
          <TaskDetail
            task={selectedTask}
            onClose={() => setSelectedTask(null)}
            onMutated={handleMutated}
          />
        )}

        {toast && (
          <div className={`toast ${toast.ok ? "success" : "error"}`}>
            {toast.msg}
          </div>
        )}
      </div>
    </div>
  );
}

function RailItem({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button className={`ri${on ? " on" : ""}`} onClick={onClick}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>{children}</span>
    </button>
  );
}

function WsRailBadge() {
  const all = usePortfolio();
  if (all.some(ws => ws.coverage !== "complete")) return null;
  const count = all.reduce((n, ws) => n + ws.asks.length, 0);
  return count ? <span className="qb">?{count}</span> : null;
}

function DemoBanner() {
  if (!usePortfolio().some(ws => ws.demo)) return null;
  return (
    <div className="demo-banner" role="note">
      DEMONSTRATION DATA · includes fictional records
    </div>
  );
}

function NotEnabled() {
  return (
    <div>
      <h1 className="pt">Workstreams</h1>
      <div className="off">
        Workstreams are unavailable on this server.
        <a href="/today" className="l">Open Today</a>
      </div>
    </div>
  );
}

function PersonalToday() {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const onToast = useCallback((msg: string, ok: boolean) => setToast({ msg, ok }), []);
  return (
    <>
      <TodaySchedule onSelectTask={setSelectedTask} onToast={onToast} />
      {selectedTask && (
        <TaskDetail
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onMutated={(msg, ok) => setToast({ msg, ok })}
        />
      )}
      {toast && (
        <div className={`toast ${toast.ok ? "success" : "error"}`}>{toast.msg}</div>
      )}
    </>
  );
}

function MachinesOverlay({ onClose, onToast }: { onClose: () => void; onToast: (msg: string, ok: boolean) => void }) {
  return (
    <>
      <div className="sheet-overlay" onClick={onClose} />
      <div className="sheet machines-sheet">
        <div className="sheet-handle" />
        <MachinesView onToast={onToast} />
      </div>
    </>
  );
}
