"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import type { PaidNotice } from "@/app/lib/individualDeleteRule";

/**
 * Delete an individual's account for good, from the danger zone at the
 * foot of their admin page. Calls POST /api/admin/individuals/delete.
 *
 * Built like DeleteOrgButton. When the account cannot be deleted here (a
 * pupil, a teacher, a firm's learner, staff) the button is shown greyed
 * with the reason beside it, so staff learn where to go instead. Otherwise
 * the red button only works once the person's email has been typed, and for
 * a paying customer once the box is ticked as well. The server checks every
 * rule again.
 */
export default function DeleteIndividualButton({ userId, email, refusal, notice }: { userId: string; email: string; refusal: string | null; notice: PaidNotice }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [ticked, setTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/individuals/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notice.paid ? { userId, confirmPaid: ticked } : { userId }),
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

  return (
    <DeleteIndividualView
      email={email}
      refusal={refusal}
      notice={notice}
      typed={typed}
      ticked={ticked}
      busy={busy}
      err={err}
      onType={setTyped}
      onTick={setTicked}
      onDelete={remove}
    />
  );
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
  notice,
  typed,
  ticked,
  busy,
  err,
  onType,
  onTick,
  onDelete,
}: {
  email: string;
  refusal: string | null;
  notice: PaidNotice;
  typed: string;
  ticked: boolean;
  busy: boolean;
  err: string | null;
  onType: (v: string) => void;
  onTick: (v: boolean) => void;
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

  const armed = emailMatches(typed, email) && (!notice.paid || ticked);
  return (
    <div className="ad-danger-controls" data-ready={armed ? "true" : "false"}>
      {notice.paid && (
        <>
          <div className="ad-made danger" id={whyId}>
            <b>
              {notice.unrefunded
                ? "This person has paid. Deleting the account does not refund them. If they are owed money, refund them in Stripe first."
                : "This person has a refunded payment."}
            </b>
            <p>The payment record is kept.</p>
          </div>
          <label className="ad-danger-tick">
            <input type="checkbox" checked={ticked} onChange={(e) => onTick(e.target.checked)} aria-describedby={whyId} />
            Delete this paying customer&apos;s account
          </label>
        </>
      )}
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
      <button type="button" className="ad-btn ad-btn-danger" data-armed={armed ? "true" : undefined} onClick={onDelete} disabled={busy || !armed}>
        {busy ? "Deleting…" : "Delete account"}
      </button>
      {err && <div className="ad-err">{err}</div>}
    </div>
  );
}
