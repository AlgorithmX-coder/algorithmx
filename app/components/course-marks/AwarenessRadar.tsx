import { useId, type CSSProperties } from "react";
import { chipArt, chipBox, isSmallChip } from "./chip";
import "./course-marks.css";

/**
 * The Cyber Awareness mark (owner pick 2026-12-06, logo lab A2, "radar
 * lens"): on a magenta night chip, a magnifier with a radar sweep turning
 * inside the lens that spots a blip.
 *
 * Pure CSS motion; reduced motion (or a parent marked data-still or
 * data-paused) holds it still with the sweep beside the lit blip. The lens
 * clip has an id of its own per mark, so two on one page never clash. At
 * 20px and under the inner ring is left out and the lens and handle are
 * drawn heavier.
 */
export default function AwarenessRadar({ size = 34, style }: { size?: number; style?: CSSProperties }) {
  const clip = `xcma${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const small = isSmallChip(size);
  const art = chipArt(size);
  return (
    <span className="xcm xcm-aware" data-small={small ? "" : undefined} aria-hidden="true" style={chipBox(size, style)}>
      <svg width={art} height={art} viewBox="0 0 72 72" focusable="false">
        <defs>
          <clipPath id={clip}><circle cx="31" cy="31" r="16.5" /></clipPath>
        </defs>
        <circle cx="31" cy="31" r="18" fill="rgba(240,106,184,0.12)" stroke="#ffc2e6" strokeWidth={small ? 4.4 : 3} />
        {small ? null : <circle cx="31" cy="31" r="9" fill="none" stroke="rgba(255,194,230,0.35)" strokeWidth="1.4" />}
        <g clipPath={`url(#${clip})`}>
          <g className="xcm-a-sw">
            <path d="M31 31 L31 13 A18 18 0 0 1 46 21 Z" fill="rgba(255,143,208,0.55)" />
          </g>
        </g>
        <circle className="xcm-a-blip" cx="38" cy="22" r={small ? 3.8 : 2.8} fill="#ffffff" />
        <path d="M44 44 L59 59" stroke="#ffc2e6" strokeWidth={small ? 8 : 6} strokeLinecap="round" />
      </svg>
    </span>
  );
}
