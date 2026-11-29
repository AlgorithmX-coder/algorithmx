"use client";

import { useState, useTransition } from "react";
import { editClassAction } from "../class.actions";
import type { SchoolWords } from "../../words";

/** What a class is called, and its year. */
export default function EditClass({
  classId,
  name,
  yearGroup,
  w,
}: {
  classId: string;
  name: string;
  yearGroup: number | null;
  w: SchoolWords;
}) {
  const [pending, start] = useTransition();
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="share">
      <h3>Edit this {w.group}</h3>
      <form
        className="sharerow"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setSaid(null);
          start(async () => {
            const res = await editClassAction(fd);
            setSaid(res.ok ? { ok: true, text: res.message ?? "Saved." } : { ok: false, text: res.error });
          });
        }}
      >
        <input type="hidden" name="classId" value={classId} />
        <label className="grow">
          <span>What the {w.group} is called</span>
          <input name="name" defaultValue={name} maxLength={40} required />
        </label>
        <label>
          <span>{w.yearLabel}</span>
          <input name="yearGroup" type="number" min={1} max={13} defaultValue={yearGroup ?? ""} />
        </label>
        <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </form>
      {said && <p className={said.ok ? "sharedone" : "shareerr"} role="status">{said.text}</p>}
    </div>
  );
}
