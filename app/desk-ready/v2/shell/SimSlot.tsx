"use client";

import { useEffect, useRef, useState, type ComponentType, type Ref } from "react";
import type { SimEvent, SimHandle, SimSeed } from "./sim";
import { Btn } from "./ui";
import { SMALL_KEY, readSession, screenMode, writeSession } from "./screenMode";
import type { OfficeContent } from "../win11/officeStamp";

/* The thin adapter that mounts the Windows 11 simulator
 * (app/desk-ready/v2/win11, built separately). It loads the simulator on the
 * client only, in its own chunk. If it fails to load, the slot shows a
 * neutral placeholder at the same size, so the shell keeps working.
 *
 * The slot owns the SIZE: it gives the simulator a box with the simulated
 * screen's 16:9 shape that fits both the width and the height available, so
 * at 1366x768 and 1440x900 the whole simulated screen, taskbar included, is
 * on view with no scroll bars (spec section 6). The simulator scales its
 * fixed 1280x720 design into that box itself (`fit`). */

type Win11Props = {
  seed?: SimSeed;
  storageKey?: string;
  office?: OfficeContent;
  onEvent?: (e: SimEvent, h: SimHandle) => void;
  handleRef?: Ref<SimHandle>;
  fit?: "contain" | "width";
};

type Loaded = { Win11: ComponentType<Win11Props> } | "missing" | null;

let cache: Loaded = null;
let loading: Promise<Loaded> | null = null;

function loadSim(): Promise<Loaded> {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    loading = import("../win11")
      .then((m): Loaded => (cache = typeof m.Win11 === "function" ? { Win11: m.Win11 as unknown as ComponentType<Win11Props> } : "missing"))
      .catch((): Loaded => (cache = "missing"));
  }
  return loading as Promise<Loaded>;
}

