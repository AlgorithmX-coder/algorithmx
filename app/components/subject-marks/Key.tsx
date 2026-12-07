import { useId } from "react";
import NavTiltIcon from "@/app/components/landing-v2/NavTiltIcon";
import { idMaker, markArt, markBox } from "./chip";
import "./subject-marks.css";

/**
 * W4 Key: a 3D keycap in the brand gradient with a white tick on it. On
 * hover it leans with the nav's glass tilt (NavTiltIcon) and presses down:
 * the cap sinks into its skirt and the glow beneath it shrinks. Reduced
 * motion keeps the press instant.
 */
export default function Key({ size = 72 }: { size?: number }) {
  const id = idMaker(useId(), "xsmw4");
  return (
    <NavTiltIcon size={size}>
      <span className="xsm xsm-work xsm-w4" aria-hidden="true" style={markBox(size)}>
        <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
          <defs>
            <radialGradient id={id("g")} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#8b7bff" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#8b7bff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={id("k")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5a4ce6" />
              <stop offset="100%" stopColor="#21186e" />
            </linearGradient>
            <linearGradient id={id("t")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#7fe9ff" />
              <stop offset="100%" stopColor="#8f7bff" />
            </linearGradient>
          </defs>
          <ellipse className="xsm-w4-glow" cx="36" cy="63" rx="26" ry="5" fill={`url(#${id("g")})`} />
          <g className="xsm-w4-base">
            <rect x="10" y="12" width="52" height="50" rx="11" fill={`url(#${id("k")})`} stroke="#a69cff" strokeWidth="1.2" />
          </g>
          <g className="xsm-w4-cap">
            <rect x="16" y="13.5" width="40" height="38.5" rx="8.5" fill={`url(#${id("t")})`} />
            <path d="M24.5 14 H47.5 A8 8 0 0 1 55.5 22 V25 H16.5 V22 A8 8 0 0 1 24.5 14 Z" fill="#ffffff" opacity="0.2" />
            <rect x="16" y="13.5" width="40" height="38.5" rx="8.5" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1" />
            <path d="M26.5 34 33.5 41 46.5 27.5" fill="none" stroke="#1d1466" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 1.4)" />
            <path d="M26.5 34 33.5 41 46.5 27.5" fill="none" stroke="#ffffff" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      </span>
    </NavTiltIcon>
  );
}
