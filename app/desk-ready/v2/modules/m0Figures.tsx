"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";

/* Module 0 figures for the v2 light theme, drawn fresh (the v1 figures in
 * app/desk-ready/learn/figures stay untouched, because v1 is live). Each is
 * a copy of the real thing at a fixed design size, with parts numbered from
 * OUTSIDE the picture by arrows, a caption naming the real product, and a
 * legend that lights a part on tap (spec section 5). Generic glyphs only:
 * no real Microsoft logo artwork. */

const WIN = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, ...extra });

/* ── small Windows 11 glyphs (generic) ─────────────────────────────── */

export function StartGlyph({ size = 18, color = "#0067C0" }: { size?: number; color?: string }) {
  const c = size / 2 - 1;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ display: "block" }}>
      <rect x="0" y="0" width={c} height={c} rx="1" fill={color} />
      <rect x={c + 2} y="0" width={c} height={c} rx="1" fill={color} />
      <rect x="0" y={c + 2} width={c} height={c} rx="1" fill={color} />
      <rect x={c + 2} y={c + 2} width={c} height={c} rx="1" fill={color} />
    </svg>
  );
}
export function FolderGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 36 30" aria-hidden style={{ display: "block" }}>
      <path d="M1 4 C1 2.3 2.3 1 4 1 H12.5 L16 4.5 H32 C33.7 4.5 35 5.8 35 7.5 V26 C35 27.7 33.7 29 32 29 H4 C2.3 29 1 27.7 1 26 Z" fill="#E8A317" />
      <path d="M1 9.5 H35 V26 C35 27.7 33.7 29 32 29 H4 C2.3 29 1 27.7 1 26 Z" fill="#F7C548" />
    </svg>
  );
}
export function NotepadGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden style={{ display: "block" }}>
      <rect x="3" y="2.5" width="14" height="16" rx="2" fill="#2B6CB0" />
      <rect x="5.5" y="7" width="9" height="1.5" rx=".75" fill="#fff" />
      <rect x="5.5" y="10.5" width="9" height="1.5" rx=".75" fill="#fff" />
      <rect x="5.5" y="14" width="6" height="1.5" rx=".75" fill="#fff" />
    </svg>
  );
}
function FileGlyph({ size = 18, color = "#6B7A90", tag }: { size?: number; color?: string; tag?: string }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 20 24" aria-hidden style={{ display: "block" }}>
      <path d="M3 1.5 H12.5 L17 6 V22.5 H3 Z" fill="#fff" stroke="#9aa3b2" strokeWidth="1.2" />
      <path d="M12.5 1.5 V6 H17" fill="none" stroke="#9aa3b2" strokeWidth="1.2" />
      <rect x="1" y="12" width="13" height="7" rx="1.5" fill={color} />
      {tag && (
        <text x="7.5" y="17.6" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
          {tag}
        </text>
      )}
    </svg>
  );
}
function BinGlyph({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden style={{ display: "block" }}>
      <path d="M8 9 H26 L24 31 H10 Z" fill="#dfe8f5" stroke="#6f86a8" strokeWidth="1.4" />
      <rect x="6" y="6" width="22" height="3.5" rx="1.5" fill="#b9c9e2" stroke="#6f86a8" strokeWidth="1.2" />
      <path d="M13 13 L14 27 M17 13 V27 M21 13 L20 27" stroke="#6f86a8" strokeWidth="1.2" />
    </svg>
  );
}
function GlobeGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden style={{ display: "block" }}>
      <circle cx="10" cy="10" r="8" fill="#1A8F8A" />
      <path d="M2 10 H18 M10 2 C6.5 6 6.5 14 10 18 M10 2 C13.5 6 13.5 14 10 18" stroke="#fff" strokeWidth="1.2" fill="none" />
    </svg>
  );
}
function SearchGlyph({ size = 14, color = "#3b3b3b" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden style={{ display: "block" }}>
      <circle cx="6" cy="6" r="4.4" fill="none" stroke={color} strokeWidth="1.4" />
      <path d="M9.3 9.3 L13 13" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function TaskViewGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden style={{ display: "block" }}>
      <rect x="1.5" y="3" width="9" height="11" rx="1.5" fill="#2b2b2b" />
      <rect x="11.5" y="5" width="5" height="7" rx="1" fill="#8a8a8a" />
    </svg>
  );
}

/** Win11 caption buttons: minimise, maximise, close, drawn as the real ones are. */
function Captions({ w = 44, h = 32, dark = "#1b1b1b" }: { w?: number; h?: number; dark?: string }) {
  const cell: CSSProperties = { width: w, height: h, display: "grid", placeItems: "center" };
  return (
    <span style={{ display: "flex" }}>
      <span style={cell}>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M0 5.5 H10" stroke={dark} strokeWidth="1" />
        </svg>
      </span>
      <span style={cell}>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <rect x=".5" y=".5" width="9" height="9" rx="1.5" fill="none" stroke={dark} strokeWidth="1" />
        </svg>
      </span>
      <span style={cell}>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M0.5 0.5 L9.5 9.5 M9.5 0.5 L0.5 9.5" stroke={dark} strokeWidth="1" />
        </svg>
      </span>
    </span>
  );
}

const WALL = "radial-gradient(55% 75% at 64% 62%, #3d7fe6 0%, rgba(61,127,230,0) 62%), radial-gradient(45% 55% at 40% 48%, #b4cff7 0%, rgba(180,207,247,0) 70%), linear-gradient(160deg, #eef3fb 0%, #cfdff5 52%, #95b5e6 100%)";

/* ── 1. the mouse ──────────────────────────────────────────────────── */

