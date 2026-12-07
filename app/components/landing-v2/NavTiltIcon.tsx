"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/* NavTiltIcon - wraps a flat brand glyph (the Cyber School atom, the Cyber
 * Secured shield, the Streams bars) in a small glass-card tilt: on hover
 * the chip leans in 3D toward the cursor, with a specular highlight that
 * slides opposite the tilt, so it reads as one lit surface rather than a
 * flat image spinning in place. Static at rest - the owner asked for calm
 * by default, not a continuous spin (BrandCube already owns that
 * treatment for the main brand mark). Mirrors BrandCube's hover-parallax
 * rAF loop. Reduced-motion and keyboard-focus safe. */
export default function NavTiltIcon({
  size = 28,
  children,
}: {
  size?: number;
  children: ReactNode;
}) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const scene = sceneRef.current;
    if (!wrap || !scene) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let active = false;
    const rest = () => {
      scene.style.setProperty("--nti-rx", "0deg");
      scene.style.setProperty("--nti-ry", "0deg");
      scene.style.setProperty("--nti-gx", "50%");
      scene.style.setProperty("--nti-gy", "50%");
    };
    const tick = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      scene.style.setProperty("--nti-rx", `${cy.toFixed(2)}deg`);
      scene.style.setProperty("--nti-ry", `${cx.toFixed(2)}deg`);
      scene.style.setProperty("--nti-gx", `${(50 - cx * 1.8).toFixed(1)}%`);
      scene.style.setProperty("--nti-gy", `${(50 - cy * 1.8).toFixed(1)}%`);
      // PERF: idle out once settled (see BrandCube) rather than looping forever.
      if (!active && Math.abs(cx) < 0.02 && Math.abs(cy) < 0.02) {
        rest();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const onMove = (e: MouseEvent) => {
      const r = wrap.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / (r.width || 1);
      const ny = (e.clientY - (r.top + r.height / 2)) / (r.height || 1);
      tx = Math.max(-1, Math.min(1, nx)) * 20;
      ty = -Math.max(-1, Math.min(1, ny)) * 20;
    };
    const onEnter = () => {
      if (active) return;
      active = true;
      wrap.addEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      active = false;
      wrap.removeEventListener("mousemove", onMove);
      tx = 0;
      ty = 0;
    };
    wrap.addEventListener("mouseenter", onEnter);
    wrap.addEventListener("mouseleave", onLeave);
    // Keyboard focus: tilt to a fixed, pleasant angle rather than tracking a
    // cursor. The focusable element is the link this icon sits inside, not
    // this span - focusin/focusout bubble UP from it, so they must be bound
    // there, not here (binding on `wrap`, a descendant, would never fire).
    const focusTarget = wrap.closest<HTMLElement>("a, button, [tabindex]") ?? wrap;
    const onFocus = () => {
      tx = 10;
      ty = 8;
      onEnter();
    };
    focusTarget.addEventListener("focusin", onFocus);
    focusTarget.addEventListener("focusout", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      wrap.removeEventListener("mouseenter", onEnter);
      wrap.removeEventListener("mouseleave", onLeave);
      wrap.removeEventListener("mousemove", onMove);
      focusTarget.removeEventListener("focusin", onFocus);
      focusTarget.removeEventListener("focusout", onLeave);
    };
  }, []);

  return (
    <span
      ref={wrapRef}
      className="nti-wrap"
      style={{ "--nti-s": `${size}px` } as CSSProperties}
    >
      <span ref={sceneRef} className="nti-scene">
        <span className="nti-face">{children}</span>
        <span className="nti-glare" aria-hidden="true" />
      </span>
      <style jsx>{`
        .nti-wrap {
          --s: var(--nti-s, 28px);
          position: relative;
          display: inline-flex;
          flex-shrink: 0;
          width: var(--s);
          height: var(--s);
          perspective: calc(var(--s) * 9);
        }
        .nti-scene {
          position: absolute;
          inset: 0;
          transform-style: preserve-3d;
          transform: rotateX(var(--nti-rx, 0deg)) rotateY(var(--nti-ry, 0deg));
          transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
          will-change: transform;
        }
        .nti-face {
          position: relative;
          display: flex;
          width: 100%;
          height: 100%;
          border-radius: 29%;
          overflow: hidden;
        }
        .nti-glare {
          position: absolute;
          inset: 0;
          border-radius: 29%;
          background: radial-gradient(
            circle at var(--nti-gx, 50%) var(--nti-gy, 50%),
            rgba(255, 255, 255, 0.65),
            transparent 55%
          );
          opacity: 0;
          mix-blend-mode: overlay;
          transition: opacity 0.3s ease;
          pointer-events: none;
        }
        .nti-wrap:hover .nti-glare,
        .nti-wrap:focus-within .nti-glare {
          opacity: 0.85;
        }
        @media (prefers-reduced-motion: reduce) {
          .nti-scene {
            transition: none;
          }
        }
      `}</style>
    </span>
  );
}
