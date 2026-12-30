"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { reduced } from "@/app/components/home-holo/fx";
import { AXP } from "./content";

/* The Cyber Pro landing film, in its own band under the hero. The player
 * follows the Cyber Ops reel (app/ops/console/OpsConsole.tsx): a 16:9 box
 * with a poster, a Play with sound / Mute button and a small badge in the
 * window bar. Because the film sits below the fold it waits until it is
 * scrolled into view, then runs as a muted inline loop. Play with sound
 * restarts it from the top once through with sound; a sound run that reaches
 * the end drops back to the muted loop. A muted loop pauses while the band is
 * out of view. If even a muted play is refused, or the visitor prefers
 * reduced motion, a play button shows instead. The page's pause control
 * stops and restarts the film. Scoped under .pr9a (pro-ember.css). */

const d = (i: number) => ({ "--i": i }) as CSSProperties;

export default function ProFilm({ still }: { still: boolean }) {
  const F = AXP.film, V = F.video, S = F.sound;
  const ref = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [needsTap, setNeedsTap] = useState(false);
  const [sound, setSound] = useState(false);
  const started = useRef(false);
  const inView = useRef(false);
  const stillRef = useRef(still);
  const calmRef = useRef(false);

  const playMutedLoop = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.loop = true;
    setSound(false);
    if (stillRef.current || !inView.current) { v.pause(); return; }
    v.play().then(() => { started.current = true; setNeedsTap(false); }).catch(() => setNeedsTap(true));
  }, []);

  /* once through from the top with sound; rejects if the browser refuses */
  const playWithSound = useCallback((): Promise<void> => {
    const v = ref.current;
    if (!v) return Promise.reject(new Error("no video"));
    v.currentTime = 0;
    v.muted = false;
    v.loop = false;
    return v.play().then(() => { started.current = true; setNeedsTap(false); setSound(true); });
  }, []);

  const onEnded = () => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = 0;
    if (calmRef.current) { v.muted = true; setSound(false); setNeedsTap(true); return; }
    playMutedLoop();
  };

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    if (sound) { v.muted = true; v.loop = true; setSound(false); return; }
    playWithSound().catch(() => setNeedsTap(true));
  };

  /* reduced motion: no autoplay, a play button instead. Otherwise play the
     muted loop while the band is on screen and pause it when it leaves. */
  useEffect(() => {
    if (reduced()) {
      calmRef.current = true;
      const id = window.setTimeout(() => setNeedsTap(true), 0);
      return () => window.clearTimeout(id);
    }
    const box = boxRef.current;
    if (!box || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((ents) => {
      const en = ents[ents.length - 1];
      inView.current = en.isIntersecting;
      const v = ref.current;
      if (!v) return;
      if (en.isIntersecting) {
        if (stillRef.current) return;
        if (!started.current || v.muted) {
          if (v.paused) playMutedLoop();
        }
      } else if (v.muted && !v.paused) v.pause();
    }, { threshold: 0.35 });
    io.observe(box);
    return () => io.disconnect();
  }, [playMutedLoop]);

  useEffect(() => {
    stillRef.current = still;
    const v = ref.current;
    if (!v) return;
    if (still) v.pause();
    else if (started.current && (inView.current || !v.muted)) v.play().catch(() => setNeedsTap(true));
  }, [still]);

  return (
    <div className="pr9a-wrap">
      <div className="pr9a-filmhd">
        <span className="pr9a-cmd" data-reveal>{F.eyebrow}</span>
        <h2 data-reveal style={d(1)}>{F.h2}</h2>
      </div>
      <div className="pr9a-win pr9a-filmwin" data-reveal style={d(2)}>
        <div className="bar"><i /><i /><i /><span>{F.titleBar}</span><em>{F.badge}</em></div>
        <div className="vid" ref={boxRef}>
          <video ref={ref} src={V.src} poster={V.poster} muted playsInline preload="metadata" aria-label={V.ariaLabel} onEnded={onEnded} />
          {needsTap && (
            <button type="button" className="play" aria-label={S.play} onClick={() => { playWithSound().catch(() => setNeedsTap(true)); }}>
              <span><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg></span>
            </button>
          )}
          <button type="button" className="snd" aria-pressed={sound} onClick={toggleSound}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              {sound ? <path d="M17 9l5 6 M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7 M19 6a8.5 8.5 0 0 1 0 12" />}
            </svg>
            <span>{sound ? S.mute : S.on}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
