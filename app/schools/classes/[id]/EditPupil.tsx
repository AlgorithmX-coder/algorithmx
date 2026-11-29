"use client";

import { useState, useTransition } from "react";
import { renamePupilAction } from "../class.actions";

/** Correct a pupil's name, in place. */
export default function EditPupil({
  childProfileId,
  classId,
  name,
  familyName,
}: {
  childProfileId: string;
  classId: string;
  name: string;
  familyName: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  if (!open) {
    return (
      <button type="button" className="sp-text" aria-label={`Correct the name of ${name} ${familyName ?? ""}`.trim()} onClick={() => setOpen(true)}>
        Edit name
      </button>
    );
  }
  return (
    <form
      className="sp-edit"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setErr(null);
        start(async () => {
          const res = await renamePupilAction(fd);
          if (res.ok) setOpen(false);
          else setErr(res.error);
        });
      }}
    >
      <input type="hidden" name="childProfileId" value={childProfileId} />
      <input type="hidden" name="classId" value={classId} />
      <input name="name" defaultValue={name} maxLength={30} required aria-label="First name" autoComplete="off" />
      <input name="familyName" defaultValue={familyName ?? ""} maxLength={30} placeholder="Family name" aria-label="Family name" autoComplete="off" />
      <button type="submit" className="axbtn" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <button type="button" className="axbtn" disabled={pending} onClick={() => setOpen(false)}>Cancel</button>
      {err && <p role="alert">{err}</p>}
    </form>
  );
}
