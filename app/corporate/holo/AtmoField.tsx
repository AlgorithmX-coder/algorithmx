"use client";

import { useEffect, useRef } from "react";

/* The page's quiet backdrop (owner 2026-12-06, "change the chequered squares
 * to something else, subtle but futuristic"; picked "the network one"): a
 * sparse constellation of teal points, about one in five violet, drifting
 * slowly, near points joined by thin lines that fade with distance.
 *
 * A fixed canvas behind the whole page, drawn at 30fps at most, stopped on
 * hidden tabs, and drawn once, still, under reduced motion. */

const TEAL = [0, 150, 185] as const;
const VIOLET = [124, 92, 255] as const;
const LINK = 150;

type P = { x: number; y: number; vx: number; vy: number; v: boolean };

const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export default function AtmoField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, last = 0;
    let pts: P[] = [];
    const t0 = performance.now();

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + "px";
      cv.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, (w * h) / 16000));
      pts = Array.from({ length: n }, () => ({ x: rnd(0, w), y: rnd(0, h), vx: rnd(-0.12, 0.12), vy: rnd(-0.08, 0.08), v: Math.random() < 0.22 }));
    };

    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      if (!still) {
        for (const p of pts) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
          if (p.y < -20) p.y = h + 20; else if (p.y > h + 20) p.y = -20;
        }
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = rgba(TEAL, (1 - d / LINK) * 0.32);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const p of pts) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.3 + p.x * 0.02);
        ctx.fillStyle = rgba(p.v ? VIOLET : TEAL, 0.45 + pulse * 0.35);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.v ? 2.2 : 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 33) return;
      last = now;
      draw(now);
    };

    size();
    const onResize = () => { size(); draw(performance.now()); };
    window.addEventListener("resize", onResize);
    if (still) draw(t0 + 4000);
    else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className="atmo-field" aria-hidden="true" />;
}
