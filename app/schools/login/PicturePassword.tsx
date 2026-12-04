"use client";

import { useMemo, useState } from "react";
import {
  PICTURE_KEYS,
  PICTURE_LABEL,
  SEQUENCE_LENGTH,
  type PictureKey,
} from "@/app/lib/pictures";
import PictureGlyph, { PICTURE_COLOUR } from "./PictureGlyph";
import type { CSSProperties } from "react";

/**
 * A password a six year old can use.
 *
 * Twelve pictures, tap three. No spelling, no keyboard, nothing to say out
 * loud. The owner rule that a child is never asked to say, write or type a
 * password in front of others is the whole reason this exists rather than a
 * text box.
 *
 * THE GRID IS SHUFFLED EVERY TIME. A child who watches a classmate tap the
 * top-left corner three times learns nothing, because next time the rocket is
 * somewhere else. It does not stop somebody watching WHICH pictures, and
 * nothing can at this age on a shared screen: that is why a teacher can reset
 * a child's pictures in one click.
 *
 * Progress shows as filled dots rather than the chosen pictures, so the
 * screen never displays the answer back at the room.
 */

const BACK_ARROW = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);

/** Fisher-Yates, seeded by nothing: a fresh order on every mount and after
 *  every wrong attempt. */
function shuffled<T>(xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function PicturePassword({
  pupilName,
  setup,
  busy,
  error,
  onDone,
  onBack,
}: {
  pupilName: string;
  /** First time in: the child picks their pictures, then taps them again to
   *  be sure they remember. */
  setup: boolean;
  busy: boolean;
  error: string | null;
  onDone: (sequence: string[]) => void;
  onBack: () => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [first, setFirst] = useState<string[] | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const [round, setRound] = useState(0);

  /* re-shuffles whenever the round changes, which is every attempt */
  const grid = useMemo(() => shuffled(PICTURE_KEYS), [round]);

  const confirming = setup && first !== null;

  const tap = (k: string) => {
    if (busy) return;
    setMismatch(false);
    const next = [...picked, k];
    if (next.length < SEQUENCE_LENGTH) { setPicked(next); return; }

    setPicked([]);
    setRound((r) => r + 1);

    if (!setup) { onDone(next); return; }
    if (first === null) { setFirst(next); return; }

    if (first.join(".") === next.join(".")) { onDone(next); return; }
    /* not the same three: start the choosing over, because a child who
       cannot repeat them now will not remember them next week */
    setFirst(null);
    setMismatch(true);
  };

  const heading = !setup
    ? "Tap your three pictures"
    : confirming
      ? "Tap the same three again"
      : "Choose three pictures";

  const under = !setup
    ? "The three you chose, in the same order."
    : confirming
      ? "So we know you will remember them."
      /* Owner, 2026-12-04: say that this is the password they will use to
         sign in every single time. */
      : "These three pictures are your password. Pick three you will remember. You will tap the same three, in the same order, every time you sign in.";

  return (
    <section className="sl-room" aria-labelledby="sxa-pupil-h">
      <div className="sl-ask">
        <p className="k"><i className="live" aria-hidden="true" />{pupilName}</p>
        <h1 id="sxa-pupil-h">{heading}</h1>
        <p className="say">{under}</p>

        <div className="sl-dots" role="img" aria-label={`${picked.length} of ${SEQUENCE_LENGTH} chosen`}>
          {Array.from({ length: SEQUENCE_LENGTH }, (_, i) => (
            <i key={i} className={i < picked.length ? "on" : undefined} />
          ))}
        </div>

        {mismatch && <p className="sl-err" role="alert">Those were not the same three. Have another go.</p>}
        {error && <p className="sl-err" role="alert">{error}</p>}
        {busy && <p className="sl-busy" role="status">Signing you in&hellip;</p>}

        <button type="button" className="sl-plain" onClick={onBack} disabled={busy}>
          {BACK_ARROW} Not {pupilName}?
        </button>
      </div>

      <div className="sl-pics">
        {grid.map((k) => (
          <button
            key={k}
            type="button"
            className="sl-pic"
            onClick={() => tap(k)}
            disabled={busy}
            aria-label={PICTURE_LABEL[k]}
            style={{ "--c": PICTURE_COLOUR[k] } as CSSProperties}
          >
            <PictureGlyph k={k} />
            <span className="lb" aria-hidden="true">{PICTURE_LABEL[k]}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
