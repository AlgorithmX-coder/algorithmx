"use client";

import { useEffect, useRef } from "react";

/* A background candidate for /schools (owner 2026-12-07 asked for something
 * more futuristic than the square grid): a slow field of points joined by
 * hairlines where they come near each other, cyan and violet on the pale
 * ground. Still when motion is off; the canvas is sized to the screen, not
 * the page, and redraws only while the tab is visible. */

type P = { x: number; y: number; vx: number; vy: number; c: number };

export default function NetworkField({ motion }: { motion: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let w = 0, h = 0, raf = 0, pts: P[] = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const LINK = 150;
    const seed = () => {
      w = window.innerWidth; h = window.innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`; cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(110, Math.max(40, (w * h) / 16000)));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22, c: Math.random() < 0.7 ? 0 : 1 }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          const t = 1 - Math.sqrt(d2) / LINK;
          ctx.strokeStyle = a.c && b.c ? `rgba(124,92,255,${0.45 * t})` : `rgba(10,143,176,${0.42 * t})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      for (const p of pts) {
        ctx.fillStyle = p.c ? "rgba(124,92,255,.75)" : "rgba(0,180,216,.8)";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.c ? 2.4 : 1.9, 0, Math.PI * 2); ctx.fill();
      }
    };
    const step = () => {
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20; else if (p.y > h + 20) p.y = -20;
      }
      draw();
      raf = requestAnimationFrame(step);
    };
    seed(); draw();
    if (motion) raf = requestAnimationFrame(step);
    const onResize = () => { seed(); draw(); };
    const onVis = () => { cancelAnimationFrame(raf); if (motion && !document.hidden) raf = requestAnimationFrame(step); };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis); };
  }, [motion]);
  return <canvas ref={ref} className="netf" />;
}
