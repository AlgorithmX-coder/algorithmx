"use client";

/* The desk and the iPhone on a narrow screen (Cyber Awareness practices on
 * the ibx-screen layout, inbox.css). A wide screen shows both side by side,
 * as before. When the screen is too narrow for both (DESK_SIDE_MAX, decided
 * by the screen's own width in inbox.css, never by module), it shows one at
 * a time at full width, with a two-way switch above them. The practice says
 * which side its current step needs; the learner can switch at any time, and
 * a dot (and the words "something new" for a screen reader) marks the side
 * that has something new on it. */

import { useCallback, useEffect, useState } from "react";

export type DeskSide = "computer" | "phone";

/** The screen at or under this width shows one side at a time: below it
 * Outlook, beside a 250px iPhone, would be under 320px. */
export const DESK_SIDE_MAX = 600;

/** The side in front: the one the step needs (`want`), unless the learner
 * switched during this step (`step` changes when a new step starts, so a
 * new step brings its own side to the front). `bring` moves to a side from
 * an action, such as dialling a number found on the desk. */
export function useDeskSide(want: DeskSide, step: string | number) {
  const [pick, setPick] = useState<{ step: string | number; side: DeskSide } | null>(null);
  const side = sideInFront(want, step, pick);
  const bring = useCallback((s: DeskSide) => setPick({ step, side: s }), [step]);
  return { side, bring };
}

/** The pure rule behind useDeskSide. */
export function sideInFront(want: DeskSide, step: string | number, pick: { step: string | number; side: DeskSide } | null): DeskSide {
  return pick && pick.step === step ? pick.side : want;
}

/** The dot goes on the side that is not in front and has something new. */
export function freshSide(side: DeskSide, fresh: Partial<Record<DeskSide, boolean>>): DeskSide | null {
  const other: DeskSide = side === "computer" ? "phone" : "computer";
  return fresh[other] ? other : null;
}

const LABEL: Record<DeskSide, string> = { computer: "Computer", phone: "Phone" };

/** The two-way switch. Drawn always; inbox.css shows it only on a narrow
 * screen. `labels` renames a side where it is not a computer (Module 8's
 * photo of the train). */
export function DeskSwitch({
  side,
  onSide,
  fresh = {},
  labels = {},
}: {
  side: DeskSide;
  onSide: (s: DeskSide) => void;
  fresh?: Partial<Record<DeskSide, boolean>>;
  labels?: Partial<Record<DeskSide, string>>;
}) {
  const dot = freshSide(side, fresh);
  return (
    <div className="ibx-switch" role="group" aria-label="Show">
      {(["computer", "phone"] as const).map((s) => (
        <button key={s} type="button" className="ibx-switch-btn" aria-pressed={side === s} data-fresh={dot === s || undefined} onClick={() => onSide(s)}>
          {labels[s] ?? LABEL[s]}
          {dot === s && (
            <>
              <i className="ibx-switch-dot" aria-hidden="true" />
              <span className="ibx-sr">, something new</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}

/* ---------- the iPhone tucked away on a wide screen ----------
 * UAT 12-20 (Cyber Awareness): Outlook was squashed by the iPhone beside
 * it, "maybe give the option to collapse the phone UI until needed". On a
 * screen wide enough for both, a handle between the desk and the iPhone
 * tucks the iPhone into a slim "Phone" tab, giving the desk its width. It
 * comes back by itself while a step needs it (the step's side is the
 * phone, or something new is on it) and tucks again after. Hiding it
 * during such a step hides it for that step. The learner's last choice is
 * kept on this device for every practice. A narrow screen keeps the
 * two-way switch above and never shows the handle (inbox.css). */

const TUCK_KEY = "cv2:phone-tucked";

/** Whether the iPhone is out: the learner's choice for this step if they
 * made one, else out unless they tucked it and the step does not need it. */
export function phoneOut(tucked: boolean, need: boolean, step: string | number, pick: { step: string | number; out: boolean } | null): boolean {
  if (pick && pick.step === step) return pick.out;
  return !tucked || need;
}

export function usePhoneTuck(step: string | number, need: boolean) {
  const [tucked, setTucked] = useState(false);
  const [pick, setPick] = useState<{ step: string | number; out: boolean } | null>(null);
  useEffect(() => {
    try {
      setTucked(window.localStorage.getItem(TUCK_KEY) === "1");
    } catch {
      /* blocked storage: out, as before */
    }
  }, []);
  const out = phoneOut(tucked, need, step, pick);
  const toggle = useCallback(() => {
    const next = !out;
    setPick({ step, out: next });
    setTucked(!next);
    try {
      window.localStorage.setItem(TUCK_KEY, next ? "0" : "1");
    } catch {
      /* the choice lasts this visit only */
    }
  }, [out, step]);
  return { out, toggle };
}

/** The handle (iPhone out) or the slim tab (tucked). Drawn always;
 * inbox.css places it between the desk and the iPhone and shows it only
 * on a screen wide enough for both. */
export function PhoneDock({ out, onToggle, fresh }: { out: boolean; onToggle: () => void; fresh?: boolean }) {
  return (
    <button
      type="button"
      className="ibx-dock"
      data-tucked={out ? undefined : ""}
      aria-expanded={out}
      aria-label={out ? "Tuck the phone away" : fresh ? "Show the phone, something new" : "Show the phone"}
      title={out ? "Tuck the phone away" : "Show the phone"}
      onClick={onToggle}
    >
      {out ? (
        <svg className="ibx-dock-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <rect x="5" y="1.75" width="8" height="14.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M7.75 13.75h2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="ibx-dock-word">Phone</span>
          {fresh && <i className="ibx-switch-dot" aria-hidden="true" />}
        </>
      )}
    </button>
  );
}

/** Wire a practice in one line: the side in front, the switch, the
 * phone's tuck handle, and a bring for actions. */
export function useDeskSwitch(want: DeskSide, step: string | number, fresh: Partial<Record<DeskSide, boolean>> = {}, labels?: Partial<Record<DeskSide, string>>) {
  const { side, bring } = useDeskSide(want, step);
  const tuck = usePhoneTuck(step, want === "phone" || !!fresh.phone);
  const sw = (
    <>
      <DeskSwitch side={side} onSide={bring} fresh={fresh} labels={labels} />
      <PhoneDock out={tuck.out} onToggle={tuck.toggle} fresh={!!fresh.phone} />
    </>
  );
  return { side, bring, sw };
}
