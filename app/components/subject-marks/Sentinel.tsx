import { useId } from "react";
import { idMaker, markArt, markBox } from "./chip";
import "./subject-marks.css";

/**
 * C1 Sentinel: a solid shield in a green-to-mint gradient with a keyhole cut
 * clean through it, and a thin bright scan line that sweeps down it every
 * six seconds. Reduced motion, or a parent marked data-still, hides the scan.
 */
const SHIELD = "M36 6 L60 14 V32 C60 48 50 59 36 65 C22 59 12 48 12 32 V14 Z";
const LEFT_HALF = "M36 6 L12 14 V32 C12 48 22 59 36 65 Z";

export default function Sentinel({ size = 72 }: { size?: number }) {
  const id = idMaker(useId(), "xsmc1");
  return (
    <span className="xsm xsm-cyber" aria-hidden="true" style={markBox(size)}>
      <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
        <defs>
          <linearGradient id={id("g")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8affc0" />
            <stop offset="50%" stopColor="#2fd27c" />
            <stop offset="100%" stopColor="#0a6e3a" />
          </linearGradient>
          <linearGradient id={id("t")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#eafff3" stopOpacity="0" />
            <stop offset="100%" stopColor="#eafff3" stopOpacity="0.7" />
          </linearGradient>
          <mask id={id("m")} maskUnits="userSpaceOnUse" x="0" y="0" width="72" height="72">
            <path d={SHIELD} fill="#fff" />
            <circle cx="36" cy="30" r="5.4" fill="#000" />
            <path d="M33.2 32.5 H38.8 L40.4 46 H31.6 Z" fill="#000" />
          </mask>
        </defs>
        <g mask={`url(#${id("m")})`}>
          <path d={SHIELD} fill={`url(#${id("g")})`} />
          <path d={LEFT_HALF} fill="#ffffff" opacity="0.16" />
          <g className="xsm-c1-scan">
            <rect x="8" y="-6" width="56" height="10" fill={`url(#${id("t")})`} />
            <rect x="8" y="3" width="56" height="2" fill="#ffffff" />
          </g>
        </g>
        <path d={SHIELD} fill="none" stroke="#e6fff1" strokeOpacity="0.7" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
