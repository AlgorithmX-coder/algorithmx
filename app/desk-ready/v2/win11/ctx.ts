"use client";

import { createContext, useContext } from "react";
import type { Controller } from "./controller";
import type { SimState } from "./types";

export interface SimCtxValue {
  ctl: Controller;
  s: SimState;
  /** Client (page) pixels to the simulator's 1280x720 design pixels. */
  toDesign: (clientX: number, clientY: number) => { x: number; y: number };
  scale: () => number;
  /** Time for the clock (updates every 15s). */
  clock: number;
}

export const SimCtx = createContext<SimCtxValue | null>(null);

export function useSim(): SimCtxValue {
  const v = useContext(SimCtx);
  if (!v) throw new Error("useSim outside Win11");
  return v;
}

/** Track a pointer drag in design pixels. Returns a cleanup. */
export function trackDrag(
  e: { clientX: number; clientY: number; pointerId?: number },
  scale: () => number,
  onMove: (dx: number, dy: number, ev: PointerEvent) => void,
  onUp: (dx: number, dy: number, ev: PointerEvent) => void,
) {
  const sx = e.clientX;
  const sy = e.clientY;
  const move = (ev: PointerEvent) => {
    const k = scale() || 1;
    onMove((ev.clientX - sx) / k, (ev.clientY - sy) / k, ev);
  };
  const up = (ev: PointerEvent) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    const k = scale() || 1;
    onUp((ev.clientX - sx) / k, (ev.clientY - sy) / k, ev);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}
