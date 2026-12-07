import { useId } from "react";
import { idMaker, markArt, markBox } from "./chip";
import "./subject-marks.css";

/**
 * C2 Lattice: a shield outline filled with a fine hex lattice, one hexagon
 * at its heart lit and pulsing, its six neighbours catching the pulse a beat
 * later. Reduced motion, or a parent marked data-still, holds the centre lit.
 */
const SHIELD = "M36 6 L60 14 V32 C60 48 50 59 36 65 C22 59 12 48 12 32 V14 Z";
const R = 5.6;
const W = Math.sqrt(3) * R;
const CX = 36;
const CY = 34;

function hex(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = ((-90 + 60 * i) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

type Cell = { key: string; pts: string; ring: 0 | 1 | 2 };
export const LATTICE: Cell[] = [];
for (let k = -4; k <= 4; k++) {
  for (let j = -4; j <= 4; j++) {
    const odd = Math.abs(k) % 2 === 1;
    const x = CX + j * W + (odd ? W / 2 : 0);
    const y = CY + k * 1.5 * R;
    const d = Math.hypot(x - CX, y - CY);
    const ring = d < 1 ? 0 : d < W + 0.5 ? 1 : 2;
    LATTICE.push({ key: `${k}.${j}`, pts: hex(x, y, R - 0.85), ring });
  }
}

export default function CyberLattice({ size = 72 }: { size?: number }) {
  const id = idMaker(useId(), "xsmc2");
  return (
    <span className="xsm xsm-cyber" aria-hidden="true" style={markBox(size)}>
      <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
        <defs>
          <clipPath id={id("c")}><path d={SHIELD} /></clipPath>
        </defs>
        <path d={SHIELD} fill="rgba(95,255,163,0.10)" />
        <g clipPath={`url(#${id("c")})`}>
          {LATTICE.filter((c) => c.ring === 2).map((c) => (
            <polygon key={c.key} points={c.pts} fill="rgba(95,255,163,0.08)" stroke="#7dffb5" strokeOpacity="0.5" strokeWidth="1" strokeLinejoin="round" />
          ))}
          {LATTICE.filter((c) => c.ring === 1).map((c) => (
            <polygon key={c.key} className="xsm-c2-near" points={c.pts} fill="rgba(95,255,163,0.22)" stroke="#a6ffcc" strokeWidth="1.1" strokeLinejoin="round" />
          ))}
          {LATTICE.filter((c) => c.ring === 0).map((c) => (
            <polygon key={c.key} className="xsm-c2-core" points={c.pts} fill="#eafff3" stroke="#ffffff" strokeWidth="1.2" strokeLinejoin="round" />
          ))}
        </g>
        <path d={SHIELD} fill="none" stroke="#b9ffd6" strokeWidth="2.8" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
