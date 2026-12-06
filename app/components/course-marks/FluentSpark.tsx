import type { CSSProperties } from "react";
import { chipArt, chipBox, isSmallChip } from "./chip";
import "./course-marks.css";

/**
 * The AI Fluent mark (owner pick 2026-12-06, logo lab F3, "prompt to
 * spark"): on a violet chip, a prompt sign and a caret that blinks, then
 * turns into a cyan spark. You type, it works.
 *
 * Pure CSS motion; reduced motion (or a parent marked data-still or
 * data-paused) holds it still with the spark lit. At 20px and under the
 * prompt sign is drawn heavier.
 */
export default function FluentSpark({ size = 34, style }: { size?: number; style?: CSSProperties }) {
  const small = isSmallChip(size);
  const art = chipArt(size);
  return (
    <span className="xcm xcm-fluent" data-small={small ? "" : undefined} aria-hidden="true" style={chipBox(size, style)}>
      <svg width={art} height={art} viewBox="0 0 72 72" focusable="false">
        <path d="M14 26 25 36 14 46" fill="none" stroke="#ffffff" strokeWidth={small ? 6.6 : 5} strokeLinecap="round" strokeLinejoin="round" />
        <rect className="xcm-f-car" x="31" y="42" width="16" height={small ? 6.5 : 5} rx={small ? 3.25 : 2.5} fill="#ffffff" />
        <path className="xcm-f-sp" d="M47 20 C48.5 31 51 33.5 62 35 C51 36.5 48.5 39 47 50 C45.5 39 43 36.5 32 35 C43 33.5 45.5 31 47 20Z" fill="#8bf3ff" />
      </svg>
    </span>
  );
}
