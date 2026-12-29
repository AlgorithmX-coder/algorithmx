"use client";

/**
 * The Signal Room UI audio family — restrained and mechanical
 * (art doc §9): latch clicks, relay switches, the stamp thunk.
 * Success is pitched confident, not celebratory; errors are a dull
 * thud, never a buzzer. Tiny WebAudio synths for the slice; real
 * assets route through SoundManager later (never raw `new Audio()` —
 * the Heroes lesson).
 */

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { SignalAudio } from "./types";

/* ---- "is WREN speaking" signal, so the UI can lock clicks while she talks. --- */
let speaking = false;
let safetyTimer: ReturnType<typeof setTimeout> | null = null;
const speakListeners = new Set<() => void>();
function setSpeaking(v: boolean) {
  if (speaking === v) return;
  speaking = v;
  speakListeners.forEach((l) => l());
}
export function subscribeSpeaking(l: () => void) {
  speakListeners.add(l);
  return () => { speakListeners.delete(l); };
}
export function isWrenSpeaking() {
  return speaking;
}
/** React hook: true while a WREN line is playing. */
export function useWrenSpeaking() {
  return useSyncExternalStore(subscribeSpeaking, isWrenSpeaking, () => false);
}

/* ---- playback speed, persisted. A kid who reads faster than WREN talks
   (or slower) can match her pace to their own — the rate applies live, even
   mid-line, so switching doesn't wait for the next clip. ------------------ */
export const VOICE_RATES = [0.75, 1, 1.25, 1.5] as const;
export type VoiceRate = (typeof VOICE_RATES)[number];
let voiceRate: VoiceRate = 1;
const rateListeners = new Set<() => void>();
function readStoredRate(): VoiceRate {
  try {
    const raw = Number(localStorage.getItem("explorers:voiceRate"));
    if (VOICE_RATES.includes(raw as VoiceRate)) return raw as VoiceRate;
  } catch {}
  return 1;
}
if (typeof window !== "undefined") voiceRate = readStoredRate();
export function getVoiceRate() {
  return voiceRate;
}
export function setVoiceRate(r: VoiceRate) {
  voiceRate = r;
  try {
    localStorage.setItem("explorers:voiceRate", String(r));
  } catch {}
  if (wrenEl) wrenEl.playbackRate = r; // takes effect mid-line, not just on the next clip
  rateListeners.forEach((l) => l());
}
function subscribeRate(l: () => void) {
  rateListeners.add(l);
  return () => { rateListeners.delete(l); };
}
/** React hook: the persisted voice playback rate, live-updating. */
export function useVoiceRate() {
  return useSyncExternalStore(subscribeRate, getVoiceRate, () => 1 as VoiceRate);
}

/*
 * WREN voice player. Deliberately self-implements the two rules that
 * make raw `new Audio()` safe here (the documented Heroes trap):
 * volume is capped at the coach level (0.55) and playback is gated by
 * the caller's voice toggle. A new line always cuts the previous one.
 */
/*
 * ONE persistent <audio> element carries every WREN line. Browsers (iOS Safari
 * especially) "bless" the specific element a user gesture first plays, and then
 * only that element is allowed to play programmatically — so a fresh `new Audio()`
 * per line came out silent. Reusing the primed element is what fixes it.
 */
let wrenEl: HTMLAudioElement | null = null;
function getWrenEl(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!wrenEl) wrenEl = new Audio();
  return wrenEl;
}

/** 0..1 progress through `url` if WREN is currently playing it, else null. */
export function wrenProgress(url: string): number | null {
  const el = wrenEl;
  if (!el || el.paused || !el.duration || !Number.isFinite(el.duration)) return null;
  if (!decodeURI(el.currentSrc || el.src).endsWith(url)) return null;
  return Math.min(1, el.currentTime / el.duration);
}

function clearSafety() {
  if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
}

/*
 * Autoplay unlock. Browsers swallow audio until the page has a user gesture they
 * recognise, so WREN's opening line came out silent ("needs a click to activate")
 * while later ones played. On the first pointer/key/touch anywhere we prime the
 * shared element inside that gesture. And if the opening line was already tried
 * and blocked — e.g. a link that lands straight on a narrated screen, before any
 * tap — we replay THAT exact line for real on the priming tap, so the very first
 * line is never lost. This module loads before the first click, so that click is
 * the one that primes it.
 */
