"use client";

/* The desk and the iPhone on a narrow screen (Cyber Awareness practices on
 * the ibx-screen layout, inbox.css). A wide screen shows both side by side,
 * as before. When the screen is too narrow for both (DESK_SIDE_MAX, decided
 * by the screen's own width in inbox.css, never by module), it shows one at
 * a time at full width, with a two-way switch above them. The practice says
 * which side its current step needs; the learner can switch at any time, and
 * a dot (and the words "something new" for a screen reader) marks the side
 * that has something new on it. */

import { useCallback, useState } from "react";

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

/** Wire a practice in one line: the side in front, the switch, and a
 * bring for actions. */
export function useDeskSwitch(want: DeskSide, step: string | number, fresh: Partial<Record<DeskSide, boolean>> = {}, labels?: Partial<Record<DeskSide, string>>) {
  const { side, bring } = useDeskSide(want, step);
  const sw = <DeskSwitch side={side} onSide={bring} fresh={fresh} labels={labels} />;
  return { side, bring, sw };
}
