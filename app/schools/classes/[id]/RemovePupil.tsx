"use client";

import { useState, useTransition } from "react";
import { removePupilAction } from "../class.actions";

/**
 * Remove a child, in two presses, saying what goes.
 *
 * It used to be one press on a word beside Move, with no question, and it
 * deletes the account and every week of work with it.
 */
export default function RemovePupil({
  childProfileId,
  classId,
  name,
  hasBeenIn,
}: {
  childProfileId: string;
  classId: string;
  name: string;
  /** They have signed in or done something, so the place will not come back. */
  hasBeenIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  if (!open) {
    return (
      <button type="button" className="sp-text-err" aria-label={`Remove ${name}`} onClick={() => setOpen(true)}>
        Remove
      </button>
    );
  }
  return (
    <div className="sp-sure" role="group" aria-label={`Remove ${name}`}>
      <p>
        <b>Remove {name}?</b>{" "}
        {hasBeenIn
          ? "Their account and all their work are deleted. This cannot be undone, and the place stays used."
          : "They have not signed in yet, so the place comes back."}
      </p>
      <div>
        <button
          type="button"
          className="axbtn"
          data-tone="err"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await removePupilAction(childProfileId, classId);
              if (!res.ok) setErr(res.error);
            })
          }
        >
          {pending ? "Removing…" : "Yes, remove"}
        </button>
        <button type="button" className="axbtn" disabled={pending} onClick={() => setOpen(false)}>
          Keep
        </button>
      </div>
      {err && <p role="alert">{err}</p>}
    </div>
  );
}
