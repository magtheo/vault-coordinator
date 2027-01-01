import type { Draft, Preview, Receipt, Revision, Turn, View } from "./types";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/review${path}`, body === undefined ? undefined : {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-VC-Review": "1" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "The preview server did not answer.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = typeof data?.detail === "string" ? data.detail : `request failed (${res.status})`;
    throw new ApiError(res.status, detail);
  }
  return data as T;
}

export const getView = () => call<View>("/data");

export const chat = (turns: Turn[], context: string) =>
  call<{ reply: string; elapsed_ms: number; label: string }>("/advisor/chat", {
    messages: turns.map(({ role, content }) => ({ role, content })),
    context,
  });

export const previewDecision = (d: Draft, revisions: Revision[]) =>
  call<Preview>("/decision/preview", {
    target: d.target, decision_type: d.type, revisions, text: d.text, advisor_quote: d.quote,
    // Fresh per draft, and so again after each receipt: the server keys
    // idempotency on it, so a repeated decision posts again (N1).
    request_id: crypto.randomUUID(),
  });

export const confirmDecision = (token: string) =>
  call<Receipt>("/decision/confirm", { token, approved: true });

export const boardUrl = (name: string) => `/api/review/board/${encodeURIComponent(name)}`;
