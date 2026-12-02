"use client";

import { useEffect, useRef, useState, type ComponentType, type Ref } from "react";
import type { SimEvent, SimHandle, SimSeed } from "./sim";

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
}) {
  const [sim, setSim] = useState<Loaded>(cache);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);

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
    const measure = () => setW(el.clientWidth);
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  /* 16:9, limited by the height we are allowed */
  const byWidth = (w * 720) / 1280;
  const h = Math.round(maxHeight ? Math.min(byWidth, maxHeight) : byWidth);
  const screenW = Math.round((h * 1280) / 720);
  const phone = w > 0 && w < 600;

  if (fill) {
    return (
      <div ref={box} className="dr2-simslot" data-fill="" data-phone={phone ? "" : undefined}>
        {sim && sim !== "missing" && w > 0 ? (
          <sim.Win11 seed={seed} storageKey={storageKey} onEvent={onEvent} handleRef={handleRef} fit={phone ? "width" : "contain"} />
        ) : (
          <div className="dr2-simscreen" style={{ width: "100%", aspectRatio: "16 / 9" }}>
            <SimPlaceholder loading={sim === null} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={box} className="dr2-simslot" data-idle={idle ? "" : undefined}>
      <div className="dr2-simscreen" style={{ width: screenW || "100%", height: h || undefined, aspectRatio: h ? undefined : "16 / 9" }}>
        {sim && sim !== "missing" && w > 0 ? (
          <sim.Win11 seed={seed} storageKey={storageKey} onEvent={onEvent} handleRef={handleRef} fit={phone ? "width" : "contain"} />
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
