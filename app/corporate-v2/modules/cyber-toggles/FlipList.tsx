"use client";

import "./ct.css";
import type { LearnScreen } from "@/app/ai-cleared/engine/types";
import { splitTag } from "./logic";

/* Cyber Awareness Modules 7 and 8: the items of a reading-page "toggles"
 * screen, all at once. Each is a switch, off by default as in the live
 * player; flipping it turns the manifest's `off` words into its `on`
 * words. `offset` is where this part starts in the screen's list, so the
 * flipped state is kept per item across the split parts. */

type Toggle = Extract<LearnScreen, { kind: "toggles" }>["toggles"][number];

export default function FlipList({ items, offset, flipped, onFlip, t }: { items: Toggle[]; offset: number; flipped: Record<number, boolean>; onFlip: (i: number) => void; t: (s: string) => string }) {
  return (
    <ul className="ct-flips">
      {items.map((g, k) => {
        const i = offset + k;
        const on = !!flipped[i];
        const { tag, text } = splitTag(t(on ? g.on : g.off));
        const label = t(g.label);
        return (
          <li key={i} className="ct-flip" data-on={on ? "1" : "0"}>
            <button type="button" role="switch" className="ct-switch" aria-checked={on} aria-label={label} onClick={() => onFlip(i)} />
            <button type="button" className="ct-flip-label" tabIndex={-1} onClick={() => onFlip(i)}>
              {label}
            </button>
            <p className="ct-flip-says" aria-live="polite">
              {tag && <b className="ct-flip-tag">{tag}:</b>}
              {tag && " "}
              {text}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
