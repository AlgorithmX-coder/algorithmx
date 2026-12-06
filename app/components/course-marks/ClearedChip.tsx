import type { CSSProperties } from "react";
import { chipArt, chipBox, isSmallChip } from "./chip";
import "./course-marks.css";

/**
 * The AI Cleared mark (owner pick 2026-12-06, logo lab C4, "the AI chip"):
 * on a teal night chip, a processor chip with pins that glow in turn and a
 * tick that draws in on its face. AI, checked and cleared.
 *
 * Pure CSS motion; reduced motion (or a parent marked data-still or
 * data-paused) holds it still with every pin lit and the tick drawn. At
 * 20px and under it keeps eight pins instead of twelve and draws every
 * stroke heavier, so the pins stay apart.
 */
const PINS_ALL = [
  "M26 8v7", "M36 8v7", "M46 8v7",
  "M26 57v7", "M36 57v7", "M46 57v7",
  "M8 26h7", "M8 36h7", "M8 46h7",
  "M57 26h7", "M57 36h7", "M57 46h7",
];
/* the middle pin of each side goes at small sizes */
const PINS_SMALL = PINS_ALL.filter((d) => !/(^M36 )|( 36h)/.test(d));

export default function ClearedChip({ size = 34, style }: { size?: number; style?: CSSProperties }) {
  const small = isSmallChip(size);
  const art = chipArt(size);
  const pins = small ? PINS_SMALL : PINS_ALL;
  return (
    <span className="xcm xcm-clear" data-small={small ? "" : undefined} aria-hidden="true" style={chipBox(size, style)}>
      <svg width={art} height={art} viewBox="0 0 72 72" focusable="false">
        <g stroke="#9ff6ff" strokeWidth={small ? 4.4 : 2.6} strokeLinecap="round">
          {pins.map((d, i) => <path key={d} className="xcm-c-pin" data-late={i % 2 ? "" : undefined} d={d} />)}
        </g>
        <rect x="15" y="15" width="42" height="42" rx="8" fill="rgba(0,200,230,0.16)" stroke="#9ff6ff" strokeWidth={small ? 4 : 2.8} />
        <path className="xcm-c-tick" d="M26 36 33 43 47 29" pathLength={28} fill="none" stroke="#eaffff" strokeWidth={small ? 6 : 4.4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
