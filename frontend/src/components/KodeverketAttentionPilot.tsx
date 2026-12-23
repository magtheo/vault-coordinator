import { useQuery } from "@tanstack/react-query";
import { getKodeverketAttention, KodeverketAttention } from "../api";

type LiveKodeverketAttention = Extract<KodeverketAttention, { status: "matches" | "changed" | "unknown" }>;

function isLiveResult(r: KodeverketAttention | undefined): r is LiveKodeverketAttention {
  return !!r && r.status !== "disabled";
}

export function KodeverketAttentionPilot() {
  const check = useQuery({
    queryKey: ["kodeverket-attention-pilot"],
    queryFn: getKodeverketAttention,
    retry: false,
    refetchInterval: 60_000,
    gcTime: 0,
  });
  const result = check.data;
  const observed = !check.isFetching && !check.isError && isLiveResult(result)
    ? result
    : undefined;

  return (
    <section className="today-section kodeverket-pilot" aria-labelledby="kodeverket-attention-title">
      <h2 id="kodeverket-attention-title">Kodeverket · Q-54</h2>
      <p>Owner decision on Platform Core PR #416</p>
      <div aria-live="polite">
        {check.isFetching ? <p>Checking the source revision…</p>
          : check.isError ? <p>Could not check the source. Do not treat this ask as cleared.</p>
          : result?.status === "disabled" ? <p>This review pilot is not enabled.</p>
          : observed && <>
            <p><strong>{observed.status === "matches" ? "Cited revision matches"
              : observed.status === "changed" ? "PR head differs from queue citation; recheck"
              : "Evidence revision unverified; check the source"}</strong></p>
            {observed.recorded_question && <p><strong>Recorded ask:</strong> {observed.recorded_question}</p>}
            <p>{observed.confirmed_actionable} confirmed actionable in this pilot</p>
            <dl>
              <dt>Queue citation</dt><dd>{observed.cited_sha ?? "Unavailable"}</dd>
              <dt>Observed open PR head</dt><dd>{observed.observed_sha ?? "Unavailable"}</dd>
            </dl>
            <p>Checked <time dateTime={observed.checked_at}>
              {new Date(observed.checked_at).toLocaleString()}
            </time>. This compares the queue citation only, not later confirmation, approval or resolution.</p>
          </>}
      </div>
      <p><a href="https://github.com/magtheo/dev-blueprint/blob/state/checkpoints/kodeverket.md#owner-queue">
        Open the authoritative queue
      </a></p>
      <p><a href="https://github.com/magtheo/platform-core/pull/416">Open PR #416 evidence</a></p>
      <button type="button" onClick={() => void check.refetch()} disabled={check.isFetching}>
        Check again
      </button>
    </section>
  );
}
