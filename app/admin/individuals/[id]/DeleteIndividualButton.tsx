"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Delete a free individual's account for good, from the danger zone at the
 * foot of their admin page. Calls POST /api/admin/individuals/delete.
 *
 * Built like DeleteOrgButton. When the account cannot be deleted here (a
 * pupil, a teacher, a firm's learner, staff, someone who has paid) the
 * button is shown greyed with the reason beside it, so staff learn where
 * to go instead. Otherwise the red button only works once the person's
 * email has been typed. The server checks every rule again.
 */
export default function DeleteIndividualButton({ userId, email, refusal }: { userId: string; email: string; refusal: string | null }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/individuals/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      router.push("/admin/individuals?deleted=1");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return <DeleteIndividualView email={email} refusal={refusal} typed={typed} busy={busy} err={err} onType={setTyped} onDelete={remove} />;
}

/** The person's address, ignoring case and stray spaces at either end. */
export function emailMatches(typed: string, email: string): boolean {
  return typed.trim().toLowerCase() === email.trim().toLowerCase();
}

/** Everything the control draws, with no state of its own, so each state
 *  can be rendered and checked on its own. */
export function DeleteIndividualView({
  email,
  refusal,
  typed,
  busy,
  err,
  onType,
  onDelete,
}: {
  email: string;
  refusal: string | null;
  typed: string;
  busy: boolean;
  err: string | null;
  onType: (v: string) => void;
  onDelete: () => void;
}) {
  const whyId = useId();

  /* aria-disabled rather than disabled, so the button can still be reached
     by keyboard and the reason is read out with it. */
  if (refusal) {
    return (
      <div className="ad-danger-row">
        <button type="button" className="ad-btn ad-btn-danger" aria-disabled="true" aria-describedby={whyId}>
          Delete account
        </button>
        <p className="ad-note" id={whyId}>{refusal}</p>
      </div>
    );
  }

  const matches = emailMatches(typed, email);
  return (
    <div className="ad-danger-controls" data-ready={matches ? "true" : "false"}>
      <label className="ad-confirm">
        Type <b>{email}</b> to confirm
        <input
          value={typed}
          onChange={(e) => onType(e.target.value)}
          placeholder={email}
          autoComplete="off"
          spellCheck={false}
          aria-label={`Type ${email} to confirm deletion`}
        />
      </label>
      <button type="button" className="ad-btn ad-btn-danger" data-armed={matches ? "true" : undefined} onClick={onDelete} disabled={busy || !matches}>
        {busy ? "Deleting…" : "Delete account"}
      </button>
      {err && <div className="ad-err">{err}</div>}
    </div>
  );
}
