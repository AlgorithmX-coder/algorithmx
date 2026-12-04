import type { CSSProperties } from "react";

/**
 * The art on the two sign-in doors. Owner, 2026-12-03: no course on either
 * card (a class is not always Cyber Heroes, so the Heroes boy went), two
 * different designs, each filling its side of the card.
 *
 *  - Teachers: a school network. One hub, the classes round it, data running
 *    along the links. Cool teal, the adults' colour.
 *  - Children: a wall of glowing code keys lighting up in a wave, the thing
 *    they are about to type. Warm gold, the children's colour.
 *
 * Pure SVG and CSS (school-login.css, .sl-art), no images, so it is sharp at
 * any size and costs nothing to load. Motion stops for reduced motion.
 * Decorative: both are aria-hidden by the caller.
 */

type V = CSSProperties & Record<`--${string}`, string | number>;

/* Class nodes round the hub, in a 300 x 420 box. */
const NODES: [number, number][] = [
  [74, 96], [162, 62], [228, 122], [236, 248], [214, 350], [122, 364], [68, 282], [70, 188],
];
const HUB: [number, number] = [150, 214];

export function NetworkArt() {
  return (
    <svg className="sl-art net" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="slNetBg" cx="50%" cy="48%" r="70%">
          <stop offset="0" stopColor="#0f6466" />
          <stop offset="0.55" stopColor="#073236" />
          <stop offset="1" stopColor="#031a22" />
        </radialGradient>
        <pattern id="slNetGrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0v24" fill="none" stroke="rgba(130,255,240,0.09)" strokeWidth="1" />
        </pattern>
        <radialGradient id="slNetGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="rgba(62,230,214,0.55)" />
          <stop offset="1" stopColor="rgba(62,230,214,0)" />
        </radialGradient>
      </defs>
      <rect width="300" height="420" fill="url(#slNetBg)" />
      <rect width="300" height="420" fill="url(#slNetGrid)" />
      <circle cx={HUB[0]} cy={HUB[1]} r="120" fill="url(#slNetGlow)" opacity="0.45" />
      <circle className="ring" cx={HUB[0]} cy={HUB[1]} r="62" fill="none" stroke="rgba(130,255,240,0.35)" strokeDasharray="3 6" />
      <circle cx={HUB[0]} cy={HUB[1]} r="96" fill="none" stroke="rgba(124,92,255,0.22)" />

      {/* the links, then the data running along them */}
      {NODES.map(([x, y], i) => (
        <g key={`l${i}`}>
          <line x1={HUB[0]} y1={HUB[1]} x2={x} y2={y} stroke="rgba(130,255,240,0.28)" strokeWidth="1.2" />
          <line className="flow" x1={HUB[0]} y1={HUB[1]} x2={x} y2={y} stroke="#7ff3e6" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 160" style={{ "--d": `${(i * 0.37).toFixed(2)}s` } as V} />
        </g>
      ))}
      {/* a ring road between neighbouring classes */}
      <polygon points={NODES.map((n) => n.join(",")).join(" ")} fill="none" stroke="rgba(124,92,255,0.25)" strokeWidth="1" />

      {NODES.map(([x, y], i) => (
        <g key={`n${i}`} className="node" style={{ "--d": `${(i * 0.45).toFixed(2)}s` } as V}>
          <circle cx={x} cy={y} r="13" fill="rgba(3,26,34,0.9)" stroke="#3ee6d6" strokeWidth="1.5" />
          <circle cx={x} cy={y} r="4.5" fill="#7ff3e6" />
        </g>
      ))}

      {/* the school: a hexagon hub */}
      <g className="hub">
        <polygon points="150,180 179,197 179,231 150,248 121,231 121,197" fill="rgba(3,26,34,0.92)" stroke="#7ff3e6" strokeWidth="2" />
        <polygon points="150,192 168,202.5 168,225.5 150,236 132,225.5 132,202.5" fill="none" stroke="rgba(124,92,255,0.8)" strokeWidth="1.4" />
        <circle cx="150" cy="214" r="6" fill="#7ff3e6" />
      </g>
    </svg>
  );
}

/* A wall of key caps. Mostly code-ish characters, none of them a real code. */
const KEYS = "A7K4QX2M9ER3TZ8HB5NC6WJ1PD4LF7YG2SU9KV3RA6OE8IB5".split("");
const COLS = 6;

export function CodeKeysArt() {
  return (
    <svg className="sl-art keys" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="slKeysBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a1240" />
          <stop offset="0.55" stopColor="#3b1a24" />
          <stop offset="1" stopColor="#4a2a06" />
        </linearGradient>
        <radialGradient id="slKeysGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="rgba(255,196,77,0.5)" />
          <stop offset="1" stopColor="rgba(255,196,77,0)" />
        </radialGradient>
      </defs>
      <rect width="300" height="420" fill="url(#slKeysBg)" />
      <circle cx="150" cy="210" r="170" fill="url(#slKeysGlow)" opacity="0.5" />
      <g transform="translate(150 210) rotate(-12) translate(-150 -210)">
        {KEYS.map((ch, i) => {
          const c = i % COLS;
          const r = Math.floor(i / COLS);
          const x = -40 + c * 66;
          const y = -50 + r * 66;
          return (
            <g key={i} className="key" style={{ "--d": `${((c + r) * 0.22).toFixed(2)}s` } as V}>
              <rect x={x} y={y} width="56" height="56" rx="13" />
              <text x={x + 28} y={y + 37} textAnchor="middle">{ch}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
