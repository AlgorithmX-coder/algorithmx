import { useId, type CSSProperties } from "react";
import ByAlgorithmX from "@/app/components/ByAlgorithmX";
import { D } from "./tokens";

/* The Desk Ready logo (owner pick 2026-12-05, option A "the badge"): a blue
 * rounded tile with a white tick resting on a desk line, the wordmark
 * "Desk Ready" in the display face with "Ready" in blue, and the real
 * "by AlgorithmX" byline underneath. Every Desk Ready lockup draws from
 * here: the landing nav, the course header and home, the sign-in pages and
 * the homepage card.
 *
 * The tile carries its own colours, so it reads the same on dark and light.
 * At 20px and under the tick and the desk line are drawn a little heavier
 * so they hold up. */

/** Blue of "Ready" on a dark ground and on a light one. */
export const DESK_READY_BLUE = Object.freeze({ dark: "#7fa6ff", light: "#3a6ee0" });

export function DeskTile({ size = 30, style }: { size?: number; style?: CSSProperties }) {
  /* a gradient id per tile, so two tiles on one page never share one */
  const id = `drt${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const small = size <= 20;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: "block", flexShrink: 0, ...style }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f74ea" />
          <stop offset="1" stopColor="#22479e" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#${id})`} />
      <path d="M11.5 18.5 17.5 24.5 29 12.5" fill="none" stroke="#ffffff" strokeWidth={small ? 4.6 : 4} strokeLinecap="round" strokeLinejoin="round" />
      <rect x="9" y="29" width="22" height={small ? 3.6 : 3.2} rx={small ? 1.8 : 1.6} fill="#ffffff" opacity="0.85" />
    </svg>
  );
}

/* The full lockup. `ink` colours "Desk" and the byline; `ready` colours
 * "Ready" (pass a CSS var where the ground changes under it, as in the
 * landing nav). */
export function DeskLockup({
  ink = D.ink,
  ready = DESK_READY_BLUE.dark,
  size = 30,
}: {
  ink?: string;
  ready?: string;
  size?: number;
}) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 11, whiteSpace: "nowrap" }}>
      <DeskTile size={size} />
      <span style={{ display: "flex", flexDirection: "column", gap: 4, lineHeight: 1 }}>
        <span style={{ fontFamily: D.display, fontWeight: 650, fontSize: 21, letterSpacing: "-0.02em", color: ink }}>
          Desk <span style={{ color: ready }}>Ready</span>
        </span>
        <span style={{ fontFamily: D.mono, fontWeight: 500, fontSize: 9, letterSpacing: "0.22em", textTransform: "uppercase", color: ink, display: "inline-flex", alignItems: "center" }}>
          <ByAlgorithmX wordStyle={{ opacity: 0.6 }} />
        </span>
      </span>
    </span>
  );
}
