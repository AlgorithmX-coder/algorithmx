/* The window manager: a pure reducer over the open windows.
 * No React, no DOM. Coordinates are in the simulator's 1280x720 design
 * space; the desktop area above the 48px taskbar is 1280x672. */

export const SCREEN_W = 1280;
export const SCREEN_H = 720;
export const TASKBAR_H = 48;
export const DESK_H = SCREEN_H - TASKBAR_H;

export type AppKind = "explorer" | "notepad" | "outlook" | "excel" | "teams" | "word" | "edge" | "copilot" | "app";

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Win {
  id: string;
  app: AppKind;
  /** For app === "app": which placeholder app (e.g. "calculator"). */
  appKey?: string;
  title: string;
  bounds: Bounds;
  maximised: boolean;
  minimised: boolean;
  z: number;
  minW: number;
  minH: number;
  /** Snapped to the left or right half of the screen (Windows + Left / Right). */
  snap?: "left" | "right";
  /** Its size before it was snapped, to go back to when it is dragged away. */
  unsnapped?: Bounds;
}

export interface WmState {
  wins: Win[];
  focus: string | null;
  z: number;
  /** How many windows have been opened, for the cascade. */
  opened: number;
}

export type WmAction =
  | { type: "open"; id: string; app: AppKind; appKey?: string; title: string; bounds?: Partial<Bounds>; maximised?: boolean; minW?: number; minH?: number }
  | { type: "close"; id: string }
  | { type: "focus"; id: string }
  | { type: "blur" }
  | { type: "minimise"; id: string }
  | { type: "maximise"; id: string }
  | { type: "restore"; id: string }
  | { type: "toggleMax"; id: string }
  | { type: "move"; id: string; x: number; y: number }
  | { type: "resize"; id: string; bounds: Bounds }
  /** Drag a maximised window: it restores and sits under the pointer. */
  | { type: "unmaxAt"; id: string; px: number; py: number; grabFraction: number }
  | { type: "setTitle"; id: string; title: string }
  /** Snap to the left or right half; "none" puts it back to its size before. */
  | { type: "snap"; id: string; side: "left" | "right" | "none" }
  /** Click on a taskbar button for an app. */
  | { type: "taskbar"; app: AppKind; appKey?: string };

/** The half of the desktop a snapped window fills. */
export const snapBounds = (side: "left" | "right"): Bounds => ({ x: side === "left" ? 0 : SCREEN_W / 2, y: 0, w: SCREEN_W / 2, h: DESK_H });

export const emptyWm = (): WmState => ({ wins: [], focus: null, z: 1, opened: 0 });

const DEFAULT_SIZE: Record<AppKind, { w: number; h: number; minW: number; minH: number }> = {
  explorer: { w: 880, h: 520, minW: 500, minH: 300 },
  notepad: { w: 860, h: 520, minW: 360, minH: 220 },
  outlook: { w: 1180, h: 640, minW: 720, minH: 440 },
  excel: { w: 1180, h: 640, minW: 640, minH: 400 },
  teams: { w: 1180, h: 640, minW: 720, minH: 440 },
  copilot: { w: 1120, h: 630, minW: 560, minH: 400 },
  word: { w: 1180, h: 640, minW: 640, minH: 400 },
  edge: { w: 1120, h: 640, minW: 560, minH: 360 },
  app: { w: 560, h: 380, minW: 360, minH: 240 },
};

export function clampBounds(b: Bounds, minW = 200, minH = 120): Bounds {
  const w = Math.max(minW, Math.min(b.w, SCREEN_W));
  const h = Math.max(minH, Math.min(b.h, DESK_H));
  // Keep the title bar reachable: at least 120px of it on screen and never
  // above the top edge or under the taskbar.
  const x = Math.max(-w + 120, Math.min(b.x, SCREEN_W - 120));
  const y = Math.max(0, Math.min(b.y, DESK_H - 40));
  return { x, y, w, h };
}

/** Where a window draws right now (maximised fills the desktop). */
export function visibleBounds(w: Win): Bounds {
  return w.maximised ? { x: 0, y: 0, w: SCREEN_W, h: DESK_H } : w.bounds;
}

function topVisible(wins: Win[], except?: string): string | null {
  const live = wins.filter((w) => !w.minimised && w.id !== except).sort((a, b) => b.z - a.z);
  return live[0]?.id ?? null;
}

function patch(s: WmState, id: string, p: Partial<Win>): WmState {
  return { ...s, wins: s.wins.map((w) => (w.id === id ? { ...w, ...p } : w)) };
}

function raise(s: WmState, id: string): WmState {
  const z = s.z + 1;
  return { ...patch(s, id, { z, minimised: false }), z, focus: id };
}

