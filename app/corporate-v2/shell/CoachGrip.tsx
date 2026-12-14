"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { clampCoach, coachDragWidth, coachKeyStep, coachMaxFor, COACH_DEFAULT, COACH_MIN, readCoachWidth, writeCoachWidth } from "./coachWidth";

/* The drag handle between the screen and the coach strip (UAT 12-14).
 * The width lives in one CSS variable on .cv2-body, which v2.css clamps
 * to the window too; the server and the first client render carry no
 * variable (the default 348px), and a stored width is applied before the
 * first paint after hydration, so nothing mismatches. Below the stacking
 * breakpoint the handle is hidden (v2.css) and does nothing. */

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useCoachWidth(enabled: boolean) {
  /* null: no width chosen, the default applies */
  const [width, setWidth] = useState<number | null>(null);
  const [viewport, setViewport] = useState(1366);
  useIsoLayoutEffect(() => {
    if (!enabled) return;
    setViewport(window.innerWidth);
    const stored = readCoachWidth(window.localStorage);
    if (stored !== null) setWidth(stored);
    const onResize = () => setViewport(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [enabled]);
  const style: CSSProperties | undefined = enabled && width !== null ? ({ "--cv2-coach-w": `${width}px` } as CSSProperties) : undefined;
  return { width, setWidth, viewport, style };
}

export default function CoachGrip({ width, setWidth, viewport }: { width: number | null; setWidth: (w: number | null) => void; viewport: number }) {
  const shown = clampCoach(width ?? COACH_DEFAULT, viewport);
  const drag = useRef<{ id: number; x: number; w: number; last: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  /* while dragging, the whole page shows the resize cursor and no text is
   * selected as the pointer crosses it */
  useEffect(() => {
    if (!dragging) return;
    document.documentElement.dataset.cv2Resizing = "";
    return () => {
      delete document.documentElement.dataset.cv2Resizing;
    };
  }, [dragging]);

  const keep = useCallback((w: number | null) => writeCoachWidth(window.localStorage, w), []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, w: shown, last: shown };
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const w = coachDragWidth(d.w, d.x, e.clientX, window.innerWidth);
    if (w === d.last) return;
    d.last = w;
    setWidth(w);
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d.last !== d.w) keep(d.last);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const w = coachKeyStep(e.key, shown, window.innerWidth);
    if (w === null) return;
    e.preventDefault();
    setWidth(w);
    keep(w);
  };
  const onDoubleClick = () => {
    setWidth(null);
    keep(null);
  };

  return (
    <div
      className="cv2-grip"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the side panel"
      aria-valuenow={shown}
      aria-valuemin={COACH_MIN}
      aria-valuemax={coachMaxFor(viewport)}
      tabIndex={0}
      data-dragging={dragging ? "" : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
      onDoubleClick={onDoubleClick}
    >
      <i aria-hidden="true" />
    </div>
  );
}