const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
let audioPrimed = false;
/** A first line blocked before any gesture; replayed for real on the priming tap. */
let pendingFirst: { url: string; enabled: boolean; onEnded?: () => void } | null = null;
// Exported so a screen that's about to start a case's very first narration
// (the exact moment this unlock matters most) can call it directly, inside
// its own click handler, instead of only relying on the window-level
// pointerdown/touchstart listener below. Some mobile browsers only honour
// an autoplay unlock when play() runs synchronously inside the gesture's own
// handler — the global listener still covers every other tap, but a few
// React state updates can land between a click and this module hearing
// about it, which is enough to lose the "same gesture" window on those
// browsers. No-ops instantly if already primed, so calling it redundantly
// from multiple places is always safe.
export function primeAudio() {
  if (audioPrimed || typeof window === "undefined") return;
  audioPrimed = true;
  if (pendingFirst) {
    // The opening line was blocked before this gesture — play it for real now.
    // If the user's tap also advanced the screen, the next line's playWren will
    // supersede this replay, so we never talk over the new screen.
    const p = pendingFirst;
    pendingFirst = null;
    playWren(p.url, p.enabled, p.onEnded);
    return;
  }
  const el = getWrenEl();
  if (!el) return;
  try {
    el.src = SILENT_WAV;
    el.volume = 0;
    void el.play().catch(() => {});
  } catch {}
}
if (typeof window !== "undefined") {
  const onFirstGesture = () => {
    primeAudio();
    window.removeEventListener("pointerdown", onFirstGesture, true);
    window.removeEventListener("touchstart", onFirstGesture, true);
    window.removeEventListener("keydown", onFirstGesture, true);
  };
  window.addEventListener("pointerdown", onFirstGesture, true);
  window.addEventListener("touchstart", onFirstGesture, true);
  window.addEventListener("keydown", onFirstGesture, true);
}

/** Which line is current. A play() that was replaced before it started
 *  (a newer line, or React running an effect twice in development) rejects
 *  late; that stale rejection must not unlock the screen or clear the timer
 *  of the line that replaced it, or the next tap cuts her off mid-sentence. */
let playToken = 0;

/** How long a clip that has stopped moving keeps the screen locked. */
const STALL_MS = 8000;

export function playWren(url: string, enabled: boolean, onEnded?: () => void) {
  if (typeof window === "undefined" || !enabled) return;
  const el = getWrenEl();
  if (!el) { setSpeaking(false); return; }
  pendingFirst = null; // a newer line supersedes any blocked opening line
  const token = ++playToken;
  try {
    el.pause();
    clearSafety();
    el.onended = null;
    el.onerror = null;
    el.onloadedmetadata = null;
    el.onplaying = null;
    el.ontimeupdate = null;
    el.onwaiting = null;
    el.src = url;
    el.volume = 0.55;
    el.playbackRate = voiceRate;
    setSpeaking(true); // lock the UI while she talks
    const done = () => { setSpeaking(false); clearSafety(); };
    // Narrator-led lessons advance when the clip finishes. `ended` fires only on
    // natural completion, never on pause()/stop, so auto-advance can't double-fire.
    el.onended = () => { done(); onEnded?.(); };
    el.onerror = done;
    // Refine the unlock to the real clip length once known; hard cap as a backstop
    // so a stuck/blocked clip can never leave the UI locked forever.
    el.onloadedmetadata = () => {
      // duration + margin once known, with room for the sound to start; a
      // generous backstop otherwise. Must exceed the longest clip (~24s test
      // intro) so `speaking` never clears mid-clip.
      const ms = Number.isFinite(el.duration) ? Math.max(el.duration * 1000 + 900, 20000) : 60000;
      clearSafety();
      safetyTimer = setTimeout(done, ms);
    };
    // A clip that is slow to start or stalls part way (a slow connection)
    // still has its full length to go, and at a slower talking speed it runs
    // longer than its length. Counting from metadata unlocked the screen
    // early, so a tap cut her off mid-line (UAT 2026-12-28, Copycat stage 3).
    // So the count restarts from where she really is every time she moves on
    // (each `timeupdate`), at her real speed, and never drops below a stall
    // allowance: a clip that stops moving still gets 8s to pick up again.
    const rearm = () => {
      if (!Number.isFinite(el.duration)) return;
      clearSafety();
      const left = ((el.duration - el.currentTime) / (el.playbackRate || 1)) * 1000 + 900;
      safetyTimer = setTimeout(done, Math.max(left, STALL_MS));
    };
    el.onplaying = rearm;
    el.ontimeupdate = rearm;
    el.onwaiting = () => {
      clearSafety();
      safetyTimer = setTimeout(done, 20000);
    };
    safetyTimer = setTimeout(done, 60000);
    void el.play().catch(() => {
      if (token !== playToken) return; // replaced before it started: not this line's to unlock
      done(); // autoplay blocked -> don't lock
      // Blocked before the first gesture: remember this line so the priming tap
      // can replay it, and the opening line is never lost.
      if (!audioPrimed) pendingFirst = { url, enabled, onEnded };
    });
  } catch {
    setSpeaking(false); /* audio unavailable — mission plays silent */
  }
}

