import { useState } from "react";
import Markdown from "react-markdown";
import { ApiError, confirmDecision, previewDecision } from "./api";
import { outcomes, when } from "./logic";
import type { Draft, Preview, Receipt, View } from "./types";

interface Props {
  view: View;
  draft: Draft;
  setDraft: (d: Draft) => void;
  receipts: Receipt[];
  addReceipt: (r: Receipt) => void;
  onRefresh: () => void;
}

export function ReceiptCard({ receipt: r }: { receipt: Receipt }) {
  const [copied, setCopied] = useState(false);
  const text = [
    `Receipt ${r.receipt_id} (${r.status}, ${r.mode})`,
    `${r.decision_type} → ${r.target} ${r.target_title}`,
    ...r.bound_revisions.map((b) => `${b.id} sha256 ${b.sha256}`),
    `Posted ${r.posted_at}`,
    r.comment_url,
  ].join("\n");
  return (
    <section className="receipt" aria-label="Receipt">
      <h3>✓ Posted to GitHub <span className="badge live">LIVE</span></h3>
      <p>{r.decision_type} → {r.target} · {r.target_title}</p>
      <p className="muted">{when(r.posted_at)} · {r.receipt_id}</p>
      <ul>{r.bound_revisions.map((b) => <li key={b.id}><code>{b.id} {b.sha256}</code></li>)}</ul>
      <p className="muted">{r.body_excerpt}</p>
      <div className="actions">
        <a className="quiet" href={r.comment_url} target="_blank" rel="noreferrer">Open the comment ↗</a>
        <button type="button" className="quiet" onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => setCopied(true));
        }}>{copied ? "Copied" : "Copy receipt"}</button>
      </div>
    </section>
  );
}

export function Decision({ view, draft, setDraft, receipts, addReceipt, onRefresh }: Props) {
  // A preview belongs to one exact draft: any edit drops it and the approval.
  const [held, setHeld] = useState<{ key: string; preview: Preview } | null>(null);
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  // Hashes are never typed or stored: they are whatever the live record lists.
  const revisions = view.decision.revisions;
  const key = JSON.stringify([draft, revisions]);
  const preview = held?.key === key ? held.preview : null;
  const patch = (p: Partial<Draft>) => { setDraft({ ...draft, ...p }); setApproved(false); setError(null); };
  const ready = draft.target && draft.type && draft.text.trim();

  async function run(step: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await step();
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, String(e)));
      setHeld(null);
    } finally {
      setApproved(false);
      setBusy(false);
    }
  }

  return (
    <section className="decision" id="decision" aria-label="Lead Decision Draft">
      <h3>Lead Decision Draft <span className="badge live">LIVE · gated GitHub comment</span></h3>
      <label>Target record
        <select value={draft.target} onChange={(e) => patch({ target: e.target.value })}>
          {view.decision.targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </label>
      <label>Decision type
        <select value={draft.type} onChange={(e) => patch({ type: e.target.value })}>
          <option value="">Choose your ruling…</option>
          {view.decision.types.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <ul className="outcomes" aria-label="What each ruling does">
        {outcomes(view).map((o) => (
          <li key={o.type} className={draft.type === o.type ? "chosen" : ""}><strong>{o.type}.</strong> {o.effect}</li>
        ))}
      </ul>
      <fieldset>
        <legend>Bound revision / sha256 (read-only, from the live record)</legend>
        {revisions.map((r) => <p key={r.id} className="rev">{r.id} <code>{r.sha256}</code></p>)}
        {revisions.length === 0 && <p className="muted">No hashes could be read from the record.</p>}
      </fieldset>
      <label>Direction for the lead
        <textarea rows={6} value={draft.text} onChange={(e) => patch({ text: e.target.value })}
          placeholder="What you accept, change or hold, in your words." />
      </label>
      {draft.quote && (
        <section className="quoted" aria-label="Quoted advisor text">
          <p><strong>Quoted advisor text (AI-generated, not your words)</strong></p>
          <p className="muted">Posted below your direction, under this label.</p>
          <blockquote><Markdown>{draft.quote}</Markdown></blockquote>
          <button type="button" className="quiet" onClick={() => patch({ quote: "" })}>Remove quote</button>
        </section>
      )}
      <button type="button" className="action" disabled={!ready || busy}
        onClick={() => run(async () => setHeld({ key, preview: await previewDecision(draft, revisions) }))}>
        Step 1 · Preview
      </button>
      {error && (
        <div className="notice" role="alert">
          <p>{error.message}</p>
          {error.status === 409 && <button type="button" className="quiet" onClick={onRefresh}>Refresh records</button>}
        </div>
      )}
      {preview && (
        <div className="preview">
          <p className="notice"><strong>Draft preview only — nothing has been sent to GitHub yet</strong></p>
          <p className="muted">
            Will post as {preview.login} to <a href={preview.url} target="_blank" rel="noreferrer">{preview.url}</a>
            <br />{preview.target_title} · record last changed {when(preview.target_updated_at)}
          </p>
          <pre>{preview.body}</pre>
          {preview.target === view.decision.targets[0]?.id && (
            <p className="muted">
              This is the request thread the review was delivered on, so the ruling on it is recorded there,
              even if its title still carries an earlier stage.
            </p>
          )}
          <p className="muted">After posting you get a receipt here with a link to the comment.</p>
          <label className="approve">
            <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
            I approve posting this real comment to GitHub under my account
          </label>
          <button type="button" className="action danger" disabled={!approved || busy}
            onClick={() => run(async () => {
              addReceipt(await confirmDecision(preview.token));
              setHeld(null);
              onRefresh();
            })}>
            Step 2 · Confirm &amp; Post to GitHub (LIVE)
          </button>
        </div>
      )}
      {receipts.map((r) => <ReceiptCard key={r.receipt_id} receipt={r} />)}
    </section>
  );
}
