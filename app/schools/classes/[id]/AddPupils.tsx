"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { addPupilsAction } from "../class.actions";
import { splitPupilList, unclearLines } from "@/app/lib/pupilName";
import type { SchoolWords } from "../../words";

/**
 * Put children in a class, by name.
 *
 * A textarea rather than a row of fields, because the register already exists
 * somewhere and the fastest thing a teacher can do is paste it. One pupil per
 * line, "Tom Baker" or a school system's "Baker, Tom".
 *
 * What was understood is read back underneath BEFORE the button is pressed,
 * because every name spends a place: a register pasted in the wrong shape is
 * seen here rather than discovered afterwards in the licence. Somebody already
 * in the class is asked about, for the same reason.
 *
 * The family name is there so a teacher can tell two children called Tom
 * apart (owner, 2026-11-27). A child is never shown one. See
 * app/lib/pupilName.ts.
 */
const SHOW = 40;

export default function AddPupils({
  classId,
  placesLeft,
  w,
  askLine,
}: {
  classId: string;
  placesLeft: number;
  /* groups of young people, not classes of pupils */
  w: SchoolWords;
  /** Who to ask for more places, as a sentence: the lead, for a teacher;
   *  us, for the lead. See whoAddsPlaces. */
  askLine?: string;
}) {
  const [pending, start] = useTransition();
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const [repeats, setRepeats] = useState<string[]>([]);
  const [text, setText] = useState("");
  const form = useRef<HTMLFormElement>(null);

  const list = useMemo(() => splitPupilList(text), [text]);
  const unclear = useMemo(() => unclearLines(text), [text]);
  const count = list.length;

  const submit = (allowRepeats: boolean) => {
    const fd = new FormData();
    fd.set("classId", classId);
    fd.set("names", text);
    if (allowRepeats) fd.set("allowRepeats", "yes");
    setSaid(null);
    setRepeats([]);
    start(async () => {
      const res = await addPupilsAction(fd);
      if (res.ok) {
        setSaid({ ok: true, text: res.message ?? "Added." });
        setText("");
      } else if (res.repeats?.length) {
        setRepeats(res.repeats);
      } else {
        setSaid({ ok: false, text: res.error });
      }
    });
  };

  const over = count > placesLeft;
  /* Every teacher draws on one shared pool, so an empty pool is the lead's
     to refill, and a teacher is told who that is rather than handed our
     address. */
  const whoToAsk = askLine ?? "Email admissions@algorithmx.co.uk to add places.";

  return (
    <div className="share">
      <h3>Add {w.people}</h3>
      <p className="sharelede">
        One {w.person} on each line, like Tom Baker. Paste your register straight in: family name
        first works too, like Baker, Tom.
      </p>

      <form
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
      >
        <label className="pupilbox">
          <span>Names</span>
          <textarea
            name="names"
            rows={4}
            value={text}
            placeholder={"Ada Okafor\nSam Reid\nPriya Nair\nTom Baker"}
            onChange={(e) => {
              setText(e.target.value);
              setRepeats([]);
              setSaid(null);
            }}
          />
        </label>

        {count > 0 && unclear.length === 0 && (
          <div className="sp-read" aria-live="polite">
            <p>
              <b>{count} {count === 1 ? w.person : w.people}.</b> Check these before you add them.
            </p>
            <ul>
              {list.slice(0, SHOW).map((p, i) => (
                <li key={i}>
                  <b>{p.name}</b> {p.familyName ?? <i>no family name</i>}
                </li>
              ))}
              {count > SHOW && <li>and {count - SHOW} more</li>}
            </ul>
          </div>
        )}
        {unclear.length > 0 && (
          <p className="shareerr">
            Put one {w.person} on each line. This line has more than one comma: &ldquo;{unclear[0].slice(0, 60)}&rdquo;.
          </p>
        )}

        <div className="sharerow" style={{ marginTop: 12 }}>
          <button type="submit" disabled={pending || count === 0 || unclear.length > 0 || over || placesLeft <= 0}>
            {pending ? "Adding…" : count === 0 ? `Add ${w.people}` : `Add ${count} ${count === 1 ? w.person : w.people}`}
          </button>
          <span className="pupilcount">
            {placesLeft <= 0
              ? `Every place in the ${w.noun}'s shared pool is used. ${whoToAsk}`
              : over
                ? `That is ${count - placesLeft} more than the ${placesLeft} place${placesLeft === 1 ? "" : "s"} left in the ${w.noun}'s shared pool. ${whoToAsk}`
                : `${placesLeft} place${placesLeft === 1 ? "" : "s"} left in the ${w.noun}'s shared pool.`}
          </span>
        </div>
      </form>

      {repeats.length > 0 && (
        <div className="shareerr" role="alert">
          <p>
            <b>Nobody has been added yet.</b> {repeats.slice(0, 6).join(", ")}
            {repeats.length > 6 ? ` and ${repeats.length - 6} more` : ""}{" "}
            {repeats.length === 1 ? "is" : "are"} already in this {w.group}, or on your list twice. Adding a name again
            spends another place.
          </p>
          <div className="sharerow" style={{ marginTop: 10 }}>
            <button type="button" className="axbtn" disabled={pending} onClick={() => submit(true)}>
              {repeats.length === 1 ? "It is a different child, add anyway" : "They are different children, add anyway"}
            </button>
            <button type="button" className="axbtn" onClick={() => setRepeats([])}>
              Go back and change the list
            </button>
          </div>
        </div>
      )}
      {said && <p className={said.ok ? "sharedone" : "shareerr"}>{said.text}</p>}
    </div>
  );
}
