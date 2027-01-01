export interface Link { label: string; url: string }
export interface Stage { title: string; owner: string; state: string; label: string; detail: string; url: string }
export interface Owner {
  when: string; label: string; actor: string; text: string; current: boolean;
  locator: Locator | null; recorded_session?: boolean;
}
export interface Locator { session: string; host: string | null; url: string; at: string }
export interface Board { name: string; primary: boolean; description: string }
export interface Section { id: string; title: string; text: string }
export interface Revision { id: string; sha256: string }
export interface Target { id: string; label: string }

export interface View {
  generated_at: string;
  errors: string[];
  project: {
    name: string; mission: string; cycle_title: string; cycle_goal: string | null; cycle_url: string;
    active: { number: number; title: string; url: string }[];
    progress: { label: string; state: string; note: string; url: string | null }[];
  };
  judgment: { title: string; asked: string; waits: string; state: string; label: string };
  workstream: {
    id: string; name: string; title: string; url: string; updated_at: string | null;
    objective: string | null; ownership: Owner[]; stages: Stage[];
    note: { text: string; url: string; at: string } | null;
    timeline: { at: string; source: string; url: string; text: string }[];
    sessions: { configured: boolean; ok: boolean; error: string | null;
      sessions: { agent: string; workspace: string; state: string; age_s: number | null }[] };
    locator: Locator | null;
  };
  plan: { rulings: { title: string; text: string; url: string; ok: boolean }[]; links: Link[] };
  evidence: {
    subject: string;
    record: { ok: boolean; url: string; error: string | null };
    candidates: { id: string; asset: string; tris: string; atlas: string; sha256: string | null }[];
    checks: { label: string; value: string }[];
    finding: { title: string; text: string; options: string[] } | null;
    limits: string[]; look_for: string[]; boards_ok: boolean; boards: Board[]; compare?: Compare | null;
  };
  advisor: { ready: boolean; model: string; label: string; system_prompt: string; sections: Section[] };
  decision: { types: string[]; targets: Target[]; revisions: Revision[]; request_url: string };
}

export interface Turn { role: "user" | "assistant"; content: string; ms?: number; label?: string }
export interface Preview {
  token: string; body: string; login: string; target: string; target_title: string; url: string;
  target_updated_at: string;
}
export interface Receipt {
  receipt_id: string; status: string; mode: string; target: string; target_title: string;
  comment_url: string; posted_at: string; decision_type: string; bound_revisions: Revision[];
  body_excerpt: string;
}
/** `text` is only ever the owner's own words; advisor text stays in `quote`. */
export interface Draft { target: string; type: string; text: string; quote: string }
export interface Compare {
  board: string; width: number; height: number; heading?: string;
  crop: { width: number; height: number };
  columns: { label: string; x: number }[];
  rows: { label: string; y: number }[];
}
