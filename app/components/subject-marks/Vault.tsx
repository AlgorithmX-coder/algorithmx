import { useId } from "react";
import NavTiltIcon from "@/app/components/landing-v2/NavTiltIcon";
import { idMaker, markArt, markBox } from "./chip";
import "./subject-marks.css";

/**
 * C4 Vault: an isometric padlock in green glass, three faces and the shackle
 * seen through the body, with a keyhole and two light streaks on its face.
 * Still at rest; on hover it leans towards the cursor with the nav's glass
 * tilt (NavTiltIcon), which already honours reduced motion.
 */
/* isometric corners: bottom front P, right R, left L; tops primed; back top B */
const P = [33.4, 60], R = [52.45, 49], L = [19.54, 52];
const Pt = [33.4, 40], Rt = [52.45, 29], Lt = [19.54, 32], Bt = [38.59, 21];
const poly = (...ps: number[][]) => ps.map((p) => p.join(",")).join(" ");
/* the front (right) face as a plane: u along the face, v down it */
const FRONT = `matrix(0.866 -0.5 0 1 ${Pt[0]} ${Pt[1]})`;
/* the shackle stands on the middle of the top, parallel to the front face */
const SHACKLE = "matrix(0.866 -0.5 0 1 26.47 36)";

export default function Vault({ size = 72 }: { size?: number }) {
  const id = idMaker(useId(), "xsmc4");
  return (
    <NavTiltIcon size={size}>
      <span className="xsm xsm-cyber" aria-hidden="true" style={markBox(size)}>
        <svg width={markArt(size)} height={markArt(size)} viewBox="0 0 72 72" focusable="false">
          <g transform="translate(36 37) scale(1.14) translate(-36 -37)">
          <defs>
            <linearGradient id={id("s")} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#c6ffdf" />
              <stop offset="100%" stopColor="#4fe795" />
            </linearGradient>
            <linearGradient id={id("f")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7dffb5" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#119a52" stopOpacity="0.42" />
            </linearGradient>
          </defs>
          <path transform={SHACKLE} d="M4 0 V-12 A7 7 0 0 1 18 -12 V0" fill="none" stroke={`url(#${id("s")})`} strokeWidth="4.4" strokeLinecap="round" />
          <path transform={SHACKLE} d="M4 -2 V-12 A7 7 0 0 1 9 -18.6" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.1" strokeLinecap="round" />
          <polygon points={poly(Lt, Pt, P, L)} fill="rgba(17,120,66,0.55)" stroke="#8affc0" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points={poly(Pt, Rt, R, P)} fill={`url(#${id("f")})`} stroke="#a6ffcc" strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points={poly(Lt, Bt, Rt, Pt)} fill="rgba(206,255,228,0.42)" stroke="#d8ffea" strokeWidth="1.2" strokeLinejoin="round" />
          <g transform={FRONT}>
            <polygon points="3.6,1.6 7.6,1.6 4.8,18.4 1.6,18.4" fill="#ffffff" opacity="0.3" />
            <polygon points="9.4,1.6 10.9,1.6 8.1,18.4 6.6,18.4" fill="#ffffff" opacity="0.18" />
            <circle cx="13" cy="7.4" r="2.7" fill="#ffffff" />
            <path d="M11.7 8.6 H14.3 L15 14.6 H11 Z" fill="#ffffff" />
          </g>
          <path d={`M${Pt.join(" ")} L${P.join(" ")}`} stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        </svg>
      </span>
    </NavTiltIcon>
  );
}