const MOUSE_PARTS: FigPart[] = [
  { k: "left", n: 1, name: "Left button", what: "The one you'll use most. Press it once to click, twice quickly to double-click, and hold it down to drag.", at: [104, 92], side: "left", box: [78, 36, 67, 86] },
  { k: "right", n: 2, name: "Right button", what: "Opens a short menu of things you can do with whatever is under the pointer, like Copy or Rename.", at: [190, 96], side: "top", box: [145, 36, 67, 86] },
  { k: "wheel", n: 3, name: "Scroll wheel", what: "Roll it with your finger to move a page up and down.", at: [145, 64], side: "top", box: [137, 58, 16, 38] },
  { k: "pointer", n: 4, name: "The pointer", what: "The arrow on the screen. It moves as you slide the mouse on the desk.", at: [408, 132], side: "right", box: [398, 120, 28, 38] },
];

export function MouseFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of an ordinary computer mouse, and the pointer as it looks on a Windows 11 screen. Laptops have a touchpad instead, which works the same way." width={560} height={290} parts={MOUSE_PARTS} focus={focus} label="The mouse, with its parts numbered">
      <svg width="150" height="230" viewBox="0 0 150 230" aria-hidden style={abs(70, 30, 150, 230)}>
        <path d="M75 6 C 30 6 8 40 8 95 L 8 150 C 8 200 38 224 75 224 C 112 224 142 200 142 150 L 142 95 C 142 40 120 6 75 6 Z" fill="#ffffff" stroke="#8b94a5" strokeWidth="2" />
        <path d="M75 6 L 75 92 M 8 92 L 142 92" stroke="#8b94a5" strokeWidth="2" fill="none" />
        <rect x="67" y="28" width="16" height="38" rx="8" fill="#4b5563" />
        <path d="M75 224 C 75 240 75 250 90 262" stroke="#8b94a5" strokeWidth="2" fill="none" />
      </svg>
      <div style={abs(320, 80, 200, 130, { borderRadius: 8, background: WALL, border: "6px solid #1d2230", boxSizing: "border-box", overflow: "hidden" })}>
        <div style={abs(0, 102, 188, 16, { background: "rgba(243,246,251,.9)" })} />
        <svg width="26" height="34" viewBox="0 0 24 28" aria-hidden style={abs(76, 38, 26, 34)}>
          <path d="M3 2 L3 22 L8 17.4 L11.6 25 L15 23.5 L11.4 16 L18.5 16 Z" fill="#fff" stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </div>
    </Figure>
  );
}

/* ── 2. the keyboard (UK layout) ───────────────────────────────────── */

type K = { l: string; w?: number; part?: string; win?: boolean; bump?: boolean; second?: string };
const U = 40;
const KB_X = 10;
const KB_Y = 12;
const PAD = 12;
const ROWS: K[][] = [
  [{ l: "Esc", part: "esc" }, ...[..."1234567890"].map((l) => ({ l })), { l: "-" }, { l: "Backspace", w: 2.5, part: "backspace" }],
  [{ l: "Tab", w: 1.5, part: "tab" }, ...[..."QWERTYUIOP"].map((l) => ({ l })), { l: "[" }, { l: "]" }, { l: "#" }],
  [{ l: "Caps Lock", w: 1.75, part: "caps" }, ...[..."ASDFGHJKL"].map((l) => ({ l, bump: l === "F" || l === "J" })), { l: ";" }, { l: "@", second: "'", part: "at" }, { l: "Enter", w: 1.75, part: "enter" }],
  [{ l: "Shift", w: 2.25, part: "shift" }, ...[..."ZXCVBNM"].map((l) => ({ l })), { l: "," }, { l: "." }, { l: "/" }, { l: "Shift", w: 2.25 }],
  [{ l: "Ctrl", w: 1.5, part: "ctrl" }, { l: "", w: 1.25, win: true, part: "win" }, { l: "Alt", w: 1.25 }, { l: "", w: 7.25, part: "space" }, { l: "Alt Gr", w: 1.25 }, { l: "Fn", w: 1 }, { l: "Ctrl", w: 1.5 }],
];
const MAIN_W = 14.5 * U;
const CL_X = KB_X + PAD + MAIN_W + 14;

type Placed = { k: K; x: number; y: number; w: number; h: number };
function layoutKeys(): Placed[] {
  const out: Placed[] = [];
  ROWS.forEach((row, r) => {
    let x = KB_X + PAD;
    for (const k of row) {
      const w = (k.w ?? 1) * U;
      out.push({ k, x, y: KB_Y + PAD + r * U, w: w - 4, h: U - 4 });
      x += w;
    }
  });
  /* the cluster on the right: Delete, then the arrow keys */
  out.push({ k: { l: "Delete", w: 1.5, part: "delete" }, x: CL_X + U * 0.75, y: KB_Y + PAD + U, w: U * 1.5 - 4, h: U - 4 });
  out.push({ k: { l: "↑", part: "arrows" }, x: CL_X + U, y: KB_Y + PAD + 3 * U, w: U - 4, h: U - 4 });
  out.push({ k: { l: "←" }, x: CL_X, y: KB_Y + PAD + 4 * U, w: U - 4, h: U - 4 });
  out.push({ k: { l: "↓" }, x: CL_X + U, y: KB_Y + PAD + 4 * U, w: U - 4, h: U - 4 });
  out.push({ k: { l: "→" }, x: CL_X + 2 * U, y: KB_Y + PAD + 4 * U, w: U - 4, h: U - 4 });
  return out;
}
const KEYS = layoutKeys();
const keyOf = (part: string) => KEYS.find((p) => p.k.part === part)!;
const centre = (p: Placed): [number, number] => [p.x + p.w / 2, p.y + p.h / 2];
const boxOf = (p: Placed): [number, number, number, number] => [p.x, p.y, p.w, p.h];

