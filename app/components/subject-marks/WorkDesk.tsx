import { useId } from "react";
import { idMaker, markArt, markBox, sparkPath } from "./chip";
import "./subject-marks.css";

/**
 * W1 Desk: a glass monitor with a pointer rising up its screen and a cyan
 * four-point spark that twinkles at the pointer's tip when it arrives.
 * Reduced motion, or a parent marked data-still, holds the pointer up with
 * the spark lit.
 */
export default function WorkDesk({ size = 72 }: { size?: number }) {
  const id = idMaker(useId(), "xsmw1");
  return (
    <span className="xsm xsm-work" aria-hidden="true" style={markBox(size)}>
      <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
        <defs>
          <linearGradient id={id("e")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8bf3ff" />
            <stop offset="100%" stopColor="#a69cff" />
          </linearGradient>
          <linearGradient id={id("s")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1d3a8a" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#2a1f78" stopOpacity="0.9" />
          </linearGradient>
          <clipPath id={id("c")}><rect x="9" y="11" width="54" height="37" rx="5" /></clipPath>
        </defs>
        <path d="M31 48 H41 L43 56 H29 Z" fill="rgba(143,138,255,0.35)" stroke={`url(#${id("e")})`} strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="22" y="55.5" width="28" height="4.6" rx="2.3" fill="#c9c4ff" />
        <rect x="9" y="11" width="54" height="37" rx="5" fill={`url(#${id("s")})`} stroke={`url(#${id("e")})`} strokeWidth="2.8" />
        <g clipPath={`url(#${id("c")})`}>
          <path d="M9 11 H34 L18 48 H9 Z" fill="#ffffff" opacity="0.08" />
          <g className="xsm-w1-ptr">
            <path d="M35 24 L35 41 L38.9 37.4 L41.5 43.2 L44.35 41.9 L41.8 36.2 L47.1 36.2 Z" fill="#ffffff" stroke="#4b3fd8" strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </g>
        <g transform="translate(29.6 19.4)"><path className="xsm-w1-sp" d={sparkPath(5.6)} fill="#8bf3ff" /></g>
      </svg>
    </span>
  );
}