export function SimSlot({
  seed,
  onEvent,
  handleRef,
  maxHeight,
  idle,
  fill,
  onReady,
  storageKey,
  office,
}: {
  seed?: SimSeed;
  onEvent?: (e: SimEvent, h: SimHandle) => void;
  handleRef?: Ref<SimHandle>;
  /** The most height the screen may take, in px. */
  maxHeight?: number;
  /** A small, idling preview (the Welcome hero): no clicks. */
  idle?: boolean;
  /** Fill the parent's height: the simulator scales its screen, and the
   *  row of honest label and key-caps under it, into that box. */
  fill?: boolean;
  onReady?: (available: boolean) => void;
  /** The remembered computer ("pc" gives desk2:pc). Left out for the idle
   *  Welcome preview, so it never touches the learner's computer. */
  storageKey?: string;
  /** What the remembered computer is checked against: content changed
   *  since it was saved gives a fresh computer (win11/officeStamp.ts). */
  office?: OfficeContent;
}) {
  const [sim, setSim] = useState<Loaded>(cache);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [win, setWin] = useState({ w: 0, h: 0 });
  /* "Show it anyway" on a phone, and the closed tablet tip: once a session */
  const [showAnyway, setShowAnyway] = useState(false);
  const [tipClosed, setTipClosed] = useState(false);

  useEffect(() => {
    setShowAnyway(readSession(SMALL_KEY.showAnyway));
    setTipClosed(readSession(SMALL_KEY.tipClosed));
  }, []);

  useEffect(() => {
    let live = true;
    loadSim().then((s) => {
      if (!live) return;
      setSim(s);
      onReady?.(s !== "missing" && s !== null);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      setW(el.clientWidth);
      setWin((p) => (p.w === window.innerWidth && p.h === window.innerHeight ? p : { w: window.innerWidth, h: window.innerHeight }));
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    /* turning a tablet changes the window's shape before the slot's width */
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  /* 16:9, limited by the height we are allowed */
  const byWidth = (w * 720) / 1280;
  const h = Math.round(maxHeight ? Math.min(byWidth, maxHeight) : byWidth);
  const screenW = Math.round((h * 1280) / 720);
  const phone = w > 0 && w < 600;

  if (fill) {
    /* A phone cannot do the practice: the slot turns into a kind "bigger
     * screen" card with a cropped, untouchable picture of the screen, and
     * "Show it anyway" pans a 0.6 screen inside a box. The simulator stays
     * mounted in the same place throughout, so the step's checks, hints and
     * "Do it for me" carry on exactly as before. */
    const mode = idle ? "normal" : screenMode(w, win.w, win.h);
    const peek = mode === "phone" && !showAnyway;
    const pan = mode === "phone" && showAnyway;
    const tip = mode === "tabletPortrait" && !tipClosed;
    const setShow = (on: boolean) => {
      writeSession(SMALL_KEY.showAnyway, on);
      setShowAnyway(on);
    };
    return (
      <div ref={box} className="dr2-simslot" data-fill="" data-phone={phone ? "" : undefined} data-small={peek ? "peek" : pan ? "pan" : undefined} data-tip={tip ? "" : undefined}>
        {tip ? (
          <div className="dr2-tip" role="note">
            <span>Turn your tablet sideways for a bigger practice screen.</span>
            <button
              type="button"
              className="dr2-tip-x"
              aria-label="Close this tip"
              onClick={() => {
                writeSession(SMALL_KEY.tipClosed, true);
                setTipClosed(true);
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ) : null}
        {pan ? (
          <div className="dr2-pan-head">
            <span>Drag to move around the screen.</span>
            <button type="button" className="dr2-pan-hide" onClick={() => setShow(false)}>
              Hide the screen
            </button>
          </div>
        ) : null}
        <div className="dr2-simview" data-view={peek ? "peek" : pan ? "pan" : "full"} inert={peek} aria-hidden={peek ? true : undefined}>
          <div className="dr2-simview-in">
            {sim && sim !== "missing" && w > 0 ? (
              <sim.Win11 seed={seed} storageKey={storageKey} office={office} onEvent={onEvent} handleRef={handleRef} fit={phone ? "width" : "contain"} />
            ) : (
              <div className="dr2-simscreen" style={{ width: "100%", aspectRatio: "16 / 9" }}>
                <SimPlaceholder loading={sim === null} />
              </div>
            )}
          </div>
        </div>
        {peek ? (
          <div className="dr2-small">
            <h2 className="dr2-small-h">This part needs a bigger screen</h2>
            <p className="dr2-small-p">
              The practice computer is a full Windows desktop. On a phone its buttons are too small to press. Open Desk Ready on a laptop, a desktop computer, or a tablet turned sideways. Your place is saved: sign in there and carry on from this step.
            </p>
            <Btn tone="ghost" onClick={() => setShow(true)}>
              Show it anyway
            </Btn>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={box} className="dr2-simslot" data-idle={idle ? "" : undefined}>
      <div className="dr2-simscreen" style={{ width: screenW || "100%", height: h || undefined, aspectRatio: h ? undefined : "16 / 9" }}>
        {sim && sim !== "missing" && w > 0 ? (
          <sim.Win11 seed={seed} storageKey={storageKey} office={office} onEvent={onEvent} handleRef={handleRef} fit={phone ? "width" : "contain"} />
        ) : (
          <SimPlaceholder loading={sim === null} />
        )}
      </div>
    </div>
  );
}

function SimPlaceholder({ loading }: { loading: boolean }) {
  return (
    <div className="dr2-simph" role="img" aria-label="The practice Windows 11 desktop goes here">
      <div className="dr2-simph-wall" />
      <div className="dr2-simph-bar">
        <span className="dr2-simph-start" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="dr2-simph-search">Search</span>
      </div>
      <p className="dr2-simph-note">{loading ? "Loading the practice desktop..." : "The practice Windows 11 desktop appears here."}</p>
    </div>
  );
}
