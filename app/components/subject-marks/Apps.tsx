import { useId } from "react";
import { idMaker, markArt, markBox, sparkPath } from "./chip";
import "./subject-marks.css";

/**
 * W3 Apps: a two-by-two grid of rounded tiles in the brand's cyan-to-violet
 * gradient, one each for mail, a spreadsheet, a document and AI (the spark).
 * Still at rest; on hover the tiles lift one at a time. Reduced motion, or
 * a parent marked data-still, keeps them still.
 */
const TILES = [
  { x: 9, y: 9, from: "#19d3f0", to: "#4f8bff" },
  { x: 39, y: 9, from: "#3fb0ff", to: "#7462ff" },
  { x: 9, y: 39, from: "#4f8bff", to: "#8b5cff" },
  { x: 39, y: 39, from: "#6a7bff", to: "#a764ff" },
] as const;

export default function Apps({ size = 72 }: { size?: number }) {
  const id = idMaker(useId(), "xsmw3");
  return (
    <span className="xsm xsm-work xsm-w3" aria-hidden="true" style={markBox(size)}>
      <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
        <defs>
          {TILES.map((t, i) => (
            <linearGradient key={i} id={id(`t${i}`)} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={t.from} />
              <stop offset="100%" stopColor={t.to} />
            </linearGradient>
          ))}
        </defs>
        {TILES.map((t, i) => (
          <g key={i} className="xsm-w3-tile" style={{ animationDelay: `${i * 0.45}s` }}>
            <rect x={t.x} y={t.y} width="24" height="24" rx="6.5" fill={`url(#${id(`t${i}`)})`} />
            <path d={`M${t.x + 6.5} ${t.y + 0.6} H${t.x + 17.5} A6 6 0 0 1 ${t.x + 23.4} ${t.y + 6.5} V${t.y + 9} H${t.x + 0.6} V${t.y + 6.5} A6 6 0 0 1 ${t.x + 6.5} ${t.y + 0.6} Z`} fill="#ffffff" opacity="0.14" />
            <rect x={t.x} y={t.y} width="24" height="24" rx="6.5" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
          </g>
        ))}
        <g fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
          <g className="xsm-w3-ico" style={{ animationDelay: "0s" }}>
            <rect x="14" y="15.5" width="14" height="11" rx="2" />
            <path d="M14.6 16.6 21 21.6 27.4 16.6" />
          </g>
          <g className="xsm-w3-ico" style={{ animationDelay: "0.45s" }}>
            <rect x="44" y="14.5" width="14" height="13" rx="2" />
            <path d="M44 19 H58 M44 23.2 H58 M49.2 19 V27.5" />
          </g>
          <g className="xsm-w3-ico" style={{ animationDelay: "0.9s" }}>
            <path d="M16 44 H23 L27 48 V58 H16 Z" />
            <path d="M18.8 51 H24.2 M18.8 54.6 H24.2" />
          </g>
          <g className="xsm-w3-ico" style={{ animationDelay: "1.35s" }}><path transform="translate(51 51)" d={sparkPath(7.2)} fill="#ffffff" stroke="none" /></g>
        </g>
      </svg>
    </span>
  );
}