const KB_INFO: Record<string, { n: number; name: string; what: string; side: FigPart["side"] }> = {
  esc: { n: 1, name: "Esc", what: "Cancels or closes: gets you out of a menu or a box you did not mean to open.", side: "top" },
  tab: { n: 2, name: "Tab", what: "Jumps to the next box on a form, so you do not need the mouse.", side: "left" },
  caps: { n: 3, name: "Caps Lock", what: "Makes every letter a capital until you press it again. If everything comes out in capitals, check it is off.", side: "left" },
  shift: { n: 4, name: "Shift", what: "Hold it down while you press a letter for one capital, or a symbol key for its top symbol.", side: "left" },
  ctrl: { n: 5, name: "Ctrl", what: "Hold it with another key for a shortcut: Ctrl and C copies, Ctrl and V pastes, Ctrl and Z undoes, Ctrl and S saves.", side: "bottom" },
  win: { n: 6, name: "Windows key", what: "Opens the Start menu, where every program lives.", side: "bottom" },
  space: { n: 7, name: "Space bar", what: "Puts a space between words. One press, one space.", side: "bottom" },
  enter: { n: 8, name: "Enter", what: "Starts a new line, or says \"yes, go\" to a box or a button.", side: "right" },
  backspace: { n: 9, name: "Backspace", what: "Deletes the letter to the LEFT of the flashing line.", side: "top" },
  delete: { n: 10, name: "Delete", what: "Deletes the letter to the RIGHT of the flashing line, or a selected file.", side: "top" },
  arrows: { n: 11, name: "Arrow keys", what: "Move the flashing line up, down, left and right without the mouse.", side: "bottom" },
  at: { n: 12, name: "The @ key", what: "On a UK keyboard, hold Shift and press this key for @. Every email address needs one.", side: "right" },
  home: { n: 13, name: "Home keys", what: "Rest your left fingers on A S D F and your right on J K L ;. The bumps on F and J let you find them without looking.", side: "top" },
};

const KB_PARTS: FigPart[] = Object.entries(KB_INFO).map(([k, v]) => {
  if (k === "home") {
    const a = KEYS.find((p) => p.k.l === "A")!;
    const semi = KEYS.find((p) => p.k.l === ";")!;
    const f = KEYS.find((p) => p.k.l === "F")!;
    return { k, ...v, at: centre(f), box: [a.x, a.y, semi.x + semi.w - a.x, a.h] };
  }
  const p = keyOf(k);
  /* Enter sits right of @: its line runs in along the gap under Enter, then up into @ */
  if (k === "at") {
    const part: FigPart = { k, ...v, at: centre(p), box: boxOf(p), route: "elbow", via: [[p.x + p.w / 2, p.y + p.h + 3]] };
    return part;
  }
  return { k, ...v, at: centre(p), box: boxOf(p) };
});

export function KeyboardPicture({ highlight }: { highlight?: string[] }) {
  return (
    <>
      <div style={abs(KB_X, KB_Y, MAIN_W + PAD * 2 + 14 + 3 * U, 5 * U + PAD * 2 - 4, { borderRadius: 14, background: "#e4e7ec", border: "1px solid #c3c8d1" })} />
      {KEYS.map((p, i) => {
        const lit = highlight && p.k.part && highlight.includes(p.k.part);
        return (
          <span key={i} style={abs(p.x, p.y, p.w, p.h, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 6, background: lit ? "#e5ecfb" : "#fff", border: `1px solid ${lit ? "#2457D6" : "#c3c8d1"}`, boxShadow: "0 2px 0 #b3b9c4", fontFamily: WIN, fontSize: p.k.l.length > 3 ? 11.5 : 14, fontWeight: 600, color: "#1b1b1b", lineHeight: 1 })}>
            {p.k.win ? <StartGlyph size={14} color="#1b1b1b" /> : p.k.second ? (
              <>
                <span style={{ fontSize: 12 }}>{p.k.l}</span>
                <span style={{ fontSize: 11, marginTop: 3 }}>{p.k.second}</span>
              </>
            ) : (
              p.k.l
            )}
            {p.k.bump && <span style={{ width: 9, height: 2, borderRadius: 1, background: "#6b7280", marginTop: 3 }} />}
          </span>
        );
      })}
    </>
  );
}

export function KeyboardFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of a UK keyboard, the kind sold with most Windows 11 computers. Yours may be laid out a little differently, and a laptop's keys are closer together." width={800} height={240} parts={KB_PARTS} focus={focus} label="A UK keyboard, with the keys that matter numbered">
      <KeyboardPicture />
    </Figure>
  );
}

/* ── 3. the Windows 11 desktop ─────────────────────────────────────── */

const DESK_PARTS: FigPart[] = [
  { k: "desktop", n: 1, name: "The desktop", what: "The screen behind everything. Windows open on top of it, and its icons sit at the top left.", at: [70, 250], side: "left", box: [8, 200, 150, 120] },
  { k: "window", n: 2, name: "A window", what: "Every program you open, like Notepad or File Explorer, opens in its own window.", at: [176, 190], side: "left", box: [170, 40, 350, 240] },
  { k: "titlebar", n: 3, name: "Title bar", what: "The top strip of a window. It says what is open. Drag it to move the window.", at: [270, 57], side: "top", box: [170, 40, 218, 32] },
  { k: "minimise", n: 4, name: "Minimise", what: "The line. Hides the window down to the taskbar. It is still open: click it on the taskbar to bring it back.", at: [410, 56], side: "top", box: [388, 40, 44, 32] },
  { k: "maximise", n: 5, name: "Maximise", what: "The square. Makes the window fill the screen. Press it again to shrink it back.", at: [454, 56], side: "top", box: [432, 40, 44, 32] },
  { k: "close", n: 6, name: "Close", what: "The X. Closes the window. If you have not saved, it asks first.", at: [498, 56], side: "top", box: [476, 40, 44, 32] },
  { k: "taskbar", n: 7, name: "Taskbar", what: "The strip along the bottom of the screen. It holds the Start button, search and every open program.", at: [110, 356], side: "left", box: [0, 332, 640, 48] },
  { k: "start", n: 8, name: "Start button", what: "The four squares. Opens the Start menu, where every program lives. The Windows key does the same.", at: [176, 356], side: "bottom", box: [160, 340, 32, 32] },
  { k: "apps", n: 9, name: "Open programs", what: "A button for each program. A small line under one means it is open; click it to bring its window to the front.", at: [464, 358], side: "bottom", box: [366, 340, 116, 34] },
];

