import { getToken } from "./token";
import type { WorkstreamsOverview } from "./types";

const V1 = "/v1";

export type WorkstreamsListResponse = {
  projects: string[];
  home_default: string;
  registration_url: string;
};

/** The registry: the keys this principal may read (keys only), plus the
 * two optional server defaults. Feature-disabled answers 501. */
export async function getWorkstreamsList(): Promise<WorkstreamsListResponse> {
  const resp = await fetch(`${V1}/workstreams`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!resp.ok) {
    throw new Error(`workstreams list: HTTP ${resp.status}`);
  }
  return (await resp.json()) as WorkstreamsListResponse;
}

/** Cockpit v0 (trial 11): the workstreams overview. Feature-disabled
 * unless /v1/capabilities advertises workstreams_overview. Sends
 * Authorization: Bearer <token> from the single token source. */
export async function getWorkstreamsOverview(project: string): Promise<WorkstreamsOverview> {
  const resp = await fetch(`${V1}/workstreams/overview?project=${encodeURIComponent(project)}`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  if (!resp.ok) {
    const detail = await resp.text().catch(() => "");
    throw new Error(`workstreams overview: HTTP ${resp.status} ${detail.slice(0, 120)}`);
  }
  return (await resp.json()) as WorkstreamsOverview;
}
