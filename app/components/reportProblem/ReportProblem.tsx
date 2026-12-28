"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { NOTE_MAX, REPORT_COPY, REPORT_KINDS, REPORT_KIND_LABEL, cleanPath, isChildCourse, type ReportCourse, type ReportKind } from "@/app/lib/problemReport";
import "./report-problem.css";

/* "Report a problem": a small, quiet button in a course's own top bar and
 * the panel it opens.
 *
 * The learner picks one of five choices and presses Send. The course, the
 * screen (`place`, read at the moment they send, so it is the screen they
 * are really on), the page and a few device facts go with it; nothing has
 * to be typed. The adult courses offer a short optional note; the
 * children's courses never show a text box at all.
 *
 * Opening it never moves the lesson on or back: the panel is drawn over
 * the page on its own layer (portalled to the body, so a parent with a
 * transform or a blur cannot trap it), and it keeps every key press to
 * itself, so a game listening for keys on the window hears nothing while
 * it is open. Escape or Cancel closes it and puts focus back on the button.
 *
 * `look` picks the panel's colours to suit the course; the font is read
 * from the button, so the panel speaks in the course's own type. A host
 * that has a top-bar button class of its own passes it as `buttonClass`
 * and the button wears that instead.
 *
 * `lifted` (Cyber Heroes): while the narrator speaks, a see-through guard
 * covers the top bar so the voice cannot be skipped. Reporting is not
 * skipping, so the button is drawn just above that guard, exactly over an
 * invisible stand-in that keeps its place in the bar (the same way the
 * lesson's home button does it). */

export type ReportLook = "heroes" | "explorers" | "ops" | "pro" | "workplace" | "desk";

export interface ReportProblemProps {
  course: ReportCourse;
  /** Plain words for the screen, read when the learner sends. */
  place: () => string;
  look: ReportLook;
  /** A host class for the button (Pro's .pro-head-btn, the workplace .cv2-topbtn). */
  buttonClass?: string;
  /** The course's accent, for the button and the panel. */
  accent?: string;
  /** Narrow screens. "narrow" (default): the flag alone. "word": "Report"
   *  beside the flag, for a bar with room for it. "always": "Report" at every
   *  width. "never": the whole name at every width. */
  compact?: "narrow" | "word" | "always" | "never";
  lifted?: boolean;
  /** Told when the panel opens and closes, for a host with a pause of its own. */
  onOpenChange?: (open: boolean) => void;
}

export type SendState = "idle" | "sending" | "sent" | "failed" | "limited";

const CLOSE_AFTER_THANKS_MS = 1800;

function deviceFacts() {
  try {
    return {
      w: Math.round(window.innerWidth),
      h: Math.round(window.innerHeight),
      dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100,
      lang: (navigator.language || "").slice(0, 40),
      online: navigator.onLine,
    };
  } catch {
    return undefined;
  }
}

/* The flag in a filled disc of the course colour, then the words: the full
 * name, or "Report" on a narrow screen (owner 2026-12-28: more visual, and
 * always in writing). */
function Face() {
  return (
    <>
      <span className="rp-disc" aria-hidden="true"><FlagIcon /></span>
      <span className="rp-word">{REPORT_COPY.button}</span>
      <span className="rp-word-short" aria-hidden="true">{REPORT_COPY.buttonShort}</span>
    </>
  );
}