export function DesktopPicture() {
  return (
    <>
      <div style={abs(0, 0, 640, 380, { borderRadius: 8, background: WALL, overflow: "hidden" })} />
      {[
        { y: 14, label: "Recycle Bin", icon: <BinGlyph /> },
        { y: 96, label: "Rotas", icon: <FolderGlyph size={34} /> },
      ].map((d) => (
        <div key={d.label} style={abs(12, d.y, 70, 74, { display: "flex", flexDirection: "column", alignItems: "center", gap: 5, fontFamily: WIN, fontSize: 12, color: "#fff", textShadow: "0 1px 2px rgba(0,0,0,.6)" })}>
          {d.icon}
          {d.label}
        </div>
      ))}
      <div style={abs(170, 40, 350, 240, { background: "#fff", borderRadius: 8, border: "1px solid #d4d7dd", boxShadow: "0 16px 40px -12px rgba(0,0,0,.35)", overflow: "hidden" })}>
        <div style={{ height: 32, display: "flex", alignItems: "center", background: "#f3f3f3" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 10, flex: 1, fontFamily: WIN, fontSize: 12.5, color: "#1b1b1b" }}>
            <NotepadGlyph size={16} /> Notes for Monday - Notepad
          </span>
          <Captions />
        </div>
        <div style={{ height: 26, display: "flex", alignItems: "center", gap: 16, padding: "0 12px", fontFamily: WIN, fontSize: 12.5, color: "#1b1b1b", borderBottom: "1px solid #ececec" }}>
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
        </div>
        <div style={{ padding: "10px 12px", fontFamily: "Consolas, 'Cascadia Mono', monospace", fontSize: 13, lineHeight: 1.6, color: "#1b1b1b", height: 162 }}>
          Ring Kent Bakery about the pallets.
          <br />
          Order 5520 arrives on Friday.
          <br />
          Timesheet by 4pm.
        </div>
        <div style={{ height: 20, display: "flex", alignItems: "center", gap: 18, padding: "0 12px", fontFamily: WIN, fontSize: 11, color: "#555", borderTop: "1px solid #ececec", background: "#fafafa" }}>
          <span>Ln 1, Col 1</span>
          <span>100%</span>
          <span>Windows (CRLF)</span>
          <span>UTF-8</span>
        </div>
      </div>
      <div style={abs(0, 332, 640, 48, { background: "rgba(243,245,250,0.93)", borderTop: "1px solid rgba(255,255,255,.8)", borderRadius: "0 0 8px 8px" })} />
      <span style={abs(160, 340, 32, 32, { display: "grid", placeItems: "center", borderRadius: 5 })}>
        <StartGlyph size={18} />
      </span>
      <span style={abs(200, 341, 120, 30, { display: "flex", alignItems: "center", gap: 8, padding: "0 12px", borderRadius: 999, background: "#fff", border: "1px solid #dadde3", fontFamily: WIN, fontSize: 12.5, color: "#444" })}>
        <SearchGlyph /> Search
      </span>
      <span style={abs(328, 340, 32, 32, { display: "grid", placeItems: "center" })}>
        <TaskViewGlyph />
      </span>
      <span style={abs(368, 340, 32, 32, { display: "grid", placeItems: "center" })}>
        <FolderGlyph size={20} />
      </span>
      <span style={abs(408, 340, 32, 32, { display: "grid", placeItems: "center" })}>
        <GlobeGlyph />
      </span>
      <span style={abs(448, 340, 32, 32, { display: "grid", placeItems: "center", borderRadius: 5, background: "rgba(255,255,255,.75)" })}>
        <NotepadGlyph />
      </span>
      <span style={abs(457, 372, 14, 3, { borderRadius: 2, background: "#0067C0" })} />
      <span style={abs(530, 344, 104, 28, { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, fontFamily: WIN, fontSize: 11, color: "#1b1b1b" })}>
        <svg width="34" height="12" viewBox="0 0 34 12" aria-hidden>
          <path d="M1 8 Q5 2 9 8" stroke="#1b1b1b" fill="none" strokeWidth="1.3" />
          <path d="M14 4 H16 L19 1.5 V10.5 L16 8 H14 Z" fill="#1b1b1b" />
          <rect x="24" y="3" width="9" height="6" rx="1" fill="none" stroke="#1b1b1b" strokeWidth="1.1" />
          <rect x="25.5" y="4.5" width="5" height="3" fill="#1b1b1b" />
        </svg>
        <span style={{ textAlign: "right", lineHeight: 1.25 }}>
          09:14
          <br />
          14/11/2026
        </span>
      </span>
    </>
  );
}

export function DesktopFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of a Windows 11 desktop, with Notepad open. Yours may have a different picture behind it and different icons." width={640} height={380} parts={DESK_PARTS} focus={focus} label="The Windows 11 desktop, with its parts numbered">
      <DesktopPicture />
    </Figure>
  );
}

/* ── 4. copy, paste and undo in Notepad ────────────────────────────── */

