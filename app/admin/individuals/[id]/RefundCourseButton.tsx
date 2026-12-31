"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/* Gives one card payment back in full and closes the course it paid for,
 * via /api/admin/individuals/refund. One per payment on the person's page.
 * Real money, so it asks once more before it goes. */
export default function RefundCourseButton({ purchaseId, courseName, amount }: { purchaseId: string; courseName: string; amount: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function act() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/individuals/refund", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ purchaseId }) });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  if (confirming) {
    return (
      <span>
        <button type="button" className="ad-btn ad-btn-pri" onClick={act} disabled={busy}>{busy ? "Refunding…" : `Yes, refund ${amount} and close ${courseName}`}</button>{" "}
        <button type="button" className="ad-btn" onClick={() => setConfirming(false)} disabled={busy}>Cancel</button>
        {err && <div className="ad-err">{err}</div>}
      </span>
    );
  }

  return <button type="button" className="ad-btn" onClick={() => setConfirming(true)}>Refund</button>;
}
