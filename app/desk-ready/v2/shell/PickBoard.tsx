"use client";

import { useState, type ReactNode } from "react";
import { Btn, Tick, useShuffled } from "./ui";

/* Choose the better line (or tick every one that applies), in the frame,
 * beside what the choice is about. The options arrive in a fixed order and
 * are shuffled once after mount. Locked shows the right ones ticked. */

export function PickBoard({ show, options, several, locked, onCheck }: { show?: ReactNode; options: { text: string; correct?: boolean }[]; several?: boolean; locked?: boolean; onCheck: (picked: string[]) => void }) {
  const shuffled = useShuffled(options.map((o) => o.text));
  const [picked, setPicked] = useState<string[]>([]);
  const isRight = (t: string) => !!options.find((o) => o.text === t)?.correct;
  const toggle = (t: string) => {
    if (locked) return;
    setPicked((p) => (several ? (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]) : [t]));
  };
  return (
    <div className="dr2-pick" data-several={several ? "" : undefined}>
      {show && <div className="dr2-pick-show">{show}</div>}
      <div className="dr2-pick-k">{several ? "Tick every one that applies" : "Choose the better one"}</div>
      <div className="dr2-pick-opts" role={several ? "group" : "radiogroup"}>
        {shuffled.map((t) => {
          const on = locked ? isRight(t) : picked.includes(t);
          return (
            <button key={t} type="button" className="dr2-pick-opt" role={several ? "checkbox" : "radio"} aria-checked={on} data-on={on ? "" : undefined} data-locked={locked ? "" : undefined} data-sim={`pick.${t.slice(0, 24)}`} onClick={() => toggle(t)}>
              <span className="dr2-pick-mark" aria-hidden>
                {on && (locked || several) ? <Tick size={14} /> : null}
              </span>
              <span className="dr2-pick-text">{t}</span>
            </button>
          );
        })}
      </div>
      {!locked && (
        <div style={{ marginTop: 12 }}>
          <Btn onClick={() => onCheck(picked)}>Check my answer</Btn>
        </div>
      )}
    </div>
  );
}
