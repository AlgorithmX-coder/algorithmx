import { useId } from "react";
import { idMaker, markArt, markBox, sparkPath } from "./chip";
import "./subject-marks.css";

/**
 * W2 Case: a glass briefcase with a soft specular highlight and a cyan
 * spark that twinkles on the corner of its clasp; on hover a sheen crosses the glass.
 * Reduced motion, or a parent marked data-still, holds the spark lit.
 */
export default function Case({ size = 72 }: { size?: number }) {
  const id = idMaker(useId(), "xsmw2");
  return (
    <span className="xsm xsm-work" aria-hidden="true" style={markBox(size)}>
      <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
        <defs>
          <linearGradient id={id("e")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8bf3ff" />
            <stop offset="100%" stopColor="#a69cff" />
          </linearGradient>
          <linearGradient id={id("b")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8bf3ff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6a4bff" stopOpacity="0.36" />
          </linearGradient>
          <radialGradient id={id("h")} cx="0.3" cy="0.2" r="0.6">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id("sh")} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={id("c")}><rect x="9" y="22" width="54" height="38" rx="7" /></clipPath>
        </defs>
        <path d="M26 22 V17 A5 5 0 0 1 31 12 H41 A5 5 0 0 1 46 17 V22" fill="none" stroke={`url(#${id("e")})`} strokeWidth="3.4" strokeLinecap="round" />
        <rect x="9" y="22" width="54" height="38" rx="7" fill={`url(#${id("b")})`} stroke={`url(#${id("e")})`} strokeWidth="2.8" />
        <g clipPath={`url(#${id("c")})`}>
          <rect x="9" y="22" width="54" height="38" fill={`url(#${id("h")})`} />
          <path d="M9 38 H63" stroke="#c9c4ff" strokeOpacity="0.7" strokeWidth="1.6" />
          <g transform="skewX(-18)"><rect className="xsm-w2-sheen" x="-4" y="16" width="14" height="50" fill={`url(#${id("sh")})`} /></g>
        </g>
        <rect x="29.5" y="33" width="13" height="10" rx="2.6" fill="#e9e6ff" stroke="#6a4bff" strokeWidth="1.4" />
        <rect x="33" y="36.2" width="6" height="3.6" rx="1.2" fill="#6a4bff" />
        <g transform="translate(42.6 32.6)">
          <g className="xsm-w2-sp">
            <path d={sparkPath(7.4)} fill="#8bf3ff" />
            <path d={sparkPath(3.4)} fill="#ffffff" />
          </g>
        </g>
      </svg>
    </span>
  );
}
