"use client";

/* A Windows 11 window: border, shadow, caption buttons, drag by the title
 * bar, double-click to maximise, drag to the top edge to maximise, resize
 * from every edge and corner, minimise animation. */

import { useRef, useState, type ReactNode, type PointerEvent as RPointerEvent } from "react";
import { trackDrag, useSim } from "./ctx";
import { Caption } from "./icons";
import { DESK_H, SCREEN_W, visibleBounds, type Bounds, type Win } from "./wm";

export interface DragZoneProps {
  onPointerDown: (e: RPointerEvent) => void;
  onDoubleClick: () => void;
}

const EDGES = ["n", "s", "e", "w", "ne", "nw", "se", "sw"] as const;

export function Frame({
  win,
  className,
  bar,
  children,
  blocked,
}: {
  win: Win;
  className?: string;
  /** Draw the title bar; spread dragProps on the empty, draggable parts. */
  bar: (drag: DragZoneProps, caps: ReactNode) => ReactNode;
  children: ReactNode;
  /** A modal dialog owns this window: clicks flash the dialog instead. */
  blocked?: boolean;
}) {
  const { ctl, s, scale, toDesign } = useSim();
  const [snap, setSnap] = useState<"max" | "left" | "right" | null>(null);
  const live = useRef<Bounds | null>(null);
  const [, force] = useState(0);
  const focused = s.wm.focus === win.id;
  const b = live.current ?? visibleBounds(win);
  const anim = s.anim[win.id];
  const appName = win.app === "app" ? win.appKey ?? "app" : win.app;
  const meet = s.teams.meeting;
  const shared = meet?.stage === "in" && meet.share?.kind === "window" && meet.share.windowId === win.id;
  /* Teams' small meeting window, while you share, stays on top of everything you share */
  const onTop = (s.apps[win.id] as { mini?: boolean } | undefined)?.mini === true;

  const onTitleDown = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    ctl.focusWin(win.id);
    const start = { ...visibleBounds(win) };
    const wasMax = win.maximised;
    const p0 = toDesign(e.clientX, e.clientY);
    const grab = (p0.x - start.x) / start.w;
    let moved = false;
    trackDrag(
      e,
      scale,
      (dx, dy, ev) => {
        if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        if (!moved && wasMax) {
          const p = toDesign(ev.clientX, ev.clientY);
          ctl.wm({ type: "unmaxAt", id: win.id, px: p.x, py: p.y, grabFraction: grab });
          const w = ctl.get().wm.wins.find((x) => x.id === win.id)!;
          Object.assign(start, w.bounds);
          start.x = w.bounds.x - dx;
          start.y = w.bounds.y - dy;
        }
        moved = true;
        const p = toDesign(ev.clientX, ev.clientY);
        setSnap(p.y <= 2 ? "max" : p.x <= 2 ? "left" : p.x >= SCREEN_W - 2 ? "right" : null);
        live.current = { ...start, x: Math.round(start.x + dx), y: Math.max(0, Math.round(start.y + dy)) };
        force((n) => n + 1);
      },
      (_dx, _dy, ev) => {
        const fin = live.current;
        live.current = null;
        setSnap(null);
        if (!moved || !fin) {
          force((n) => n + 1);
          return;
        }
        const p = toDesign(ev.clientX, ev.clientY);
        if (p.y <= 2) {
          ctl.wm({ type: "move", id: win.id, x: fin.x, y: 0 });
          ctl.wm({ type: "maximise", id: win.id });
          ctl.emit({ type: "windowMoved", app: win.app, windowId: win.id, x: 0, y: 0, snapped: "max" });
          ctl.emit({ type: "maximised", app: win.app, windowId: win.id });
        } else if (p.x <= 2 || p.x >= SCREEN_W - 2) {
          ctl.wm({ type: "move", id: win.id, x: fin.x, y: fin.y });
          ctl.snapWin(win.id, p.x <= 2 ? "left" : "right", "drag");
        } else {
          ctl.wm({ type: "move", id: win.id, x: fin.x, y: fin.y });
          const w = ctl.get().wm.wins.find((x) => x.id === win.id)!;
          ctl.emit({ type: "windowMoved", app: win.app, windowId: win.id, x: w.bounds.x, y: w.bounds.y });
        }
      },
    );
  };

  const onEdgeDown = (edge: (typeof EDGES)[number]) => (e: RPointerEvent) => {
    if (e.button !== 0 || win.maximised) return;
    e.stopPropagation();
    ctl.focusWin(win.id);
    const start = { ...win.bounds };
    trackDrag(
      e,
      scale,
      (dx, dy) => {
        let { x, y, w, h } = start;
        if (edge.includes("e")) w = Math.max(win.minW, start.w + dx);
        if (edge.includes("s")) h = Math.max(win.minH, Math.min(DESK_H - start.y, start.h + dy));
        if (edge.includes("w")) {
          w = Math.max(win.minW, start.w - dx);
          x = start.x + start.w - w;
        }
        if (edge.includes("n")) {
          h = Math.max(win.minH, start.h - dy);
          y = Math.max(0, start.y + start.h - h);
          h = start.y + start.h - y;
        }
        live.current = { x: Math.round(x), y: Math.round(y), w: Math.round(Math.min(w, SCREEN_W)), h: Math.round(h) };
        force((n) => n + 1);
      },
      () => {
        const fin = live.current;
        live.current = null;
        if (fin) {
          ctl.wm({ type: "resize", id: win.id, bounds: fin });
          ctl.emit({ type: "windowResized", app: win.app, windowId: win.id, w: fin.w, h: fin.h });
        }
        force((n) => n + 1);
      },
    );
  };

  const drag: DragZoneProps = {
    onPointerDown: onTitleDown,
    onDoubleClick: () => ctl.toggleMax(win.id),
  };

  const caps = (
    <div className="w11-caps" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <button className="w11-cap" data-cap="min" data-sim={`window.${appName}.minimise`} title="Minimise" aria-label="Minimise" onClick={() => ctl.minimise(win.id)}>
        <Caption.min />
      </button>
      <button
        className="w11-cap"
        data-cap="max"
        data-sim={`window.${appName}.maximise`}
        title={win.maximised ? "Restore Down" : "Maximise"}
        aria-label={win.maximised ? "Restore Down" : "Maximise"}
        onClick={() => ctl.toggleMax(win.id)}
      >
        {win.maximised ? <Caption.restore /> : <Caption.max />}
      </button>
      <button className="w11-cap" data-cap="close" data-sim={`window.${appName}.close`} title="Close" aria-label="Close" onClick={() => ctl.closeWin(win.id)}>
        <Caption.close />
      </button>
    </div>
  );

  return (
    <>
      {snap && <div className="w11-snap-preview" data-side={snap} style={{ zIndex: win.z }} />}
      <div
        className={`w11-win ${className ?? ""}`}
        data-sim={`window.${appName}`}
        data-win={win.id}
        data-focused={focused}
        data-max={win.maximised && !live.current}
        data-min={win.minimised}
        data-anim={anim}
        data-shared={shared ? "true" : undefined}
        onAnimationEnd={() => anim && ctl.set((x) => {
          const a = { ...x.anim };
          delete a[win.id];
          return { ...x, anim: a };
        })}
        style={{
          left: b.x,
          top: b.y,
          width: b.w,
          height: b.h,
          zIndex: onTop ? 7000 + win.z : win.z,
          ["--w11-miny" as string]: `${720 - (b.y + b.h / 2)}px`,
        }}
        onPointerDownCapture={() => {
          if (!focused) ctl.focusWin(win.id);
        }}
      >
        {bar(drag, caps)}
        {children}
        {blocked && <div className="w11-win-block" onPointerDown={(e) => { e.stopPropagation(); flashDialog(); }} />}
        {!win.maximised && EDGES.map((edge) => <div key={edge} className="w11-grip" data-edge={edge} onPointerDown={onEdgeDown(edge)} />)}
      </div>
    </>
  );
}

function flashDialog() {
  const d = document.querySelector<HTMLElement>(".w11 .w11-dlg");
  if (!d) return;
  d.dataset.flash = "false";
  void d.offsetWidth;
  d.dataset.flash = "true";
}