const EDIT_PARTS: FigPart[] = [
  { k: "selection", n: 1, name: "Selected text", what: "Highlighted in blue: drag across words with the left button held down. Whatever you do next happens to this.", at: [10, 109], side: "left", box: [11, 97, 88, 24] },
  { k: "menu", n: 2, name: "Right-click menu", what: "Press the right mouse button on the selection to open it.", at: [156, 274], side: "left", box: [152, 118, 190, 170] },
  { k: "undo", n: 3, name: "Undo", what: "Takes back your last change. The same as Ctrl and Z.", at: [336, 139], side: "right", box: [156, 124, 182, 30] },
  { k: "copy", n: 4, name: "Copy", what: "Keeps a copy of the selection, ready to paste. The original stays where it is.", at: [336, 207], side: "right", box: [156, 192, 182, 30] },
  { k: "paste", n: 5, name: "Paste", what: "Puts what you copied wherever the flashing line is.", at: [336, 237], side: "right", box: [156, 222, 182, 30] },
  { k: "keys", n: 6, name: "The shortcuts", what: "The same things from the keyboard, much quicker: hold Ctrl and press C, V or Z.", at: [475, 12], side: "top", box: [390, 10, 170, 110] },
];

function MenuRow({ y, label, keys, icon }: { y: number; label: string; keys?: string; icon?: ReactNode }) {
  return (
    <div style={abs(156, y, 182, 30, { display: "flex", alignItems: "center", gap: 10, padding: "0 10px", fontFamily: WIN, fontSize: 13, color: "#1b1b1b", borderRadius: 4 })}>
      <span style={{ width: 16, display: "grid", placeItems: "center" }}>{icon}</span>
      <span style={{ flex: 1 }}>{label}</span>
      {keys && <span style={{ color: "#5f6670", fontSize: 12 }}>{keys}</span>}
    </div>
  );
}

export function EditFigure({ focus }: { focus?: string[] }) {
  const mi = (d: string) => (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path d={d} stroke="#1b1b1b" strokeWidth="1.1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  return (
    <Figure caption="This is a copy of Notepad in Windows 11, with some words selected and the right-click menu open. The same menu appears in most programs." width={560} height={300} parts={EDIT_PARTS} focus={focus} label="Copy and paste in Notepad, with the parts numbered">
      <div style={abs(0, 10, 330, 280, { background: "#fff", borderRadius: 8, border: "1px solid #d4d7dd", boxShadow: "0 12px 30px -14px rgba(0,0,0,.3)", overflow: "hidden" })}>
        <div style={{ height: 32, display: "flex", alignItems: "center", background: "#f3f3f3" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 10, flex: 1, fontFamily: WIN, fontSize: 12.5 }}>
            <NotepadGlyph size={16} /> Kent Bakery - Notepad
          </span>
          <Captions w={38} />
        </div>
        <div style={{ height: 24, display: "flex", alignItems: "center", gap: 16, padding: "0 12px", fontFamily: WIN, fontSize: 12.5, borderBottom: "1px solid #ececec" }}>
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
        </div>
      </div>
      <div style={abs(12, 74, 316, 60, { fontFamily: WIN, fontSize: 16, lineHeight: "24px", color: "#1b1b1b", whiteSpace: "pre" })}>
        {"Hi Dave, the pallets for\n"}
        <span style={{ background: "#b9d6f7" }}>Order 5520</span>
        {" arrive on Friday."}
      </div>
      <div style={abs(152, 118, 190, 170, { background: "#fbfbfb", borderRadius: 8, border: "1px solid #d9d9d9", boxShadow: "0 10px 28px -8px rgba(0,0,0,.3)" })} />
      <MenuRow y={124} label="Undo" keys="Ctrl+Z" icon={mi("M3 6 H9 A3 3 0 0 1 9 12 H6 M3 6 L5.5 3.5 M3 6 L5.5 8.5")} />
      <div style={abs(162, 157, 170, 1, { background: "#e1e1e1" })} />
      <MenuRow y={162} label="Cut" keys="Ctrl+X" icon={mi("M4 2 L10 10 M10 2 L4 10 M4 10 A1.8 1.8 0 1 0 4 13 M10 10 A1.8 1.8 0 1 1 10 13")} />
      <MenuRow y={192} label="Copy" keys="Ctrl+C" icon={mi("M4.5 4.5 H11.5 V12.5 H4.5 Z M2.5 9.5 V1.5 H9")} />
      <MenuRow y={222} label="Paste" keys="Ctrl+V" icon={mi("M3 3 H11 V13 H3 Z M5 3 V1.5 H9 V3")} />
      <MenuRow y={252} label="Select all" keys="Ctrl+A" icon={mi("M2 2 H12 V12 H2 Z")} />
      <div style={abs(390, 10, 170, 110, { display: "grid", alignContent: "center", gap: 7, padding: "0 14px", background: "#fff", borderRadius: 10, border: "1px solid #d4d7dd", boxShadow: "0 10px 26px -14px rgba(0,0,0,.3)", fontFamily: WIN, fontSize: 14, color: "#1b1b1b" })}>
        {[
          ["C", "Copy"],
          ["V", "Paste"],
          ["Z", "Undo"],
        ].map(([k, w]) => (
          <span key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Cap>Ctrl</Cap>+<Cap>{k}</Cap>
            <span style={{ marginLeft: 6 }}>{w}</span>
          </span>
        ))}
      </div>
    </Figure>
  );
}

function Cap({ children }: { children: ReactNode }) {
  return <span style={{ display: "inline-grid", placeItems: "center", minWidth: 28, height: 24, padding: "0 6px", borderRadius: 5, border: "1px solid #c3c8d1", boxShadow: "0 2px 0 #b3b9c4", fontSize: 12, fontWeight: 700, background: "#fff" }}>{children}</span>;
}

/* ── 5. File Explorer ──────────────────────────────────────────────── */

