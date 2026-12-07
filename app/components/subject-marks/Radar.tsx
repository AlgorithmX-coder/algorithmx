import { markArt, markBox } from "./chip";
import "./subject-marks.css";

/**
 * C3 Radar: a bold white shield inside a ring, with a radar sweep turning
 * round it once every five seconds and two blips lighting as it passes.
 * Reduced motion, or a parent marked data-still, holds the sweep at rest
 * with both blips lit.
 */
const C = 36;
const SWEEP_R = 26;
const pt = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)].map((n) => n.toFixed(2)).join(" ");
};
/* the trailing wedge, in ten-degree slices that fade towards the tail */
export const SLICES = [0, 1, 2, 3, 4, 5].map((i) => {
  const a1 = -i * 10;
  const a0 = a1 - 10;
  return { d: `M${C} ${C} L${pt(a0, SWEEP_R)} A${SWEEP_R} ${SWEEP_R} 0 0 1 ${pt(a1, SWEEP_R)} Z`, op: 0.32 * (1 - i / 6) };
});
/* blips by angle clockwise from the top; each lights when the sweep reaches it */
export const BLIPS = [
  { deg: 70, r: 22 },
  { deg: 235, r: 21.5 },
].map((b) => {
  const [x, y] = pt(b.deg, b.r).split(" ").map(Number);
  return { x, y, delay: `${((b.deg / 360) * 5 - 5).toFixed(3)}s` };
});

const SHIELD = "M36 20 L47.5 24 V33 C47.5 41 42.8 46.6 36 49.6 C29.2 46.6 24.5 41 24.5 33 V24 Z";

export default function Radar({ size = 72 }: { size?: number }) {
  return (
    <span className="xsm xsm-cyber" aria-hidden="true" style={markBox(size)}>
      <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
        <circle cx={C} cy={C} r="18" fill="none" stroke="#7dffb5" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="2 3" />
        <g className="xsm-c3-sweep">
          {SLICES.map((s) => <path key={s.d} d={s.d} fill="#5fffa3" opacity={s.op} />)}
          <path d={`M${C} ${C} L${C} ${C - SWEEP_R}`} stroke="#c6ffdf" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <circle cx={C} cy={C} r="28" fill="none" stroke="#8affc0" strokeWidth="2.4" />
        <g stroke="#8affc0" strokeWidth="2.4" strokeLinecap="round">
          <path d="M36 4.5v4" /><path d="M36 63.5v4" /><path d="M4.5 36h4" /><path d="M63.5 36h4" />
        </g>
        {BLIPS.map((b) => (
          <circle key={b.delay} className="xsm-c3-blip" cx={b.x} cy={b.y} r="3" fill="#eafff3" style={{ animationDelay: b.delay }} />
        ))}
        <path d={SHIELD} fill="#ffffff" />
      </svg>
    </span>
  );
}
