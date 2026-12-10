"use client";

import { useEffect, useState } from "react";

/**
 * The teacher's own words on a report (UAT 2026-12-10).
 *
 * A report said what the children had done and gave the teacher nowhere to
 * say anything about it. This is a box to type in on screen, and the same
 * words set as plain text on the paper under "Teacher's notes".
 *
 * NOT STORED. The words are printed and that is all. They are never sent to
 * AlgorithmX and never written to the database: what a school holds with us
 * about a child is a name, a colour and a class, and a free-text note about
 * a child would be a new kind of record. They are kept for this tab only
 * (sessionStorage), so a reload or a trip to another page does not lose
 * them, and they are gone when the tab closes.
 *
 * On paper the box itself is not printed, because a text box clips long
 * text. A plain block carries the words instead, and with nothing typed the
 * whole section stays off the sheet.
 */
export default function TeacherNotes({
  storageKey,
  about,
}: {
  /** Which report this is, so two reports in one tab keep separate notes. */
  storageKey: string;
  /** "this class" / the pupil's name: what the notes are about. */
  about: string;
}) {
  const [text, setText] = useState("");
  const key = `ax-report-notes:${storageKey}`;

  useEffect(() => {
    try {
      const kept = window.sessionStorage.getItem(key);
      if (kept) setText(kept);
    } catch {
      /* Storage off: the box still works, it just forgets on reload. */
    }
  }, [key]);

  const change = (v: string) => {
    setText(v);
    try {
      if (v) window.sessionStorage.setItem(key, v);
      else window.sessionStorage.removeItem(key);
    } catch {}
  };

  return (
    <section className="tnotes" data-empty={text.trim() ? undefined : ""}>
      <h2>Teacher&rsquo;s notes</h2>
      <label className="tedit">
        <span>
          Add your own notes about {about}. They print at the end of the report. They are not
          saved or sent anywhere, so print before you close this tab.
        </span>
        <textarea
          value={text}
          onChange={(e) => change(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Type here…"
        />
      </label>
      <p className="tprint">{text}</p>
    </section>
  );
}
