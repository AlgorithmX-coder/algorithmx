"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";

/* The drag handle between Outlook's message list and its reading pane, as
 * the real Outlook has (UAT 12-20, Cyber Awareness: "allow users to resize
 * ... it is too squashed"). Drag it, or focus it and use the arrow keys;
 * a double-click or Enter puts the list back to its usual width. The width
 * is the learner's own, kept on this device for every Outlook in every
 * course. Narrow enough for one pane at a time, the handle is hidden
 * (outlook-x.css) and the list fills the width as before. */

export const LIST_MIN = 180;
/** The reading pane is never dragged narrower than this. */
export const READ_MIN = 300;
export const LIST_STEP = 16;
const KEY = "cv2:olx-list-w";

/** The list's width for a drag or key press, kept between LIST_MIN and
 *  whatever leaves the reading pane READ_MIN. `room` is the list's width
 *  plus the reading pane's (and the gap between them). */
export function clampList(w: number, room: number): number {
  const max = Math.max(LIST_MIN, room - READ_MIN);
  return Math.round(Math.min(max, Math.max(LIST_MIN, w)));
}

function readSaved(): number | null {
  try {
    const n = Number(window.localStorage.getItem(KEY));
    return Number.isFinite(n) && n >= LIST_MIN ? n : null;
  } catch {
    return null;
  }
}
function save(w: number | null) {
  try {
    if (w === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, String(w));
  } catch {
    /* private window or blocked storage: the width lasts this visit only */
  }
}

/** `panes` is the element holding the list and the reading pane. */
export function useListSplit(panes: RefObject<HTMLElement | null>) {
  const [w, setW] = useState<number | null>(null);
  useEffect(() => setW(readSaved()), []);
  const drag = useRef<{ x: number; w: number; room: number } | null>(null);

  const measure = useCallback(() => {
    const list = panes.current?.querySelector<HTMLElement>(":scope > .ibo-list");
    const read = panes.current?.querySelector<HTMLElement>(":scope > .ibo-read");
    if (!list || !read) return null;
    const a = list.getBoundingClientRect();
    const b = read.getBoundingClientRect();
    return { w: a.width, room: b.right - a.left };
  }, [panes]);

  const set = useCallback((next: number | null) => {
    setW(next);
    save(next);
  }, []);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      const m = measure();
      if (!m || e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, w: m.w, room: m.room };
    },
    [measure],
  );
  const onPointerMove = useCallback((e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    setW(clampList(d.w + e.clientX - d.x, d.room));
  }, []);
  const onPointerUp = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (!drag.current) return;
      drag.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      setW((now) => {
        save(now);
        return now;
      });
    },
    [],
  );
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      const m = measure();
      if (!m) return;
      const by = e.key === "ArrowLeft" ? -LIST_STEP : e.key === "ArrowRight" ? LIST_STEP : 0;
      if (by) {
        e.preventDefault();
        set(clampList(m.w + by, m.room));
      } else if (e.key === "Home") {
        e.preventDefault();
        set(LIST_MIN);
      } else if (e.key === "End") {
        e.preventDefault();
        set(clampList(Infinity, m.room));
      } else if (e.key === "Enter") {
        e.preventDefault();
        set(null);
      }
    },
    [measure, set],
  );

  return {
    width: w,
    handle: {
      role: "separator" as const,
      "aria-orientation": "vertical" as const,
      "aria-label": "Resize the message list",
      "aria-valuenow": w ?? undefined,
      "aria-valuemin": LIST_MIN,
      tabIndex: 0,
      title: "Drag to resize. Double-click to reset.",
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onKeyDown,
      onDoubleClick: () => set(null),
    },
  };
}