const FILES_PARTS: FigPart[] = [
  { k: "places", n: 1, name: "Places", what: "The main places files are kept. Documents is where most of your work goes.", at: [60, 268], side: "left", box: [0, 124, 170, 232] },
  { k: "path", n: 2, name: "Where you are", what: "The folder you are in, and the folders it sits inside, from left to right. Click any of them to go back up.", at: [300, 104], side: "top", box: [138, 88, 362, 32] },
  { k: "search", n: 3, name: "Search", what: "Type part of a file's name to find it, without knowing which folder it is in.", at: [600, 104], side: "top", box: [508, 88, 184, 32] },
  { k: "folder", n: 4, name: "A folder", what: "The yellow picture. A folder holds files, and other folders. Double-click it to open it.", at: [200, 203], side: "left", box: [176, 189, 240, 28] },
  { k: "file", n: 5, name: "A file", what: "One piece of work: a letter, a timesheet, an invoice. Double-click it to open it in its program.", at: [200, 293], side: "left", box: [176, 279, 240, 28] },
  { k: "modified", n: 6, name: "Date modified", what: "When it was last saved. The newest is usually the one you want.", at: [520, 293], side: "right", box: [426, 279, 122, 28] },
];

const EXP_ROWS: { name: string; folder: boolean; date: string; type: string; size?: string; tag?: string; color?: string }[] = [
  { name: "Deliveries", folder: true, date: "10/11/2026 08:57", type: "File folder" },
  { name: "Invoices", folder: true, date: "12/11/2026 14:20", type: "File folder" },
  { name: "Timesheets", folder: true, date: "07/11/2026 16:02", type: "File folder" },
  { name: "Training", folder: true, date: "28/10/2026 16:40", type: "File folder" },
  { name: "Staff handbook.pdf", folder: false, date: "03/11/2026 09:15", type: "PDF document", size: "412 KB", tag: "PDF", color: "#C2362F" },
  { name: "Price list 2026.txt", folder: false, date: "21/10/2026 11:02", type: "Text document", size: "3 KB", tag: "TXT", color: "#5B6B82" },
];

export function ExplorerFigure({ focus }: { focus?: string[] }) {
  const nav = ["Home", "Gallery", "", "Desktop", "Downloads", "Documents", "Pictures", "Music", "Videos", "", "This PC"];
  return (
    <Figure caption="This is a copy of File Explorer in Windows 11, showing the Documents folder. The yellow folder on the taskbar opens it." width={700} height={380} parts={FILES_PARTS} focus={focus} label="File Explorer, with its parts numbered">
      <div style={abs(0, 0, 700, 380, { background: "#fff", borderRadius: 8, border: "1px solid #d4d7dd", boxShadow: "0 12px 30px -14px rgba(0,0,0,.3)", overflow: "hidden", fontFamily: WIN, fontSize: 12.5, color: "#1b1b1b" })}>
        <div style={{ height: 40, display: "flex", alignItems: "flex-end", background: "#eef1f6", paddingLeft: 8 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, height: 32, padding: "0 14px", background: "#fff", borderRadius: "8px 8px 0 0", minWidth: 170 }}>
            <FolderGlyph size={16} /> Documents
          </span>
          <span style={{ height: 32, display: "grid", placeItems: "center", width: 30, fontSize: 16 }}>+</span>
          <span style={{ flex: 1 }} />
          <span style={{ alignSelf: "flex-start" }}>
            <Captions w={40} h={32} />
          </span>
        </div>
        <div style={{ height: 44, display: "flex", alignItems: "center", gap: 18, padding: "0 14px", borderBottom: "1px solid #ececec" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <b style={{ fontSize: 16, color: "#0067C0" }}>+</b> New
          </span>
          <span style={{ color: "#6b6b6b" }}>Cut</span>
          <span style={{ color: "#6b6b6b" }}>Copy</span>
          <span style={{ color: "#6b6b6b" }}>Paste</span>
          <span style={{ color: "#6b6b6b" }}>Rename</span>
          <span style={{ color: "#6b6b6b" }}>Delete</span>
          <span>Sort</span>
          <span>View</span>
          <span>...</span>
        </div>
      </div>
      <div style={abs(10, 92, 120, 24, { display: "flex", alignItems: "center", gap: 14, fontSize: 15, color: "#5f6670", fontFamily: WIN })}>
        <span>{"←"}</span>
        <span>{"→"}</span>
        <span>{"↑"}</span>
        <span>{"↻"}</span>
      </div>
      <div style={abs(140, 90, 358, 28, { display: "flex", alignItems: "center", gap: 8, padding: "0 10px", border: "1px solid #dadde3", borderRadius: 6, fontFamily: WIN, fontSize: 12.5 })}>
        <FolderGlyph size={14} /> <span style={{ color: "#5f6670" }}>{">"}</span> This PC <span style={{ color: "#5f6670" }}>{">"}</span> Documents
      </div>
      <div style={abs(510, 90, 180, 28, { display: "flex", alignItems: "center", gap: 8, padding: "0 10px", border: "1px solid #dadde3", borderRadius: 6, fontFamily: WIN, fontSize: 12.5, color: "#5f6670" })}>
        Search Documents <span style={{ flex: 1 }} />
        <SearchGlyph />
      </div>
      <div style={abs(0, 124, 170, 232, { borderRight: "1px solid #ececec", padding: "6px 0", fontFamily: WIN, fontSize: 12.5 })}>
        {nav.map((n, i) =>
          n ? (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, height: 22, margin: "0 6px", padding: "0 10px", borderRadius: 4, background: n === "Documents" ? "#dbe8fa" : "transparent", fontWeight: n === "Documents" ? 600 : 400 }}>
              {n === "This PC" ? <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden><rect x="1" y="1" width="12" height="8" rx="1" fill="#5b8fd6" /><rect x="5" y="10" width="4" height="1.5" fill="#5b8fd6" /></svg> : <FolderGlyph size={14} />}
              {n}
            </div>
          ) : (
            <div key={i} style={{ height: 1, margin: "4px 12px", background: "#e6e6e6" }} />
          ),
        )}
      </div>
      <div style={abs(176, 128, 520, 24, { display: "grid", gridTemplateColumns: "250px 130px 100px 40px", alignItems: "center", fontFamily: WIN, fontSize: 12, color: "#5f6670", borderBottom: "1px solid #ececec" })}>
        <span style={{ paddingLeft: 8 }}>Name</span>
        <span>Date modified</span>
        <span>Type</span>
        <span>Size</span>
      </div>
      {EXP_ROWS.map((r, i) => (
        <div key={r.name} style={abs(176, 159 + i * 30, 520, 28, { display: "grid", gridTemplateColumns: "250px 130px 100px 40px", alignItems: "center", fontFamily: WIN, fontSize: 12.5 })}>
          <span style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 8 }}>
            {r.folder ? <FolderGlyph size={18} /> : <FileGlyph size={14} tag={r.tag} color={r.color} />}
            {r.name}
          </span>
          <span style={{ color: "#5f6670" }}>{r.date}</span>
          <span style={{ color: "#5f6670" }}>{r.type}</span>
          <span style={{ color: "#5f6670" }}>{r.size ?? ""}</span>
        </div>
      ))}
      <div style={abs(0, 356, 700, 24, { display: "flex", alignItems: "center", padding: "0 12px", borderTop: "1px solid #ececec", fontFamily: WIN, fontSize: 11.5, color: "#5f6670" })}>{EXP_ROWS.length} items</div>
    </Figure>
  );
}

