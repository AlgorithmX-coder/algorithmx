import { useId } from "react";
import "./secured-shield.css";

/**
 * The Cyber Secured product mark (owner pick 2026-12-05, logo lab option A,
 * "the scanning shield"): a glowing shield with a keyhole on its own dark
 * indigo chip, a beam of light sweeping down it again and again and the
 * keyhole brightening as it passes. It sits on a chip, as the Cyber School
 * atom does, so it keeps its colour and glow on a light nav and on the
 * night/sand nav alike. No tick, so it never reads as AI Cleared's shield.
 *
 * Pure CSS motion; reduced motion (or a parent marked data-still, as the
 * door's Pause sets) holds it still with the keyhole lit.
 */
export default function SecuredShield({ size = 38 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (n: string) => `xsh${uid}${n}`;
  const svg = Math.round(size * (28 / 38));
  const shield = "M36 6 L60 14 V32 C60 48 50 59 36 65 C22 59 12 48 12 32 V14 Z";
  return (
    <span className="xsh" aria-hidden="true" style={{ width: size, height: size, borderRadius: Math.round(size * (11 / 38)) }}>
      <svg width={svg} height={svg} viewBox="0 0 72 72" focusable="false">
        <defs>
          <linearGradient id={id("e")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8bf3ff" />
            <stop offset="50%" stopColor="#8f8aff" />
            <stop offset="100%" stopColor="#ff8fd8" />
          </linearGradient>
          <linearGradient id={id("b")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9ff8ff" stopOpacity="0" />
            <stop offset="50%" stopColor="#e8fdff" />
            <stop offset="100%" stopColor="#9ff8ff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={id("c")}><path d={shield} /></clipPath>
        </defs>
        <path d={shield} fill="rgba(120,110,255,0.18)" stroke={`url(#${id("e")})`} strokeWidth="2.8" strokeLinejoin="round" />
        <g clipPath={`url(#${id("c")})`}>
          <rect className="xsh-scan" x="8" y="30" width="56" height="12" fill={`url(#${id("b")})`} />
        </g>
        <g className="xsh-key" fill="#ffffff">
          <circle cx="36" cy="31" r="4.2" />
          <path d="M34 33.5 H38 L39.2 43 H32.8 Z" />
        </g>
      </svg>
    </span>
  );
}
