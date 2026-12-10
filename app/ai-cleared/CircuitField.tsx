"use client";

import { useEffect, useRef } from "react";

/* AI Cleared's backdrop (owner 2026-12-09: "more futuristic in the
 * background, something nice and subtle, so it doesn't look
 * overwhelming"). Faint circuit traces, the language of the course's chip
 * mark: straight runs with 45-degree bends, a pad at each end, and now and
 * then a soft pulse of light travelling along one. The traces keep to the
 * edges of the screen and fade towards the middle, where the reading is.
 *
 * A fixed canvas behind the page, drawn at 30fps at most, stopped on hidden
 * tabs, and drawn once, still, under reduced motion. Place it first inside
 * the page; it never takes a click. */

const TEAL = [0, 140, 170] as const;
const VIOLET = [104, 84, 220] as const;
const STEP = 28;

type Pt = { x: number; y: number };
type Trace = { pts: Pt[]; len: number; segs: number[]; v: boolean };
type Pulse = { t: number; speed: number; trace: number };

const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

/* One trace: start near an edge, run inwards, bend 45 degrees once or
 * twice, stop. Every vertex sits on the STEP grid so parallel runs line up
 * the way they do on a board. */
function makeTrace(w: number, h: number): Trace {
  const side = pick(["l", "r", "t", "b"] as const);
  const snap = (n: number) => Math.round(n / STEP) * STEP;
  let x = side === "l" ? -STEP : side === "r" ? w + STEP : snap(rnd(0, w));
  let y = side === "t" ? -STEP : side === "b" ? h + STEP : snap(rnd(0, h));
  let dx = side === "l" ? 1 : side === "r" ? -1 : 0;
  let dy = side === "t" ? 1 : side === "b" ? -1 : 0;
  const pts: Pt[] = [{ x, y }];
  const turns = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i <= turns; i++) {
    const run = STEP * Math.round(rnd(2, 7));
    x += dx * run;
    y += dy * run;
    pts.push({ x, y });
    if (i === turns) break;
    /* a 45-degree bend, then back to straight on the next turn */
    if (dx !== 0 && dy !== 0) {
      if (Math.random() < 0.5) dy = 0; else dx = 0;
    } else if (dx !== 0) {
      dy = Math.random() < 0.5 ? 1 : -1;
    } else {
      dx = Math.random() < 0.5 ? 1 : -1;
    }
  }
  const segs: number[] = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    segs.push(d);
    len += d;
  }
  return { pts, len, segs, v: Math.random() < 0.2 };
}

function at(tr: Trace, dist: number): Pt {
  let d = dist;
  for (let i = 0; i < tr.segs.length; i++) {
    if (d <= tr.segs[i]) {
      const a = tr.pts[i], b = tr.pts[i + 1], k = tr.segs[i] ? d / tr.segs[i] : 0;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    d -= tr.segs[i];
  }
  return tr.pts[tr.pts.length - 1];
}

export default function CircuitField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, last = 0;
    let traces: Trace[] = [];
    let pulses: Pulse[] = [];
    let base: HTMLCanvasElement | null = null;

    /* The traces never move, so they are drawn once to an offscreen layer
     * and the loop only adds the pulses on top. */
    const paintBase = (dpr: number) => {
      base = document.createElement("canvas");
      base.width = cv.width;
      base.height = cv.height;
      const b = base.getContext("2d");
      if (!b) return;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.lineCap = "round";
      b.lineJoin = "round";
      for (const tr of traces) {
        b.strokeStyle = rgba(tr.v ? VIOLET : TEAL, 0.16);
        b.lineWidth = 1.2;
        b.beginPath();
        b.moveTo(tr.pts[0].x, tr.pts[0].y);
        for (const p of tr.pts.slice(1)) b.lineTo(p.x, p.y);
        b.stroke();
        const end = tr.pts[tr.pts.length - 1];
        b.fillStyle = rgba(tr.v ? VIOLET : TEAL, 0.22);
        b.beginPath();
        b.arc(end.x, end.y, 3, 0, Math.PI * 2);
        b.fill();
        b.fillStyle = "rgba(255,255,255,0.9)";
        b.beginPath();
        b.arc(end.x, end.y, 1.3, 0, Math.PI * 2);
        b.fill();
      }
      /* fade the middle of the screen, where the reading is */
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = "destination-out";
      const g = b.createRadialGradient(base.width / 2, base.height * 0.45, 0, base.width / 2, base.height * 0.45, Math.max(base.width, base.height) * 0.55);
      g.addColorStop(0, "rgba(0,0,0,0.92)");
      g.addColorStop(0.55, "rgba(0,0,0,0.55)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      b.fillStyle = g;
      b.fillRect(0, 0, base.width, base.height);
      b.globalCompositeOperation = "source-over";
    };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + "px";
      cv.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(46, (w * h) / 30000));
      traces = Array.from({ length: n }, () => makeTrace(w, h));
      pulses = Array.from({ length: Math.max(3, Math.round(n / 6)) }, () => ({ t: rnd(0, 1), speed: rnd(0.05, 0.11), trace: Math.floor(Math.random() * traces.length) }));
      paintBase(dpr);
    };

    const draw = (dt: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (base) ctx.drawImage(base, 0, 0);
      if (still) return;
      const dpr = cv.width / w;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const p of pulses) {
        p.t += p.speed * dt;
        if (p.t > 1) {
          p.t = 0;
          p.trace = Math.floor(Math.random() * traces.length);
          p.speed = rnd(0.05, 0.11);
        }
        const tr = traces[p.trace];
        if (!tr) continue;
        const head = at(tr, p.t * tr.len);
        /* a short comet: bright head, tail fading back along the trace */
        for (let k = 0; k < 6; k++) {
          const q = at(tr, Math.max(0, p.t * tr.len - k * 7));
          ctx.fillStyle = rgba(tr.v ? VIOLET : TEAL, 0.32 * (1 - k / 6) * Math.sin(Math.PI * p.t));
          ctx.beginPath();
          ctx.arc(q.x, q.y, 2.1 - k * 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 12);
        glow.addColorStop(0, rgba(tr.v ? VIOLET : TEAL, 0.2 * Math.sin(Math.PI * p.t)));
        glow.addColorStop(1, rgba(TEAL, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || now - last < 33) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.033;
      last = now;
      draw(dt);
    };

    size();
    draw(0);
    const onResize = () => { size(); draw(0); };
    window.addEventListener("resize", onResize);
    if (!still) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className="cx-field" aria-hidden="true" style={{ position: "fixed", inset: 0, display: "block", pointerEvents: "none", zIndex: 0 }} />;
}
