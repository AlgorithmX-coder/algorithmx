"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import CourseSlideshow from "./CourseSlideshow";
import ThreatGlobeScreen from "./ThreatGlobeScreen";
import { reduced } from "./fx";
import "./desk.css";

/* The homepage hero: the laptop is IN the photograph.
 *
 * One blue-hour office photo carries the whole hero: the room, the desk and
 * a real laptop standing on it, lit by the same windows. The only thing the
 * page adds is what is on the laptop's screen: a quick slideshow of our
 * courses, mapped onto the photographed screen's four corners with a
 * perspective transform, so it sits in the picture at the picture's own
 * angle. `?globe` shows the live threat globe there instead. */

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

/* The opening: the page arrives with the laptop SHUT on the desk (the film's
 * first frame, also its poster). The lid lifts in a short film of this same
 * laptop in this same room, the film hands over to the still photograph it
 * ends on, and only then does the screen switch on. Reduced motion, a film
 * that cannot play, or ?open=1 go straight to the open, lit laptop. */
const HOLD_MS = 350;      /* a beat with the lid shut before it lifts */
const GIVE_UP_MS = 6000;  /* the film never played: show the open laptop */

export default function DeskLaptop() {
  const photoRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);
  const lit = useMotionValue(0);
  const glow = useTransform(lit, (p) => smoothstep(0.3, 1, p));
  const [opened, setOpened] = useState(false);
  /* the pictures after the first wait until the film is playing */
  const [loadRest, setLoadRest] = useState(false);
  const [globe, setGlobe] = useState(false);

  useEffect(() => { if (new URLSearchParams(window.location.search).has("globe")) setGlobe(true); }, []);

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

  useEffect(() => {
    const film = filmRef.current;
    let done = false, ctl: { stop: () => void } | null = null;
    const finish = (instant: boolean) => {
      if (done) return; done = true;
      setOpened(true); setLoadRest(true);
      /* quick: the first course should be readable almost at once */
      if (instant) lit.set(1); else ctl = animate(lit, 1, { duration: 0.45, ease: "easeOut" });
    };
    const skip = reduced() || new URLSearchParams(window.location.search).has("open");
    if (!film || skip) { finish(true); return; }
    const onEnd = () => finish(false);
    const onErr = () => finish(true);
    const onPlaying = () => setLoadRest(true);
    film.addEventListener("playing", onPlaying);
    film.addEventListener("ended", onEnd);
    film.addEventListener("error", onErr);
    const hold = window.setTimeout(() => { film.play().catch(() => finish(true)); }, HOLD_MS);
    const giveUp = window.setTimeout(() => { if (film.currentTime === 0) finish(true); }, GIVE_UP_MS);
    return () => { clearTimeout(hold); clearTimeout(giveUp); film.removeEventListener("playing", onPlaying); film.removeEventListener("ended", onEnd); film.removeEventListener("error", onErr); ctl?.stop(); };
  }, [lit]);

  return (
    <div className="deskscene">
      <div className={opened ? "deskphoto opened" : "deskphoto"} ref={photoRef}>
        <div className="deskmask">
        <picture>
          <source media="(max-width:599px), (max-width:900px) and (orientation:landscape)" srcSet="/home-bg/desk-laptop-sm.webp" />
          <img className="deskimg" src="/home-bg/desk-laptop.webp" alt="" />
        </picture>
        <video aria-hidden="true" className="deskimg deskfilm" ref={filmRef} muted playsInline preload="auto" poster="/home-bg/desk-laptop-closed.webp" src="/home-bg/desk-laptop-open.mp4" />
        </div>
        <motion.div className="deskglow" style={{ opacity: glow }} />
        <div className="deskscreen" ref={screenRef} style={{ width: SCREEN.w, height: SCREEN.h }}>
          <motion.div className="deskos" style={{ opacity: lit }}>
            {globe ? <ThreatGlobeScreen lit={lit} /> : <CourseSlideshow load={loadRest} run={opened} />}
          </motion.div>
          <div className="desksheen" />
        </div>
      </div>
    </div>
  );
}
