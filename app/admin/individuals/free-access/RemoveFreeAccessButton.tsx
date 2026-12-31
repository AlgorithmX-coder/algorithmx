"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * The one button on /admin/individuals/free-access. Works only once DELETE
 * has been typed. Sends the people listed on the page, so the server can
 * refuse if the list has changed since it was read.
 */
export default function RemoveFreeAccessButton({ ids }: { ids: string[] }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/individuals/remove-free", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, confirm: typed.trim() }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string; deleted?: number; coursesRemoved?: number; failed?: { email: string; message: string }[] };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      const failed = j.failed?.length ? ` ${j.failed.length} could not be done: ${j.failed.map((f) => `${f.email} (${f.message})`).join(", ")}` : "";
      setDone(`Done. ${j.deleted ?? 0} account${j.deleted === 1 ? "" : "s"} deleted, free courses removed from ${j.coursesRemoved ?? 0} more.${failed}`);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="ad-made" role="status">{done}</p>;

  const armed = typed.trim() === "DELETE";
  return (
    <div className="ad-danger-controls" data-ready={armed ? "true" : "false"}>
      <label className="ad-confirm">
        Type <b>DELETE</b> to confirm
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="DELETE" autoComplete="off" spellCheck={false} aria-label="Type DELETE to confirm" />
      </label>
      <button type="button" className="ad-btn ad-btn-danger" data-armed={armed ? "true" : undefined} onClick={run} disabled={busy || !armed || ids.length === 0}>
        {busy ? "Removing…" : "Remove all free access"}
      </button>
      {err && <div className="ad-err">{err}</div>}
    </div>
  );
}