/* ── 6. the Save As box ────────────────────────────────────────────── */

const SAVE_PARTS: FigPart[] = [
  { k: "where", n: 1, name: "Where it will go", what: "The folder the file will be saved in. Check it says the folder you want before you press Save.", at: [290, 56], side: "top", box: [120, 42, 330, 28] },
  { k: "folders", n: 2, name: "Folders", what: "Click a place on the left, then double-click folders on the right to get to the one you want.", at: [60, 160], side: "left", box: [0, 76, 160, 194] },
  { k: "name", n: 3, name: "File name", what: "Click in the box, delete the name the computer made up, and type a clear one: what it is, and when.", at: [440, 295], side: "right", box: [110, 282, 410, 26] },
  { k: "save", n: 4, name: "Save", what: "Saves the file, with that name, in that folder.", at: [485, 367], side: "bottom", box: [440, 352, 90, 30] },
];

export function SaveAsFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of the Save As box in Windows 11, as Notepad shows it. Word, Excel and most other programs use one just like it." width={640} height={392} parts={SAVE_PARTS} focus={focus} label="The Save As box, with its parts numbered">
      <div style={abs(0, 0, 640, 392, { background: "#fff", borderRadius: 8, border: "1px solid #d4d7dd", boxShadow: "0 12px 30px -14px rgba(0,0,0,.3)", overflow: "hidden", fontFamily: WIN, fontSize: 12.5, color: "#1b1b1b" })}>
        <div style={{ height: 36, display: "flex", alignItems: "center", padding: "0 0 0 12px", background: "#f3f3f3" }}>
          <span style={{ flex: 1 }}>Save As</span>
          <span style={{ width: 44, display: "grid", placeItems: "center" }}>
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
              <path d="M.5 .5 L9.5 9.5 M9.5 .5 L.5 9.5" stroke="#1b1b1b" strokeWidth="1" />
            </svg>
          </span>
        </div>
      </div>
      <div style={abs(12, 46, 100, 22, { display: "flex", gap: 14, fontSize: 15, color: "#5f6670", fontFamily: WIN })}>
        <span>{"←"}</span>
        <span>{"→"}</span>
        <span>{"↑"}</span>
      </div>
      <div style={abs(120, 42, 330, 28, { display: "flex", alignItems: "center", gap: 7, padding: "0 10px", border: "1px solid #dadde3", borderRadius: 6, fontFamily: WIN, fontSize: 12.5 })}>
        <FolderGlyph size={14} /> This PC <span style={{ color: "#5f6670" }}>{">"}</span> Documents <span style={{ color: "#5f6670" }}>{">"}</span> Timesheets
      </div>
      <div style={abs(460, 42, 170, 28, { display: "flex", alignItems: "center", padding: "0 10px", border: "1px solid #dadde3", borderRadius: 6, fontFamily: WIN, fontSize: 12.5, color: "#5f6670" })}>
        Search Timesheets
      </div>
      <div style={abs(0, 76, 160, 194, { borderRight: "1px solid #ececec", borderTop: "1px solid #ececec", padding: "6px 0", fontFamily: WIN, fontSize: 12.5 })}>
        {["Home", "Desktop", "Downloads", "Documents", "Pictures", "This PC"].map((n) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 8, height: 24, margin: "0 6px", padding: "0 10px", borderRadius: 4, background: n === "Documents" ? "#dbe8fa" : "transparent" }}>
            <FolderGlyph size={14} /> {n}
          </div>
        ))}
      </div>
      <div style={abs(168, 80, 460, 22, { display: "grid", gridTemplateColumns: "250px 150px", fontFamily: WIN, fontSize: 12, color: "#5f6670", alignItems: "center", borderBottom: "1px solid #ececec" })}>
        <span>Name</span>
        <span>Date modified</span>
      </div>
      {["Timesheet 07-11-2026.txt", "Timesheet 31-10-2026.txt"].map((n, i) => (
        <div key={n} style={abs(168, 106 + i * 28, 460, 26, { display: "grid", gridTemplateColumns: "250px 150px", alignItems: "center", fontFamily: WIN, fontSize: 12.5 })}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <FileGlyph size={12} tag="TXT" color="#5B6B82" /> {n}
          </span>
          <span style={{ color: "#5f6670" }}>{i === 0 ? "07/11/2026 16:02" : "31/10/2026 15:48"}</span>
        </div>
      ))}
      <div style={abs(0, 270, 640, 122, { background: "#f7f7f7", borderTop: "1px solid #e6e6e6" })} />
      <span style={abs(20, 286, 90, 20, { fontFamily: WIN, fontSize: 12.5 })}>File name:</span>
      <span style={abs(110, 282, 410, 26, { display: "flex", alignItems: "center", padding: "0 8px", background: "#fff", border: "1px solid #8a8a8a", borderBottom: "2px solid #0067C0", borderRadius: 4, fontFamily: WIN, fontSize: 13 })}>Timesheet 14-11-2026</span>
      <span style={abs(20, 320, 90, 20, { fontFamily: WIN, fontSize: 12.5 })}>Save as type:</span>
      <span style={abs(110, 316, 410, 26, { display: "flex", alignItems: "center", padding: "0 8px", background: "#fff", border: "1px solid #d0d0d0", borderRadius: 4, fontFamily: WIN, fontSize: 13 })}>Text documents (*.txt)</span>
      <span style={abs(440, 352, 90, 30, { display: "grid", placeItems: "center", background: "#0067C0", color: "#fff", borderRadius: 4, fontFamily: WIN, fontSize: 13 })}>Save</span>
      <span style={abs(540, 352, 90, 30, { display: "grid", placeItems: "center", background: "#fff", border: "1px solid #d0d0d0", borderRadius: 4, fontFamily: WIN, fontSize: 13 })}>Cancel</span>
    </Figure>
  );
}

