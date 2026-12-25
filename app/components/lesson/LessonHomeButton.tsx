"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { stopAllSpokenAudio } from "@/app/components/lesson/InfoNarration";
import { LEAVE_COPY, MISSION_MAP_HREF } from "@/app/lib/lessonLeave";

/* A calm way back to the mission map (/dashboard) from inside a lesson.
 *
 * Small and quiet in the lesson's top bar (or, during the boss, in a top
 * corner clear of the fight), so it never competes with the lesson. On a
 * narrow screen only the map icon shows; its name stays for screen readers.
 *
 * `confirm`: leaving would restart the game or boss being played
 * (lessonLeave.ts), so a gentle question comes first. On a screen with
 * nothing to lose it leaves at once. Leaving stops any voice that is
 * speaking; the week's place is saved as the child moves, and the lesson
 * sends anything still waiting as it closes (useLessonProgress), so the
 * mission map's "Continue" brings them back to the same screen.
 *
 * `lifted` (the top-bar copy): while the narrator speaks, a see-through
 * guard (NarrationClickGuard, z 88) catches every tap so the voice cannot be
 * skipped, and it covers the top bar. Leaving is not skipping, so the button
 * is drawn in a small layer of its own just above that guard (z 89), exactly
 * over an invisible same-size stand-in that keeps its place in the bar. */

export default function LessonHomeButton({ confirm, accent = "#7df0ff", floating = false, lifted = false }: { confirm: boolean; accent?: string; floating?: boolean; lifted?: boolean }) {
  const router = useRouter();
  const slotRef = useRef<HTMLSpanElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [spot, setSpot] = useState<{ top: number; left: number } | null>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the layer can only be drawn once there is a document
  useEffect(() => setMounted(true), []);

  useLayoutEffect(() => {
    if (!lifted || !mounted) return;
    const slot = slotRef.current;
    if (!slot) return;
    const place = () => {
      const r = slot.getBoundingClientRect();
      setSpot((p) => (p && p.top === r.top && p.left === r.left ? p : { top: r.top, left: r.left }));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(slot);
    ro.observe(document.documentElement);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [lifted, mounted]);
  const [asking, setAsking] = useState(false);
  const stayRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const leave = () => {
    stopAllSpokenAudio();
    router.push(MISSION_MAP_HREF);
  };

  useEffect(() => {
    if (!asking) return;
    stayRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAsking(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [asking]);

  const close = () => {
    setAsking(false);
    openerRef.current?.focus();
  };

  const icon = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5Z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </svg>
  );

  const button = (
      <button
        ref={openerRef}
        type="button"
        className="lhb-btn"
        data-floating={floating ? "" : undefined}
        aria-label={LEAVE_COPY.label}
        title={LEAVE_COPY.label}
        onClick={() => (confirm ? setAsking(true) : leave())}
        style={{ ["--lhb-acc" as string]: accent }}
      >
        {icon}
        <span className="lhb-text">{LEAVE_COPY.button}</span>
      </button>
  );

  const lift = lifted && mounted;

  return (
    <>
      {lift ? (
        <>
          <span ref={slotRef} className="lhb-btn lhb-ghost" aria-hidden="true">
            {icon}
            <span className="lhb-text">{LEAVE_COPY.button}</span>
          </span>
          {spot && createPortal(<div className="lhb-lift" style={{ top: spot.top, left: spot.left }}>{button}</div>, document.body)}
        </>
      ) : (
        button
      )}
      {/* The question goes on the page itself: the top bar has a blur, which
          would pin a fixed layer to the bar instead of the screen. */}
      {asking && mounted && createPortal(
        <div className="lhb-scrim" onClick={close}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="lhb-title" aria-describedby="lhb-body" className="lhb-card" onClick={(e) => e.stopPropagation()}>
            <h2 id="lhb-title" className="lhb-title">{LEAVE_COPY.title}</h2>
            <p id="lhb-body" className="lhb-body">{LEAVE_COPY.body}</p>
            <div className="lhb-actions">
              <button ref={stayRef} type="button" className="lhb-stay" onClick={close}>{LEAVE_COPY.stay}</button>
              <button type="button" className="lhb-leave" onClick={leave}>{LEAVE_COPY.leave}</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
      <style>{css}</style>
    </>
  );
}

const css = `
.lhb-btn{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 13px;border-radius:999px;cursor:pointer;
  background:rgba(15,21,48,.55);border:1px solid rgba(125,240,255,.32);color:#fff7e6;
  font-family:'DM Sans',system-ui,sans-serif;font-size:13px;font-weight:700;letter-spacing:.01em;white-space:nowrap;transition:border-color .2s,background .2s}
.lhb-btn:hover{border-color:var(--lhb-acc);background:rgba(15,21,48,.8)}
.lhb-btn:focus-visible{outline:2px solid var(--lhb-acc);outline-offset:2px}
.lhb-btn svg{display:block;flex:none;color:var(--lhb-acc)}
.lhb-ghost{visibility:hidden;pointer-events:none}
.lhb-lift{position:fixed;z-index:89}
.lhb-btn[data-floating]{background:rgba(8,10,22,.78);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
@media (max-width:760px){
  .lhb-btn{width:36px;height:36px;padding:0;justify-content:center}
  .lhb-text{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
}
.lhb-scrim{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;background:rgba(5,6,15,.62)}
.lhb-card{width:100%;max-width:380px;padding:24px 22px 20px;border-radius:20px;text-align:center;
  background:rgba(15,21,48,.97);border:1px solid rgba(0,229,255,.45);box-shadow:0 18px 40px rgba(0,0,0,.45),0 0 24px rgba(0,229,255,.16);
  font-family:'DM Sans',system-ui,sans-serif;color:#e7ecff}
.lhb-title{margin:0;font-family:'Space Grotesk',system-ui,sans-serif;font-size:22px;font-weight:800;color:#7df0ff}
.lhb-body{margin:10px 0 18px;font-size:16px;line-height:1.5;color:#cbd5e1}
.lhb-actions{display:grid;gap:10px}
.lhb-stay{border:none;border-radius:14px;padding:14px 18px;font-size:17px;font-weight:800;cursor:pointer;color:#0f1530;background:linear-gradient(135deg,#00e5ff,#7c5cff)}
.lhb-leave{border-radius:14px;padding:11px 18px;font-size:15px;font-weight:700;cursor:pointer;color:#93c5fd;background:transparent;border:1.5px solid rgba(96,165,250,.55)}
.lhb-stay:focus-visible,.lhb-leave:focus-visible{outline:2px solid #fff;outline-offset:2px}
`;
