import type { CSSProperties } from "react";
import ByAlgorithmX from "@/app/components/ByAlgorithmX";
import DeskClick from "@/app/components/course-marks/DeskClick";
import { D } from "./tokens";

/* The Desk Ready logo: the mark is "the click" (owner pick 2026-12-06, logo
 * lab D2, app/components/course-marks/DeskClick.tsx), a mouse pointer
 * clicking a ringed tick on a dark blue night chip; beside it the wordmark
 * "Desk Ready" in the display face with "Ready" in blue, and the real
 * "by AlgorithmX" byline underneath. Every Desk Ready lockup draws from
 * here: the landing nav, the course header and home, the sign-in pages and
 * the homepage card.
 *
 * The chip carries its own colours, so it reads the same on dark and light.
 * At 20px and under it draws a heavier, simpler version of itself. */

/** Blue of "Ready" on a dark ground and on a light one. */
export const DESK_READY_BLUE = Object.freeze({ dark: "#7fa6ff", light: "#3a6ee0" });

/** The Desk Ready mark. It keeps its old name and props so every caller still works. */
export function DeskTile({ size = 30, style }: { size?: number; style?: CSSProperties }) {
  return <DeskClick size={size} style={style} />;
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
