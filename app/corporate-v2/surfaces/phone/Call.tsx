"use client";

/* Phone calls on iOS: the full-screen incoming call and the in-call screen
 * with Live Captions.
 *
 * From Apple's iPhone User Guide ("Answer or decline incoming calls"):
 * an unlocked iPhone shows Decline and Accept; a locked one shows the
 * slider; Remind Me and Message sit above; a number Apple can match from
 * your mail or messages shows "maybe:" and the name. ("Get live captions
 * of spoken audio on iPhone"): Live Captions is a floating window that
 * writes speech in as it is heard, with buttons to minimise, pause, use the
 * microphone and go full screen. The in-call buttons are those the brief
 * names (Speaker, FaceTime, Mute, Add, End, Keypad). */

import { useEffect, useRef, useState } from "react";
import { Glyph, Monogram } from "./icons";
import { callClock, KEY_LETTERS, monogram, wordsShown } from "./logic";

export function IncomingCall({
  caller,
  label,
  maybe,
  locked = false,
  onAccept,
  onDecline,
  onRemind,
  onMessage,
}: {
  /** The contact's name, or the number if it is not a contact. */
  caller: string;
  /** Under the name: "mobile", "work", "United Kingdom". */
  label?: string;
  /** For an unknown number: the name iOS found in your mail or messages,
   * shown as "maybe: Name". */
  maybe?: string;
  /** Locked phones answer with the slider instead of the two buttons. */
  locked?: boolean;
  onAccept?: () => void;
  onDecline?: () => void;
  onRemind?: () => void;
  onMessage?: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef(0);

  return (
    <div className="iph-call iph-call-in">
      <div className="iph-call-bg" />
      <div className="iph-call-top">
        <div className="iph-call-name">{caller}</div>
        {maybe && <div className="iph-call-maybe">maybe: {maybe}</div>}
        {label && <div className="iph-call-label">{label}</div>}
      </div>
      <div className="iph-call-foot">
        <div className="iph-call-row iph-call-small">
          <button type="button" className="iph-cbtn" onClick={() => onRemind?.()}>
            <span className="iph-cglass iph-cround-s">
              <Glyph.alarm s={17} />
            </span>
            Remind Me
          </button>
          <button type="button" className="iph-cbtn" onClick={() => onMessage?.()}>
            <span className="iph-cglass iph-cround-s">
              <Glyph.message s={16} />
            </span>
            Message
          </button>
        </div>
        {locked ? (
          <div
            className="iph-slide"
            ref={track}
            onPointerMove={(e) => {
              if (drag === null || !track.current) return;
              const max = track.current.clientWidth - 46;
              const z = track.current.getBoundingClientRect().width / track.current.offsetWidth || 1;
              setDrag(Math.max(0, Math.min(max, (e.clientX - start.current) / z)));
            }}
            onPointerUp={() => {
              if (drag !== null && track.current && drag > track.current.clientWidth * 0.55) onAccept?.();
              setDrag(null);
            }}
            onPointerLeave={() => setDrag(null)}
          >
            <span className="iph-slide-text">slide to answer</span>
            <button
              type="button"
              className="iph-slide-knob"
              aria-label="Slide to answer"
              style={{ transform: `translateX(${drag ?? 0}px)` }}
              onPointerDown={(e) => {
                start.current = e.clientX;
                setDrag(0);
                (e.currentTarget.parentElement as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onAccept?.();
              }}
            >
              <Glyph.handset s={20} />
            </button>
          </div>
        ) : (
          <div className="iph-call-row">
            <button type="button" className="iph-cbtn" onClick={() => onDecline?.()}>
              <span className="iph-cround iph-red">
                <Glyph.handsetDown s={26} />
              </span>
              Decline
            </button>
            <button type="button" className="iph-cbtn" onClick={() => onAccept?.()}>
              <span className="iph-cround iph-green">
                <Glyph.handset s={23} />
              </span>
              Accept
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export type Caption = { id: string; who: string; text: string };

/** Writes the newest caption in word by word, as Live Captions does. */
function useStream(text: string, on: boolean, per: number, onDone?: () => void) {
  const [ms, setMs] = useState(0);
  const done = useRef(false);
  useEffect(() => {
    setMs(0);
    done.current = false;
    if (!on) return;
    const t0 = performance.now();
    const id = setInterval(() => setMs(performance.now() - t0), 60);
    return () => clearInterval(id);
  }, [text, on]);
  const words = text.split(/\s+/).filter(Boolean);
  const n = on ? wordsShown(text, ms, per) : words.length;
  useEffect(() => {
    if (on && n >= words.length && !done.current) {
      done.current = true;
      onDone?.();
    }
  }, [n, words.length, on, onDone]);
  return words.slice(0, n).join(" ");
}

export function LiveCaptions({
  captions,
  stream = true,
  msPerWord = 240,
  onStreamed,
  expanded = false,
  onExpand,
}: {
  captions: Caption[];
  stream?: boolean;
  msPerWord?: number;
  onStreamed?: () => void;
  /** Showing every line at full height (the expand button pressed). */
  expanded?: boolean;
  /** Given: the expand button works and calls this with the new state.
   * Absent: the window's buttons are drawn only, as before. */
  onExpand?: (expanded: boolean) => void;
}) {
  const last = captions[captions.length - 1];
  const shown = useStream(last?.text ?? "", stream && !!last, msPerWord, onStreamed);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [shown, captions.length, expanded]);
  if (!captions.length) return null;
  return (
    <div className="iph-lc" role="log" aria-label="Live Captions" aria-live="polite" data-expanded={expanded}>
      <div className="iph-lc-text" ref={box}>
        {captions.map((c, i) => {
          const isLast = i === captions.length - 1;
          const prevWho = i > 0 ? captions[i - 1].who : null;
          return (
            <p key={c.id}>
              {c.who !== prevWho && <b>{c.who}</b>}
              {isLast ? shown : c.text}
            </p>
          );
        })}
      </div>
      {onExpand ? (
        <div className="iph-lc-btns">
          <Glyph.minimize s={13} />
          <Glyph.pause s={12} />
          <Glyph.mic s={13} />
          <button
            type="button"
            className="iph-lc-btn"
            aria-pressed={expanded}
            aria-label={expanded ? "Show fewer captions" : "Show all captions"}
            title={expanded ? "Show fewer captions" : "Show all captions"}
            onClick={() => onExpand(!expanded)}
          >
            <Glyph.expand s={12} />
          </button>
        </div>
      ) : (
        <div className="iph-lc-btns" aria-hidden="true">
          <Glyph.minimize s={13} />
          <Glyph.pause s={12} />
          <Glyph.mic s={13} />
          <Glyph.expand s={12} />
        </div>
      )}
    </div>
  );
}

export function InCall({
  name,
  label,
  connected = true,
  startAt = 0,
  captions = [],
  streamCaptions = true,
  onCaptionStreamed,
  expandableCaptions = true,
  onEnd,
  onKey,
  ended = false,
}: {
  name: string;
  /** The number's label, "mobile" or "work": "calling mobile…". */
  label?: string;
  /** False shows "calling…" (an outgoing call not yet answered). */
  connected?: boolean;
  /** Seconds already on the clock when the screen appears. */
  startAt?: number;
  /** What has been said so far, oldest first. The last one is written in
   * word by word. */
  captions?: Caption[];
  streamCaptions?: boolean;
  onCaptionStreamed?: () => void;
  /** The captions window's expand button works: it shows every line, over
   * the top row of buttons, down to the End row. On unless a screen turns it
   * off, so the button is never drawn dead (UAT 22 Dec). Off: drawn only. */
  expandableCaptions?: boolean;
  onEnd?: () => void;
  /** A key pressed on the in-call keypad. */
  onKey?: (k: string) => void;
  /** The call has just been ended: "Call Ended" in place of the clock,
   * the captions gone and the buttons greyed, as iOS holds the screen for a
   * moment before it closes. */
  ended?: boolean;
}) {
  const [sec, setSec] = useState(startAt);
  const [mute, setMute] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [pad, setPad] = useState(false);
  const [typed, setTyped] = useState("");
  const [bigCaptions, setBigCaptions] = useState(false);
  useEffect(() => {
    if (!connected || ended) return;
    setSec(startAt);
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [connected, startAt, ended]);

  const status = ended ? "Call Ended" : connected ? callClock(sec) : label ? `calling ${label}…` : "calling…";

  return (
    <div className="iph-call iph-call-on" data-ended={ended || undefined}>
      <div className="iph-call-bg" />
      <div className="iph-call-top iph-call-top-on">
        {!pad && <Monogram text={monogram(name)} s={42} dark />}
        <div className="iph-call-name iph-call-name-on">{pad && typed ? typed : name}</div>
        <div className="iph-call-status">{status}</div>
      </div>
      {!pad && captions.length > 0 && (
        <div className="iph-lc-wrap" data-expanded={expandableCaptions && bigCaptions}>
          <LiveCaptions
            captions={captions}
            stream={streamCaptions}
            onStreamed={onCaptionStreamed}
            expanded={expandableCaptions && bigCaptions}
            onExpand={expandableCaptions ? setBigCaptions : undefined}
          />
        </div>
      )}
      <div className="iph-call-foot iph-call-foot-on" inert={ended || undefined}>
        {pad ? (
          <div className="iph-incallpad">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k) => (
              <button
                key={k}
                type="button"
                className="iph-cglass iph-dkey iph-dkey-dark"
                onClick={() => {
                  setTyped((t) => t + k);
                  onKey?.(k);
                }}
              >
                <b>{k}</b>
                {KEY_LETTERS[k] && <small>{KEY_LETTERS[k]}</small>}
              </button>
            ))}
          </div>
        ) : (
          <div className="iph-call-grid">
            <button type="button" className="iph-cbtn" data-on={speaker} onClick={() => setSpeaker((v) => !v)}>
              <span className="iph-cglass iph-cround">
                <Glyph.speaker s={22} />
              </span>
              Speaker
            </button>
            <span className="iph-cbtn">
              <span className="iph-cglass iph-cround">
                <Glyph.video s={22} />
              </span>
              FaceTime
            </span>
            <button type="button" className="iph-cbtn" data-on={mute} onClick={() => setMute((v) => !v)}>
              <span className="iph-cglass iph-cround">
                <Glyph.micSlash s={22} />
              </span>
              Mute
            </button>
            <span className="iph-cbtn">
              <span className="iph-cglass iph-cround">
                <Glyph.personAdd s={22} />
              </span>
              Add
            </span>
            <button type="button" className="iph-cbtn" onClick={() => onEnd?.()}>
              <span className="iph-cround iph-red">
                <Glyph.handsetDown s={27} />
              </span>
              End
            </button>
            <button type="button" className="iph-cbtn" onClick={() => setPad(true)}>
              <span className="iph-cglass iph-cround">
                <Glyph.keypad s={20} />
              </span>
              Keypad
            </button>
          </div>
        )}
        {pad && (
          <div className="iph-incall-padfoot">
            <span />
            <button type="button" className="iph-cround iph-red" aria-label="End" onClick={() => onEnd?.()}>
              <Glyph.handsetDown s={27} />
            </button>
            <button type="button" className="iph-hide" onClick={() => setPad(false)}>
              Hide
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