export function stopWren() {
  playToken++; // a play() still starting is now stale: stopping already unlocked
  try {
    wrenEl?.pause();
  } catch {}
  clearSafety();
  setSpeaking(false);
}

/** WREN reads a boss phase's instruction as the phase opens, and stops if the
 *  phase ends (or the voice is switched off) before she finishes. */
export function usePhaseVoice(url: string | undefined, enabled: boolean) {
  useEffect(() => {
    if (!url || !enabled) return;
    playWren(url, true);
    return () => stopWren();
  }, [url, enabled]);
}

/**
 * Fast-forward: collapses whatever WREN line is currently playing, firing
 * the exact same completion path (`done()` + the caller's `onEnded`) a
 * natural `ended` event would — so every onEnded-driven advance (a beat
 * revealing the next one, a review bar unlocking CONTINUE, a dock's wait
 * clearing) fires immediately instead of waiting out the clip. A no-op if
 * nothing is speaking.
 */
export function skipWrenWait() {
  if (!speaking || !wrenEl) return;
  const onended = wrenEl.onended;
  try {
    wrenEl.pause();
  } catch {}
  if (typeof onended === "function") onended.call(wrenEl, new Event("ended"));
}

/**
 * WREN's "not quite, look again" nudge on a wrong practice answer. Generic and
 * answer-free, so one small set serves every practice in every case. Rotates
 * variants so it isn't the same line twice, and NEVER interrupts a clip already
 * playing (so rapid wrong taps can't stack or spam it).
 */
const NUDGES = ["/audio/wren/nudge-1.mp3", "/audio/wren/nudge-2.mp3", "/audio/wren/nudge-3.mp3"];
let nudgeIdx = 0;
export function playWrenNudge(enabled: boolean, onEnded?: () => void) {
  if (!enabled || speaking) return;
  const url = NUDGES[nudgeIdx % NUDGES.length];
  nudgeIdx += 1;
  playWren(url, true, onEnded);
}

export function useSignalAudio(): SignalAudio {
  const ctxRef = useRef<AudioContext | null>(null);

  const ensure = () => {
    if (typeof window === "undefined") return null;
    if (!ctxRef.current) {
      try {
        ctxRef.current = new AudioContext();
      } catch {
        return null;
      }
    }
    if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
    return ctxRef.current;
  };

  const tone = useCallback(
    (freq: number, dur: number, type: OscillatorType, gain: number, when = 0) => {
      const ctx = ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    [],
  );

  return useMemo<SignalAudio>(
    () => ({
      click: () => tone(1150, 0.05, "square", 0.025),
      latch: () => {
        tone(660, 0.07, "sine", 0.06);
        tone(880, 0.09, "sine", 0.05, 0.06);
      },
      thud: () => tone(110, 0.09, "sine", 0.08),
      stamp: () => {
        tone(85, 0.13, "sine", 0.11);
        tone(320, 0.04, "square", 0.03, 0.01);
      },
    }),
    [tone],
  );
}
