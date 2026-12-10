"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * A form that says what it is about to do, and waits to be told yes.
 *
 * UAT 2026-12-10. The big jobs on a class (move everybody up, hand the class
 * to a colleague, end its year, move one child onto another course) each
 * happened on one press. A teacher who picked the wrong class from a list and
 * pressed the button had moved thirty children before they could read what
 * they had chosen, and the cost in places was in small print at the foot of
 * the page.
 *
 * So the first press does nothing but open a frame, beside the control, that
 * states the change in a sentence: who, where to, how many, what it costs and
 * what stays the same. Only "Yes" in that frame submits. Cancel, or picking
 * something else from the list, closes it.
 *
 * The same shape Remove has always had (RemovePupil.tsx, .sp-sure), now for
 * every action that is hard to take back. The form still posts to the same
 * server action with the same fields, so what happens after "Yes" is
 * unchanged.
 */
export interface ReviewChoice {
  value: string;
  /** The line in the list. */
  label: string;
  disabled?: boolean;
  /** The question, e.g. "Move all 28 pupils from 4B to 5 Oak?" */
  title: string;
  /** What will happen, in a sentence or two. */
  detail: string;
}

function Yes({ label, busy, tone }: { label: string; busy: string; tone?: "err" }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="axbtn" data-kind="yes" data-tone={tone} disabled={pending} aria-busy={pending}>
      {pending ? busy : label}
    </button>
  );
}

export default function ReviewForm({
  action,
  fields,
  pick,
  review,
  cta,
  ctaClass = "axbtn",
  yes,
  busy = "Working…",
  no = "Cancel",
  tone,
  className,
}: {
  action: (data: FormData) => void | Promise<void>;
  /** Hidden fields, posted as they are. */
  fields: Record<string, string>;
  /** A list to choose from first. Each choice carries its own review. */
  pick?: { name: string; ariaLabel: string; placeholder: string; choices: ReviewChoice[] };
  /** The review when there is nothing to choose. */
  review?: { title: string; detail: string };
  /** The first button: opens the review, changes nothing. */
  cta: string;
  ctaClass?: string;
  /** The button that actually does it. */
  yes: string;
  busy?: string;
  no?: string;
  /** "err" for a job that takes something away. */
  tone?: "err";
  className?: string;
}) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const select = useRef<HTMLSelectElement>(null);
  const chosen = pick ? pick.choices.find((c) => c.value === value) : undefined;
  const said = pick ? chosen : review;

  return (
    <form action={action} className={className} data-review={open ? "open" : undefined}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {pick && (
        <select
          ref={select}
          name={pick.name}
          value={value}
          required
          aria-label={pick.ariaLabel}
          onChange={(e) => {
            setValue(e.target.value);
            /* A different choice is a different question. */
            setOpen(false);
          }}
        >
          <option value="" disabled>
            {pick.placeholder}
          </option>
          {pick.choices.map((c) => (
            <option key={c.value} value={c.value} disabled={c.disabled}>
              {c.label}
            </option>
          ))}
        </select>
      )}
      {!open && (
        <button
          type="button"
          className={ctaClass}
          data-tone={tone}
          onClick={() => {
            /* Nothing chosen: the browser's own "pick one" message, on the list. */
            if (pick && !chosen) {
              select.current?.reportValidity();
              return;
            }
            setOpen(true);
          }}
        >
          {cta}
        </button>
      )}
      {open && said && (
        <div className="sp-sure" data-kind="review" data-tone={tone} role="group" aria-label={said.title}>
          <p>
            <b>{said.title}</b> {said.detail}
          </p>
          <div>
            <Yes label={yes} busy={busy} tone={tone} />
            <button type="button" className="axbtn" onClick={() => setOpen(false)}>
              {no}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
