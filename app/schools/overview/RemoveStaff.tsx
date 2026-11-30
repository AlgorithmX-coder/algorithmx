"use client";

import { useState } from "react";
import { removeStaffAction } from "./staff.actions";

/** Remove a member of staff, in two presses, saying what will happen first. */
export default function RemoveStaff({
  userId,
  name,
  classes,
  group,
  groups,
}: {
  userId: string;
  name: string;
  classes: number;
  group: string;
  groups: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await removeStaffAction(userId);
      if (!res.ok) setErr(res.error);
    } catch {
      setErr("Something went wrong. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="sp-btn" data-kind="ghost" aria-label={`Remove ${name}`} onClick={() => setOpen(true)}>
        Remove
      </button>
    );
  }
  return (
    <div role="group" aria-label={`Remove ${name}`} className="sxh-sure">
      <span className="sxh-note">
        <b>Remove {name}?</b> They lose access straight away.{" "}
        {classes > 0 ? `Their ${classes === 1 ? group : `${classes} ${groups}`} ${classes === 1 ? "comes" : "come"} to you. ` : ""}
        Your staff link changes, so send the new one to anybody still waiting to join.
      </span>
      <span>
        <button type="button" className="sp-btn yes" data-kind="ghost" onClick={go} disabled={busy}>
          {busy ? "Removing…" : "Yes, remove"}
        </button>
        <button type="button" className="sp-btn" data-kind="ghost" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </button>
      </span>
      {err && <p role="alert" className="sxh-msg bad">{err}</p>}
    </div>
  );
}