function FlagIcon() {
  return (
    <svg className="rp-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 21V4" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}

export default function ReportProblem({ course, place, look, buttonClass, accent, compact = "narrow", lifted = false, onOpenChange }: ReportProblemProps) {
  const child = isChildCourse(course);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<SendState>("idle");
  const [nudge, setNudge] = useState(false);
  const [font, setFont] = useState<string | undefined>(undefined);
  const [hostAcc, setHostAcc] = useState<string | undefined>(undefined);
  const [spot, setSpot] = useState<{ top: number; left: number } | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const slotRef = useRef<HTMLSpanElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const firstRef = useRef<HTMLButtonElement | null>(null);
  const thanksRef = useRef<HTMLParagraphElement | null>(null);
  const closeTimer = useRef<number | null>(null);
  const ids = useId();
  const titleId = `${ids}-t`;
  const introId = `${ids}-i`;
  const noteId = `${ids}-n`;
  const hintId = `${ids}-h`;

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the layer can only be drawn once there is a document
  useEffect(() => setMounted(true), []);

  /* The lifted button follows its stand-in in the bar. */
  useLayoutEffect(() => {
    if (!lifted || !mounted) return;
    const slot = slotRef.current;
    if (!slot) return;
    const placeIt = () => {
      const r = slot.getBoundingClientRect();
      setSpot((p) => (p && p.top === r.top && p.left === r.left ? p : { top: r.top, left: r.left }));
    };
    placeIt();
    const ro = new ResizeObserver(placeIt);
    ro.observe(slot);
    ro.observe(document.documentElement);
    window.addEventListener("resize", placeIt);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", placeIt);
    };
  }, [lifted, mounted]);

  const close = useCallback(() => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setOpen(false);
    onOpenChange?.(false);
    window.setTimeout(() => openerRef.current?.focus(), 0);
  }, [onOpenChange]);

  const openPanel = () => {
    /* The course's own type, and (unless one was given) its accent: the
       colour of the disc behind the button's flag. */
    try {
      const btn = openerRef.current;
      setFont((btn ? getComputedStyle(btn).fontFamily : "") || undefined);
      const disc = btn?.querySelector<HTMLElement>(".rp-disc");
      setHostAcc(!accent && disc ? getComputedStyle(disc).backgroundColor || undefined : undefined);
    } catch {
      setFont(undefined);
      setHostAcc(undefined);
    }
    setKind(null);
    setNote("");
    setState("idle");
    setNudge(false);
    setOpen(true);
    onOpenChange?.(true);
  };

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  /* Focus the first choice as the panel opens, and the thanks once sent. */
  useEffect(() => {
    if (open) firstRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open && state === "sent") thanksRef.current?.focus();
  }, [open, state]);

  /* Keys stay inside the panel: Escape closes, Tab goes round, and nothing
     reaches the lesson or a game underneath. Native listeners on the panel
     itself, so they run before anything on the document or the window. */
  useEffect(() => {
    if (!open) return;
    const el = dialogRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.type === "keydown") {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        } else if (e.key === "Tab") {
          const items = Array.from(el.querySelectorAll<HTMLElement>("button:not([disabled]), textarea:not([disabled]), [href]")).filter((x) => x.offsetParent !== null || x === document.activeElement);
          if (items.length) {
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }
      }
      e.stopPropagation();
    };
    el.addEventListener("keydown", onKey);
    el.addEventListener("keyup", onKey);
    el.addEventListener("keypress", onKey);
    return () => {
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("keyup", onKey);
      el.removeEventListener("keypress", onKey);
    };
  }, [open, close]);

  const send = async () => {
    if (!kind) {
      setNudge(true);
      return;
    }
    if (state === "sending") return;
    setState("sending");
    let where = "";
    try {
      where = place() || "";
    } catch {
      where = "";
    }
    const body = {
      course,
      kind,
      place: where || "Unknown screen",
      path: cleanPath(window.location.pathname + window.location.search),
      ...(child ? {} : { note: note.trim() ? note.trim().slice(0, NOTE_MAX) : null }),
      device: deviceFacts(),
    };
    try {
      const res = await fetch("/api/problem-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "same-origin",
      });
      if (res.status === 429) {
        setState("limited");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setState("sent");
      closeTimer.current = window.setTimeout(close, CLOSE_AFTER_THANKS_MS);
    } catch {
      setState("failed");
    }
  };

  const style = { ...(accent ? { "--rp-acc": accent } : {}) } as CSSProperties;
  const button = (
    <button
      ref={openerRef}
      type="button"
      className={`rp-trigger${buttonClass ? ` ${buttonClass}` : ""}`}
      data-look={look}
      data-own={buttonClass ? undefined : ""}
      data-compact={compact}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={REPORT_COPY.button}
      title={REPORT_COPY.button}
      onClick={openPanel}
      style={style}
    >
      <Face />
    </button>
  );

  const lift = lifted && mounted;

  return (
    <>
      {lift ? (
        <>
          <span ref={slotRef} className="rp-trigger rp-ghost" data-look={look} data-own="" data-compact={compact} aria-hidden="true">
            <Face />
          </span>
          {spot && createPortal(<div className="rp-lift" style={{ top: spot.top, left: spot.left }}>{button}</div>, document.body)}
        </>
      ) : (
        button
      )}
      {open &&
        mounted &&
        createPortal(
          <div className="rp-scrim" data-look={look} style={{ ...style, ...(hostAcc ? { "--rp-acc": hostAcc } : {}), ...(font ? { "--rp-font": font } : {}) } as CSSProperties} onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
            <div ref={dialogRef} className="rp-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={introId}>
              <ReportPanelBody
                ids={{ title: titleId, intro: introId, note: noteId, hint: hintId }}
                child={child}
                kind={kind}
                note={note}
                state={state}
                nudge={nudge}
                firstRef={firstRef}
                thanksRef={thanksRef}
                onKind={(k) => {
                  setKind(k);
                  setNudge(false);
                  if (state === "failed" || state === "limited") setState("idle");
                }}
                onNote={setNote}
                onSend={send}
                onCancel={close}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/** The inside of the panel, drawn from its state alone (tested on its own). */
export function ReportPanelBody({
  ids,
  child,
  kind,
  note,
  state,
  nudge,
  firstRef,
  thanksRef,
  onKind,
  onNote,
  onSend,
  onCancel,
}: {
  ids: { title: string; intro: string; note: string; hint: string };
  child: boolean;
  kind: ReportKind | null;
  note: string;
  state: SendState;
  nudge: boolean;
  firstRef?: RefObject<HTMLButtonElement | null>;
  thanksRef?: RefObject<HTMLParagraphElement | null>;
  onKind: (k: ReportKind) => void;
  onNote: (s: string) => void;
  onSend: () => void;
  onCancel: () => void;
}) {
  const message = nudge ? REPORT_COPY.pick : state === "failed" ? REPORT_COPY.failed : state === "limited" ? REPORT_COPY.limited : "";
  return (
    <>
      <h2 id={ids.title} className="rp-title">{REPORT_COPY.title}</h2>
      {state === "sent" ? (
        <p ref={thanksRef} tabIndex={-1} className="rp-thanks" role="status" aria-live="polite">{REPORT_COPY.thanks}</p>
      ) : (
        <>
          <p id={ids.intro} className="rp-intro">{REPORT_COPY.intro}</p>
          <fieldset className="rp-choices">
            <legend className="rp-legend">{REPORT_COPY.choose}</legend>
            {REPORT_KINDS.map((k, i) => (
              <button key={k} ref={i === 0 ? firstRef : undefined} type="button" className="rp-choice" aria-pressed={kind === k} onClick={() => onKind(k)}>
                <span className="rp-tick" aria-hidden="true" />
                {REPORT_KIND_LABEL[k]}
              </button>
            ))}
          </fieldset>
          {!child && (
            <div className="rp-note">
              <label htmlFor={ids.note} className="rp-note-label">{REPORT_COPY.noteLabel}</label>
              <textarea id={ids.note} className="rp-textarea" rows={3} maxLength={NOTE_MAX} value={note} aria-describedby={ids.hint} onChange={(e) => onNote(e.target.value)} />
              <p id={ids.hint} className="rp-hint">
                {REPORT_COPY.noteHint} <span className="rp-count">{note.length} / {NOTE_MAX}</span>
              </p>
            </div>
          )}
          <p className="rp-msg" role="alert" data-tone={state === "limited" ? "info" : "warn"}>{message}</p>
          <div className="rp-actions">
            <button type="button" className="rp-send" aria-disabled={!kind || state === "sending" ? true : undefined} onClick={onSend}>
              {state === "sending" ? REPORT_COPY.sending : REPORT_COPY.send}
            </button>
            <button type="button" className="rp-cancel" onClick={onCancel}>{REPORT_COPY.cancel}</button>
          </div>
        </>
      )}
    </>
  );
}
