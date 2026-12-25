"use client";

import type { KeyboardEvent } from "react";
import type { DataClass, ProveItem } from "@/app/ai-cleared/engine/types";
import { isRight } from "./prove";
import { isLongStem } from "./stem";

/* A Prove item in the main card (UAT 12-14, layout B): the situation and
 * the question, the answers straight under them as large targets, and the
 * reason beneath once one is picked. The coach keeps the item count, the
 * pass mark, the verdict and Next. Items with a simulated screen keep
 * their answers in the coach (Player.tsx), because the screen fills the
 * main card. The marking is prove.ts's, unchanged. */

export type ProveOption = { value: string; label: string; state: "" | "right" | "wrong" };

/* Each option's stored value (the class letter, or the option index as a
 * string, as prove.ts marks them), its words and its state once answered. */
export function proveOptions(q: ProveItem, picked: string | null, names: Record<DataClass, string>, t: (s: string) => string): ProveOption[] {
  if (q.kind === "classify")
    return q.options.map((o) => ({ value: o, label: names[o], state: picked === null ? "" : o === q.answer ? "right" : o === picked ? "wrong" : "" }));
  return q.options.map((o, oi) => ({ value: String(oi), label: t(o), state: picked === null ? "" : oi === q.answer ? "right" : String(oi) === picked ? "wrong" : "" }));
}

/* The verdict on a picked answer, worded as the player always has. */
export function proveVerdict(q: ProveItem, picked: string | null, names: Record<DataClass, string>): { tone: "ok" | "warn"; title: string } | null {
  if (picked === null) return null;
  const right = isRight(q, picked);
  return { tone: right ? "ok" : "warn", title: right ? "Correct." : q.kind === "classify" ? `It is ${names[q.answer]}.` : "Not quite." };
}

/* Up and Down (and Left and Right) move between the answers; Home and End
 * jump to the first and the last. Tab, Enter and Space work as on any
 * button. */
function onOptionsKey(e: KeyboardEvent<HTMLDivElement>) {
  const keys = ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"];
  if (!keys.includes(e.key)) return;
  const all = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button.cvp-opt"));
  const at = all.indexOf(document.activeElement as HTMLButtonElement);
  if (!all.length) return;
  e.preventDefault();
  const to = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : e.key === "ArrowDown" || e.key === "ArrowRight" ? (at + 1) % all.length : (at - 1 + all.length) % all.length;
  all[to]?.focus();
}

export default function ProveCard({
  q,
  picked,
  onPick,
  names,
  t,
  label,
  whyInCoach,
}: {
  q: ProveItem;
  picked: string | null;
  onPick: (value: string) => void;
  names: Record<DataClass, string>;
  t: (s: string) => string;
  /* the answers' group name, for a screen reader: "Item 2" */
  label: string;
  /* AI Cleared (UAT 12-24): the reason goes in the coach beside the
   * verdict, where the eye already is, not under the answers. */
  whyInCoach?: boolean;
}) {
  const opts = proveOptions(q, picked, names, t);
  const verdict = proveVerdict(q, picked, names);
  const answered = picked !== null;
  return (
    <article className="cvp-page" data-prove="true" data-layout="b">
      <div className="cvp-page-in">
        <div className="cvp-qcard">
          {q.kind === "classify" ? (
            <>
              <h1 className="cvp-h1">Which class is this?</h1>
              <blockquote className="cvp-stem-quote">&ldquo;{t(q.stem)}&rdquo;</blockquote>
            </>
          ) : (
            <>
              {q.scenario && <p className="cvp-scenario">{t(q.scenario)}</p>}
              <h1 className="cvp-h1 cvp-stem" data-long={isLongStem(q, t(q.stem)) ? "true" : undefined}>{t(q.stem)}</h1>
            </>
          )}
        </div>
        <div className="cvp-opts" data-place="main" data-answered={answered ? "true" : undefined} role="group" aria-label={label} onKeyDown={onOptionsKey}>
          {opts.map((o, i) => (
            <button
              key={o.value}
              type="button"
              className="cvp-opt"
              data-state={o.state}
              data-cls={q.kind === "classify" ? o.value : undefined}
              aria-disabled={answered ? "true" : undefined}
              onClick={() => {
                if (!answered) onPick(o.value);
              }}
            >
              <span className="cvp-opt-key" aria-hidden="true">{String.fromCharCode(65 + i)}</span>
              <span className="cvp-opt-text">{o.label}</span>
            </button>
          ))}
        </div>
        {/* the live region is always there, so the reason is read out as it lands */}
        {!whyInCoach && (
          <div className="cvp-why-slot" role="status" aria-live="polite">
            {verdict && (
              <div className={`cvp-why cv2-fb ${verdict.tone}`}>
                <b className="h">{verdict.title}</b>
                <p className="cvp-fb-p">{t(q.why)}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
