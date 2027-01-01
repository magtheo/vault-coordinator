import type {
  TasksResponse,
  ScheduleResponse,
  TodayResponse,
  RangeResponse,
  RegistryResponse,
  SyncResponse,
  MutationResponse,
  ProjectsResponse,
  ProjectsOverviewResponse,
  MachinesResponse,
  AttentionResponse,
  AiSummaryResponse,
  JobLogResponse,
  Label,
} from "./types";

import { clearToken, getToken } from "./token";

const API = "/api";

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** The shell subscribes and shows the in-app sign-in screen. */
let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null): void {
  unauthorizedHandler = fn;
}

export function resetUnauthorizedHandlerForTests(): void {
  unauthorizedHandler = null;
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  // The token this request left with. A 401 only invalidates the stored
  // token when that token is still the current one — a request that left
  // before sign-in (or with an older token) must never clear the token
  // the user just saved, and there is no prompt here: the shell shows
  // the sign-in screen once, from state. Exported for the dashboard's
  // Overview component (recorded-fixture reads, no-store).
  const sentToken = getToken();
  const resp = await fetch(url, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers ?? {}) },
  });
  if (resp.status === 401) {
    const current = getToken();
    if (current && sentToken === current) {
      clearToken();
      unauthorizedHandler?.();
    }
    throw new Error("401: unauthorized — sign in to continue");
  }
  if (!resp.ok) {
    let detail = resp.statusText;
    try {
      const body = await resp.json();
      detail = body.detail || detail;
    } catch {
      // ignore parse error
    }
    throw new Error(`${resp.status}: ${detail}`);
  }
  return resp.json();
}

function jsonBody(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

function uuid(): string {
  return crypto.randomUUID();
}

// ─── Read endpoints ────────────────────────────────────────────────────

export function getTasks(source?: string, scheduled?: boolean): Promise<TasksResponse> {
  const params = new URLSearchParams();
  if (source) params.set("source", source);
  if (scheduled !== undefined) params.set("scheduled", String(scheduled));
  const qs = params.toString();
  return fetchJson<TasksResponse>(`${API}/tasks${qs ? `?${qs}` : ""}`);
}

export function getToday(): Promise<TodayResponse> {
  return fetchJson<TodayResponse>(`${API}/schedule/today`);
}

export function getScheduleRange(from: string, to: string): Promise<RangeResponse> {
  return fetchJson<RangeResponse>(
    `${API}/schedule/range?from=${from}&to=${to}`,
  );
}

export function getRegistry(): Promise<RegistryResponse> {
  return fetchJson<RegistryResponse>(`${API}/projects/registry`);
}

export function getLabels(): Promise<Label[]> {
  return fetchJson<Label[]>(`${API}/labels`);
}

export function appendScratchpad(body: {
  project: string | null;
  heading: string;
  body: string;
}): Promise<{ committed: boolean; commit_message: string }> {
  return fetchJson(`${API}/scratchpad`, jsonBody("POST", { request_id: uuid(), ...body }));
}

export function getProjects(): Promise<ProjectsResponse> {
  return fetchJson<ProjectsResponse>(`${API}/projects`);
}

// ─── Write endpoints — Vikunja mutations ───────────────────────────────

export function createTask(opts: {
  title: string;
  project_id?: number;
  priority?: number;
  due_date?: string;
  description?: string;
  label_ids?: number[];
}): Promise<MutationResponse> {
  return fetchJson<MutationResponse>(
    `${API}/tasks`,
    jsonBody("POST", { request_id: uuid(), ...opts }),
  );
}

export function attachLabel(alias: string, labelId: number): Promise<{ labels: Label[] }> {
  return fetchJson(
    `${API}/tasks/${encodeURIComponent(alias)}/labels/${labelId}`,
    { method: "PUT" },
  );
}

export function detachLabel(alias: string, labelId: number): Promise<{ labels: Label[] }> {
  return fetchJson(
    `${API}/tasks/${encodeURIComponent(alias)}/labels/${labelId}`,
    { method: "DELETE" },
  );
}

export function editTask(
  alias: string,
  fields: {
    title?: string;
    priority?: number;
    due_date?: string;
    project_id?: number;
    description?: string;
  },
): Promise<MutationResponse> {
  return fetchJson<MutationResponse>(
    `${API}/tasks/${encodeURIComponent(alias)}`,
    jsonBody("PATCH", { request_id: uuid(), ...fields }),
  );
}

export function completeTask(alias: string): Promise<MutationResponse> {
  return fetchJson<MutationResponse>(
    `${API}/tasks/${encodeURIComponent(alias)}/complete`,
    jsonBody("POST", { request_id: uuid() }),
  );
}

export function reopenTask(alias: string): Promise<MutationResponse> {
  return fetchJson<MutationResponse>(
    `${API}/tasks/${encodeURIComponent(alias)}/reopen`,
    jsonBody("POST", { request_id: uuid() }),
  );
}

// ─── Schedule endpoints ────────────────────────────────────────────────

export function scheduleTask(
  entityAlias: string,
  start: string,
  durationMinutes: number,
): Promise<ScheduleResponse> {
  return fetchJson<ScheduleResponse>(
    `${API}/schedule`,
    jsonBody("POST", {
      request_id: uuid(),
      entity_alias: entityAlias,
      start,
      duration_minutes: durationMinutes,
    }),
  );
}

export function deleteBlock(eventUid: string): Promise<unknown> {
  return fetchJson(`${API}/schedule/${encodeURIComponent(eventUid)}`, { method: "DELETE" });
}

// ─── Sync ──────────────────────────────────────────────────────────────

export function triggerSync(): Promise<SyncResponse> {
  return fetchJson<SyncResponse>(`${API}/sync`, { method: "POST" });
}

// ─── Machines endpoints ────────────────────────────────────────────────

export function getMachines(): Promise<MachinesResponse> {
  return fetchJson<MachinesResponse>(`${API}/machines`);
}

export function refreshMachines(): Promise<MachinesResponse> {
  return fetchJson<MachinesResponse>(`${API}/machines/refresh`, { method: "POST" });
}

export function stopMachineJob(machine: string, job: string): Promise<{ status: string }> {
  return fetchJson<{ status: string }>(
    `${API}/machines/${encodeURIComponent(machine)}/jobs/${encodeURIComponent(job)}/stop`,
    { method: "POST" },
  );
}

export function getProjectsOverview(): Promise<ProjectsOverviewResponse> {
  return fetchJson<ProjectsOverviewResponse>(`${API}/projects/overview`);
}

// ─── Attention + AI + logs ─────────────────────────────────────────────

export function getAttention(): Promise<AttentionResponse> {
  return fetchJson<AttentionResponse>(`${API}/attention`);
}

export function getAiSummary(force = false): Promise<AiSummaryResponse> {
  return fetchJson<AiSummaryResponse>(`${API}/ai/summary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ force }),
  });
}

export function getJobLog(machine: string, job: string, lines = 50): Promise<JobLogResponse> {
  return fetchJson<JobLogResponse>(
    `${API}/machines/${encodeURIComponent(machine)}/jobs/${encodeURIComponent(job)}/log?lines=${lines}`,
  );
}

export function runProjectCommand(
  machine: string,
  project: string,
  key: string,
): Promise<{ status: string }> {
  return fetchJson<{ status: string }>(
    `${API}/machines/${encodeURIComponent(machine)}/projects/${encodeURIComponent(project)}/commands/${encodeURIComponent(key)}/run`,
    { method: "POST" },
  );
}