export function wmReducer(s: WmState, a: WmAction): WmState {
  switch (a.type) {
    case "open": {
      if (s.wins.some((w) => w.id === a.id)) return raise(s, a.id);
      const d = { ...DEFAULT_SIZE[a.app], ...(a.minW ? { minW: a.minW } : {}), ...(a.minH ? { minH: a.minH } : {}) };
      const step = (s.opened % 6) * 28;
      const w = a.bounds?.w ?? d.w;
      const h = a.bounds?.h ?? d.h;
      /* Each new window steps down and right from the last, but never so far
       * that its bottom goes behind the taskbar or its side off the screen:
       * a big window that cannot step down any further stays put. Apps that
       * pick their own place (Excel and Word step their own) are held to the
       * same rule. */
      const fit = (at: number, size: number, room: number) => Math.max(0, Math.min(at, room - size));
      const bounds = clampBounds(
        {
          x: fit(a.bounds?.x ?? Math.round((SCREEN_W - w) / 2 - 80 + step), w, SCREEN_W),
          y: fit(a.bounds?.y ?? Math.round((DESK_H - h) / 2 - 40 + step), h, DESK_H),
          w,
          h,
        },
        d.minW,
        d.minH,
      );
      const z = s.z + 1;
      const win: Win = {
        id: a.id,
        app: a.app,
        appKey: a.appKey,
        title: a.title,
        bounds,
        maximised: !!a.maximised,
        minimised: false,
        z,
        minW: d.minW,
        minH: d.minH,
      };
      return { wins: [...s.wins, win], focus: a.id, z, opened: s.opened + 1 };
    }
    case "close": {
      const wins = s.wins.filter((w) => w.id !== a.id);
      const focus = s.focus === a.id ? topVisible(wins) : s.focus;
      return { ...s, wins, focus };
    }
    case "focus": {
      if (!s.wins.some((w) => w.id === a.id)) return s;
      if (s.focus === a.id && !s.wins.find((w) => w.id === a.id)?.minimised) {
        const top = s.wins.reduce((m, w) => Math.max(m, w.z), 0);
        if (s.wins.find((w) => w.id === a.id)?.z === top) return s;
      }
      return raise(s, a.id);
    }
    case "blur":
      return s.focus ? { ...s, focus: null } : s;
    case "minimise": {
      const next = patch(s, a.id, { minimised: true });
      return { ...next, focus: s.focus === a.id ? topVisible(next.wins, a.id) : s.focus };
    }
    case "maximise":
      return raise(patch(s, a.id, { maximised: true, snap: undefined }), a.id);
    case "snap": {
      const w = s.wins.find((x) => x.id === a.id);
      if (!w) return s;
      if (a.side === "none") return raise(patch(s, a.id, { maximised: false, snap: undefined, bounds: w.unsnapped ?? w.bounds, unsnapped: undefined }), a.id);
      const before = w.snap ? w.unsnapped ?? w.bounds : w.bounds;
      const snapped = patch(s, a.id, { maximised: false, minimised: false, snap: a.side, unsnapped: before, bounds: snapBounds(a.side) });
      /* the window already filling the other half comes up with it, as a
       * pair: nothing opened in between (File Explorer) is left over either */
      const other = s.wins.find((x) => x.id !== a.id && !x.minimised && x.snap === (a.side === "left" ? "right" : "left"));
      return raise(other ? raise(snapped, other.id) : snapped, a.id);
    }
    case "restore": {
      const w = s.wins.find((x) => x.id === a.id);
      if (!w) return s;
      // Restore means: back from the taskbar if minimised, otherwise down
      // from maximised to its normal size.
      if (w.minimised) return raise(s, a.id);
      return raise(patch(s, a.id, { maximised: false }), a.id);
    }
    case "toggleMax": {
      const w = s.wins.find((x) => x.id === a.id);
      if (!w) return s;
      return raise(patch(s, a.id, { maximised: !w.maximised, snap: undefined }), a.id);
    }
    case "move": {
      const w = s.wins.find((x) => x.id === a.id);
      if (!w) return s;
      /* dragging a snapped window away gives it back its own size */
      const size = w.snap && w.unsnapped ? w.unsnapped : w.bounds;
      return patch(s, a.id, { bounds: clampBounds({ ...size, x: a.x, y: a.y }, w.minW, w.minH), snap: undefined, unsnapped: undefined });
    }
    case "resize": {
      const w = s.wins.find((x) => x.id === a.id);
      if (!w) return s;
      return patch(s, a.id, { bounds: clampBounds(a.bounds, w.minW, w.minH), maximised: false, snap: undefined, unsnapped: undefined });
    }
    case "unmaxAt": {
      const w = s.wins.find((x) => x.id === a.id);
      if (!w) return s;
      const x = Math.round(a.px - w.bounds.w * a.grabFraction);
      const y = Math.max(0, Math.round(a.py - 16));
      return patch(s, a.id, { maximised: false, bounds: clampBounds({ ...w.bounds, x, y }, w.minW, w.minH) });
    }
    case "setTitle":
      return patch(s, a.id, { title: a.title });
    case "taskbar": {
      const mine = s.wins.filter((w) => w.app === a.app && (a.app !== "app" || w.appKey === a.appKey)).sort((x, y) => y.z - x.z);
      if (!mine.length) return s;
      const focused = mine.find((w) => w.id === s.focus && !w.minimised);
      if (focused) {
        // Clicking the active app minimises it; with several windows of the
        // app, it moves on to the next one instead.
        if (mine.length > 1) {
          const next = mine[mine.length - 1];
          return raise(s, next.id);
        }
        return wmReducer(s, { type: "minimise", id: focused.id });
      }
      return raise(s, mine[0].id);
    }
  }
}

/** Windows in Alt+Tab order: most recently used first. */
export function altTabOrder(s: WmState): Win[] {
  return [...s.wins].sort((a, b) => {
    if (a.id === s.focus) return -1;
    if (b.id === s.focus) return 1;
    if (a.minimised !== b.minimised) return a.minimised ? 1 : -1;
    return b.z - a.z;
  });
}
