import type { CSSProperties } from "react";
import { chipArt, chipBox, isSmallChip } from "./chip";
import "./course-marks.css";

/**
 * The Desk Ready mark (owner pick 2026-12-06, logo lab D2, "the click"): on
 * a dark blue night chip, a mouse pointer clicks a ringed button, a ripple
 * spreads out and a tick draws in. The first thing a beginner learns, done
 * right.
 *
 * Pure CSS motion; reduced motion (or a parent marked data-still or
 * data-paused) holds it still with the tick drawn. At 20px and under the
 * ring, tick and pointer are drawn heavier and the ripple is left out.
 */
export default function DeskClick({ size = 34, style }: { size?: number; style?: CSSProperties }) {
  const small = isSmallChip(size);
  const art = chipArt(size);
  return (
    <span className="xcm xcm-desk" data-small={small ? "" : undefined} aria-hidden="true" style={chipBox(size, style)}>
      <svg width={art} height={art} viewBox="0 0 72 72" focusable="false">
        {small ? null : <circle className="xcm-d-rip" cx="27" cy="27" r="12" fill="none" stroke="#9fd0ff" strokeWidth="2.4" />}
        <circle cx="27" cy="27" r="13" fill="rgba(120,180,255,0.18)" stroke="#9fd0ff" strokeWidth={small ? 4 : 2.4} />
        <path className="xcm-d-tick" d="M21 27 25.5 31.5 33 23.5" fill="none" stroke="#e9f4ff" strokeWidth={small ? 5 : 3.4} strokeLinecap="round" strokeLinejoin="round" />
        <g className="xcm-d-ptr">
          <path d="M38 36 L38 60 L44.5 53.5 L49 63 L53.5 61 L49 51.5 L58 51.5 Z" fill="#ffffff" stroke="#3a6ee0" strokeWidth={small ? 2.6 : 2.2} strokeLinejoin="round" />
        </g>
      </svg>
    </span>
  );
}