/* ── spot-the-part pictures for the quick checks ───────────────────── */

type SpotProps = { pick: (id: string) => void; marks: Record<string, "right" | "wrong"> };

export function CaptionSpot({ pick, marks }: SpotProps) {
  const btn = (id: string, label: string, path: ReactNode) => (
    <button key={id} type="button" className="dr2-spotbtn" data-mark={marks[id]} aria-label={label} onClick={() => pick(id)} style={{ width: 64, height: 48, display: "grid", placeItems: "center" }}>
      <svg width="16" height="16" viewBox="0 0 10 10" aria-hidden>
        {path}
      </svg>
    </button>
  );
  return (
    <div style={{ width: "min(100%, 460px)", borderRadius: 8, border: "1px solid #d4d7dd", background: "#fff", boxShadow: "0 10px 26px -14px rgba(0,0,0,.3)", overflow: "hidden", fontFamily: WIN }}>
      <div style={{ display: "flex", alignItems: "center", background: "#f3f3f3", minHeight: 52 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 12, flex: 1, fontSize: 14, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden" }}>
          <FolderGlyph size={16} /> Documents
        </span>
        {btn("min", "the line", <path d="M0 5.5 H10" stroke="#1b1b1b" strokeWidth="1" />)}
        {btn("max", "the square", <rect x=".5" y=".5" width="9" height="9" rx="1.5" fill="none" stroke="#1b1b1b" strokeWidth="1" />)}
        {btn("close", "the X", <path d="M.5 .5 L9.5 9.5 M9.5 .5 L.5 9.5" stroke="#1b1b1b" strokeWidth="1" />)}
      </div>
      <div style={{ height: 90, background: "#fafafa" }} />
    </div>
  );
}

export function MouseSpot({ pick, marks }: SpotProps) {
  return (
    <div style={{ position: "relative", width: 170, height: 250 }}>
      <svg width="170" height="250" viewBox="0 0 150 230" aria-hidden style={{ position: "absolute", inset: 0 }}>
        <path d="M75 6 C 30 6 8 40 8 95 L 8 150 C 8 200 38 224 75 224 C 112 224 142 200 142 150 L 142 95 C 142 40 120 6 75 6 Z" fill="#fff" stroke="#8b94a5" strokeWidth="2" />
        <path d="M75 6 L 75 92 M 8 92 L 142 92" stroke="#8b94a5" strokeWidth="2" fill="none" />
        <rect x="67" y="28" width="16" height="38" rx="8" fill="#4b5563" />
      </svg>
      <button type="button" className="dr2-spotbtn" data-mark={marks.left} aria-label="the left button" onClick={() => pick("left")} style={{ position: "absolute", left: 10, top: 8, width: 64, height: 92 }} />
      <button type="button" className="dr2-spotbtn" data-mark={marks.wheel} aria-label="the wheel" onClick={() => pick("wheel")} style={{ position: "absolute", left: 72, top: 26, width: 26, height: 52 }} />
      <button type="button" className="dr2-spotbtn" data-mark={marks.right} aria-label="the right button" onClick={() => pick("right")} style={{ position: "absolute", left: 96, top: 8, width: 64, height: 92 }} />
    </div>
  );
}

export function KeysSpot({ pick, marks }: SpotProps) {
  const keys: { id: string; label: string; w: number }[] = [
    { id: "tab", label: "Tab", w: 70 },
    { id: "shift", label: "Shift", w: 90 },
    { id: "enter", label: "Enter", w: 80 },
    { id: "backspace", label: "Backspace", w: 110 },
    { id: "delete", label: "Delete", w: 80 },
  ];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", padding: 14, borderRadius: 14, background: "#e4e7ec", border: "1px solid #c3c8d1", maxWidth: "100%" }}>
      {keys.map((k) => (
        <button key={k.id} type="button" className="dr2-spotbtn" data-mark={marks[k.id]} onClick={() => pick(k.id)} style={{ minWidth: k.w, height: 50, padding: "0 12px", background: "#fff", border: "1px solid #c3c8d1", boxShadow: "0 2px 0 #b3b9c4", fontFamily: WIN, fontSize: 15, fontWeight: 600, color: "#1b1b1b" }}>
          {k.label}
        </button>
      ))}
    </div>
  );
}
