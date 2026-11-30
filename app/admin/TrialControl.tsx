"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_TRIAL_DAYS, TRIAL_LENGTHS } from "@/app/lib/trialTerms";

/**
 * A trial's two ends: make it a licence, or give it longer.
 *
 * The trial form has always said a school is locked out "until you set a
 * licence up on its own page", and there was nothing on that page to do it
 * with: the route existed and no button called it. Only drawn for a school on
 * a trial, running or ended.
 */
export default function TrialControl({
  orgId,
  noun,
  ended,
  endsOn,
  places,
}: {
  orgId: string;
  noun: string;
  ended: boolean;
  endsOn: string;
  places: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"licence" | "extend" | null>(null);
  const [sure, setSure] = useState(false);
  const [days, setDays] = useState(String(DEFAULT_TRIAL_DAYS));
  const [err, setErr] = useState<string | null>(null);

  async function call(which: "licence" | "extend") {
    setBusy(which);
    setErr(null);
    try {
      const res = await fetch("/api/admin/trial", {
        method: which === "licence" ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(which === "licence" ? { orgId } : { orgId, days: Number(days) }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      setSure(false);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="ad-card ad-form" style={{ padding: "16px 20px" }}>
      <h2 className="ad-h2" style={{ margin: 0 }}>{ended ? "Trial ended" : "On a trial"}</h2>
      <p className="ad-note" style={{ margin: "4px 0 12px" }}>
        {ended
          ? `It ended on ${endsOn}. Nobody at this ${noun} can get in until it is a licence or the trial runs longer. Nothing has been deleted.`
          : `It ends on ${endsOn}. After that nobody at this ${noun} can get in.`}
      </p>
      {sure ? (
        <div className="ad-made">
          <b>Make this a licence for {places} place{places === 1 ? "" : "s"}?</b>
          <span>The trial end date is taken off. Places already spent stay spent. Tick Paid on the list when the money arrives.</span>
          <span>
            <button type="button" className="ad-btn ad-btn-pri" onClick={() => call("licence")} disabled={busy !== null}>
              {busy === "licence" ? "Saving…" : "Yes, make it a licence"}
            </button>
            <button type="button" className="ad-btn" onClick={() => setSure(false)} disabled={busy !== null}>Cancel</button>
          </span>
        </div>
      ) : (
        <div className="ad-row" style={{ alignItems: "flex-end" }}>
          <div>
            <button type="button" className="ad-btn ad-btn-pri" onClick={() => setSure(true)} disabled={busy !== null}>
              Make it a licence
            </button>
          </div>
          <label>
            Or run the trial from today for
            <select value={days} onChange={(e) => setDays(e.target.value)}>
              {TRIAL_LENGTHS.map((d) => (
                <option key={d} value={String(d)}>{d === 1 ? "1 day" : `${d} days`}</option>
              ))}
            </select>
          </label>
          <div>
            <button type="button" className="ad-btn" onClick={() => call("extend")} disabled={busy !== null}>
              {busy === "extend" ? "Saving…" : "Set the trial"}
            </button>
          </div>
        </div>
      )}
      {err && <div className="ad-err">{err}</div>}
    </div>
  );
}
