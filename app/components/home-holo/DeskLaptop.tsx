"use client";

import { useEffect, useRef } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import ThreatGlobeScreen from "./ThreatGlobeScreen";
import "./desk.css";

/* LAB (hero-desk): the laptop is IN the photograph.
 *
 * One blue-hour office photo carries the whole hero: the room, the desk and
 * a real laptop standing on it, lit by the same windows. The only thing the
 * page adds is what is on the laptop's screen: the live threat globe, mapped
 * onto the photographed screen's four corners with a perspective transform,
 * so it sits in the picture at the picture's own angle. `drive` (0 to 1) is
 * the hero's opening timeline: the screen starts dark and switches on. */

const PHOTO = { w: 2752, h: 1536 };
/* the photographed screen's corners, in photo pixels: tl, tr, br, bl */
const RAW: [number, number][] = [[1747, 668], [2449, 657], [2397, 1204], [1675, 1121]];
/* pull the picture in from the black bezel a little */
const INSET = 0.028;
const CX = RAW.reduce((a, p) => a + p[0], 0) / 4, CY = RAW.reduce((a, p) => a + p[1], 0) / 4;
const QUAD = RAW.map(([x, y]) => [(x + (CX - x) * INSET) / PHOTO.w, (y + (CY - y) * INSET) / PHOTO.h] as [number, number]);
/* the flat screen we draw before it is tilted into the photo */
const SCREEN = { w: 640, h: 452 };

/* Solve the 3x3 homography that sends the SCREEN rectangle to four points. */
function homography(dst: [number, number][]): number[] | null {
  const src: [number, number][] = [[0, 0], [SCREEN.w, 0], [SCREEN.w, SCREEN.h], [0, SCREEN.h]];
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-10) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  return A.map((row, i) => row[8] / row[i]);
}

const smoothstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export default function DeskLaptop({ drive }: { drive: MotionValue<number> }) {
  const photoRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const screenT = useTransform(drive, (p) => smoothstep(0.45, 0.8, p));
  const glow = useTransform(drive, (p) => smoothstep(0.55, 1, p));

  useEffect(() => {
    const photo = photoRef.current, screen = screenRef.current;
    if (!photo || !screen) return;
    const place = () => {
      const w = photo.clientWidth, h = photo.clientHeight;
      if (!w || !h) return;
      const m = homography(QUAD.map(([fx, fy]) => [fx * w, fy * h] as [number, number]));
      if (!m) return;
      const [a, b, c, d, e, f, g, i] = m;
      screen.style.transform = `matrix3d(${a},${d},0,${g},${b},${e},0,${i},0,0,1,0,${c},${f},0,1)`;
      screen.style.visibility = "visible";
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(photo);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="deskscene" aria-hidden="true">
      <div className="deskphoto" ref={photoRef}>
        <picture>
          <source media="(max-width:900px)" srcSet="/home-bg/desk-laptop-sm.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="deskimg" src="/home-bg/desk-laptop.webp" alt="" fetchPriority="high" />
        </picture>
        <motion.div className="deskglow" style={{ opacity: glow }} />
        <div className="deskscreen" ref={screenRef} style={{ width: SCREEN.w, height: SCREEN.h }}>
          <motion.div className="deskos" style={{ opacity: screenT }}>
            <ThreatGlobeScreen lit={screenT} />
          </motion.div>
          <div className="desksheen" />
        </div>
      </div>
    </div>
  );
}
