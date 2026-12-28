"use client";

/* The worksheet: column and row headings, the cells (drawn only where the
 * window shows them), the selection with its fill handle, marching ants,
 * coloured formula references, the cell editor with its function list,
 * filter buttons, charts and the scroll bar. Pointer and wheel handling
 * lives here; every change goes through the controller. */

import { memo, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { useSim } from "../ctx";
import type { MenuItem } from "../types";
import { MAX_COLS, MAX_ROWS, addr, colName, inRange, isSingle, norm, rangeText, type Pos, type Range } from "./addr";
import { FUNCTIONS, argumentAt, formulaRefs, tokenize, textToNumber } from "./formula";
import { hit, layout, rectOf, rowToShow, sheetOffset, toScreen, type Layout } from "./geometry";
import { ChartView } from "./ChartView";
import { XI } from "./xlIcons";
import { generalNumber, isErr, type Scalar } from "./values";
import { CF_LOOKS, TABLE_STYLES, alignOf, cfFor, chartData, compute, displayText, effectiveFmt, formulaBarText, usedSize, valueOf, type Cell, type Computed, type Workbook } from "./workbook";
import type { ExcelState, XlSel } from "./state";

export const REF_COLOURS = ["#2A6FDB", "#D83B01", "#8A3FB8", "#0E7A0D", "#B07A00", "#0099BC", "#C239B3", "#6B6B6B"];
const HEAD_H = 22;
const SCROLL_W = 15;

/* ---------- text measuring ---------- */

let mctx: CanvasRenderingContext2D | null = null;
const mcache = new Map<string, number>();
export function measure(text: string, font: string): number {
  if (typeof document === "undefined") return text.length * 7;
  const key = `${font}|${text}`;
  const hitv = mcache.get(key);
  if (hitv !== undefined) return hitv;
  mctx ??= document.createElement("canvas").getContext("2d");
  if (!mctx) return text.length * 7;
  mctx.font = font;
  const w = mctx.measureText(text).width;
  if (mcache.size > 5000) mcache.clear();
  mcache.set(key, w);
  return w;
}

export const FONT_STACK = '"Aptos Narrow", "Aptos", Calibri, "Segoe UI", system-ui, sans-serif';
/** Cell font size in design pixels: 11 pt shows as 13.5 px at 100%. */
export const fontPx = (pt: number | undefined, z: number) => (pt ?? 11) * 1.227 * z;
export function cellFont(c: Cell | undefined, z: number) {
  const s = c?.s;
  const fam = s?.font ? `"${s.font}", ${FONT_STACK}` : FONT_STACK;
  return `${s?.i ? "italic " : ""}${s?.b ? "700 " : "400 "}${fontPx(s?.size, z).toFixed(2)}px ${fam}`;
}

/** Text that fits a column: General numbers lose decimals, other numbers become #####. */
function fitText(v: Scalar, text: string, fmtType: string | undefined, width: number, font: string): string {
  if (typeof v !== "number") return text;
  const room = width - 5;
  if (measure(text, font) <= room) return text;
  if (!fmtType || fmtType === "general") {
    // General drops decimal places to fit; whole numbers that cannot fit show #.
    const intLen = String(Math.trunc(Math.abs(v))).length + (v < 0 ? 1 : 0);
    for (let n = text.length - 1; n >= intLen; n--) {
      const t = generalNumber(v, n);
      if (measure(t, font) <= room) return t;
    }
  }
  const hashW = measure("#", font) || 7;
  return "#".repeat(Math.max(1, Math.floor(room / hashW)));
}

/* ---------- the cells (memoised: they only change with the data or the view) ---------- */

interface CellsProps {
  wb: Workbook;
  si: number;
  comp: Computed;
  L: Layout;
  lkey: string;
  gridlines: boolean;
  formulas: boolean;
}

const CellsLayer = memo(
  function CellsLayer({ wb, si, comp, L, gridlines, formulas }: CellsProps) {
    const sh = wb.sheets[si];
    const z = L.zoom;
    const bg: React.ReactNode[] = [];
    const fg: React.ReactNode[] = [];
    const mergeAt = new Map<string, Range>();
    const covered = new Set<string>();
    for (const m of sh.merges) {
      mergeAt.set(addr(m.r0, m.c0), m);
      for (let r = m.r0; r <= m.r1; r++) for (let c = m.c0; c <= m.c1; c++) if (r !== m.r0 || c !== m.c0) covered.add(addr(r, c));
    }
    const table = (r: number, c: number) => sh.tables.find((t) => inRange(t.range, r, c));
    for (const rs of L.rows) {
      if (rs.size <= 0) continue;
      const r = rs.i;
      // Which right edges a spilled text runs across (their gridline is hidden).
      const spillOver = new Set<number>();
      const rowBg: { key: string; c: number; style: React.CSSProperties; line: string; inner: React.ReactNode }[] = [];
      for (let k = 0; k < L.cols.length; k++) {
        const cs = L.cols[k];
        if (cs.size <= 0) continue;
        const c = cs.i;
        const key = addr(r, c);
        if (covered.has(key)) continue;
        const cell = sh.cells[key];
        const m = mergeAt.get(key);
        const rect = m ? rectOf(L, m) : { x: cs.at, y: rs.at, w: cs.size, h: rs.size };
        if (!rect) continue;
        const t = table(r, c);
        const cf = cell || sh.cf.length ? cfFor(wb, comp, si, r, c) : undefined;
        let fill = cf?.fill ?? cell?.s?.fill;
        let color = cf?.color ?? cell?.s?.color;
        let bold = cell?.s?.b;
        if (t && !cell?.s?.fill && !cf?.fill) {
          const ts = TABLE_STYLES[t.style] ?? TABLE_STYLES["Blue, Table Style Medium 2"];
          if (r === t.range.r0) {
            fill = ts.head;
            color = cell?.s?.color ?? ts.headText;
            bold = true;
          } else if ((r - t.range.r0) % 2 === 1) fill = ts.band;
        }
        const s = cell?.s;
        const style: React.CSSProperties = { left: rect.x, top: rect.y, width: rect.w, height: rect.h };
        if (fill) style.background = fill;
        const line = gridlines && !fill ? "var(--xl-grid)" : "transparent";
        style.borderBottom = `1px solid ${line}`;
        const bw = (b?: string) => (b === "thick" ? 3 : b === "medium" ? 2 : b === "double" ? 3 : 1);
        const bs = (b?: string) => (b === "double" ? "double" : "solid");
        const hasB = s && (s.bt || s.bb || s.bl || s.br || cf?.border);
        rowBg.push({
          key,
          c,
          style,
          line,
          inner: hasB && (
              <div
                className="xl-b"
                style={{
                  borderTop: s?.bt ? `${bw(s.bt)}px ${bs(s.bt)} #000` : cf?.border ? `1px solid ${cf.border}` : undefined,
                  borderBottom: s?.bb ? `${bw(s.bb)}px ${bs(s.bb)} #000` : cf?.border ? `1px solid ${cf.border}` : undefined,
                  borderLeft: s?.bl ? `${bw(s.bl)}px ${bs(s.bl)} #000` : cf?.border ? `1px solid ${cf.border}` : undefined,
                  borderRight: s?.br ? `${bw(s.br)}px ${bs(s.br)} #000` : cf?.border ? `1px solid ${cf.border}` : undefined,
                }}
              />
            ),
        });
        if (!cell || (cell.v === undefined && cell.f === undefined)) continue;
        const v = valueOf(wb, comp, si, r, c);
        const fmt = effectiveFmt(wb, si, r, c);
        const font = cellFont(bold !== s?.b ? { ...cell, s: { ...s, b: bold } } : cell, z);
        let text = formulas && cell.f ? cell.f : displayText(wb, comp, si, r, c);
        if (!text) continue;
        let align = formulas && cell.f ? "left" : alignOf(wb, comp, si, r, c);
        let w = rect.w;
        const wrap = !!s?.wrap;
        if (!formulas) text = fitText(v, text, fmt?.type, rect.w, font);
        if (typeof v === "number" && fmt?.type === "accounting" && !text.startsWith("#")) align = "right";
        // Text runs on into empty cells to the right, as in Excel.
        if (!wrap && !m && typeof v === "string" && align === "left") {
          const need = measure(text, font) + 6;
          let j = k + 1;
          while (w < need && j < L.cols.length) {
            const nc = L.cols[j];
            const nkey = addr(r, nc.i);
            const ncell = sh.cells[nkey];
            if ((ncell && (ncell.f !== undefined || (ncell.v !== undefined && ncell.v !== null && ncell.v !== ""))) || covered.has(nkey) || mergeAt.has(nkey)) break;
            spillOver.add(L.cols[j - 1].i);
            w += nc.size;
            j++;
          }
        }
        const flag = isErr(v) || (typeof v === "string" && (s?.quote || /^\d+$/.test(v)) && textToNumber(v) !== null);
        const accounting = typeof v === "number" && fmt?.type === "accounting" && !text.startsWith("#") && fmt.symbol !== "";
        const vAlign = s?.v === "top" ? "flex-start" : s?.v === "middle" ? "center" : "flex-end";
        fg.push(
          <div
            key={`t${key}`}
            className="xl-t"
            data-wrap={wrap || undefined}
            style={{
              left: rect.x,
              top: rect.y,
              width: w,
              height: rect.h,
              font,
              color: color ?? (isErr(v) ? "#000" : undefined),
              textDecoration: [s?.u ? "underline" : "", s?.strike ? "line-through" : ""].join(" ").trim() || undefined,
              justifyContent: align === "right" ? "flex-end" : align === "center" ? "center" : "flex-start",
              alignItems: vAlign,
              textAlign: align,
              padding: `0 ${Math.round(3 * z)}px ${Math.round(2 * z)}px ${Math.round(3 * z + (s?.indent ?? 0) * 9 * z)}px`,
            }}
          >
            {accounting ? (
              <>
                <span className="xl-acc">£</span>
                <span>{text.replace(/^-?£\s?/, text.startsWith("-") ? "-" : "")}</span>
              </>
            ) : (
              text
            )}
            {flag && !formulas && <i className="xl-tri" />}
          </div>,
        );
      }
      for (const b of rowBg)
        bg.push(
          <div key={b.key} className="xl-c" style={{ ...b.style, borderRight: `1px solid ${spillOver.has(b.c) ? "transparent" : b.line}` }}>
            {b.inner}
          </div>,
        );
    }
    return (
      <>
        {bg}
        {fg}
      </>
    );
  },
  (a, b) => a.wb === b.wb && a.si === b.si && a.comp === b.comp && a.lkey === b.lkey && a.gridlines === b.gridlines && a.formulas === b.formulas,
);

/* ---------- the grid ---------- */

export function Grid({ id, x }: { id: string; x: ExcelState }) {
  const { ctl, s, scale, toDesign } = useSim();
  const xl = ctl.excel;
  const box = useRef<HTMLDivElement>(null);
  const cellsRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 900, h: 400 });
  const [fillPrev, setFillPrev] = useState<Range | null>(null);
  const [sizing, setSizing] = useState<{ axis: "row" | "col"; i: number; px: number } | null>(null);
  const [chartDrag, setChartDrag] = useState<{ id: string; x: number; y: number; w: number; h: number } | null>(null);
  /* A chart title being typed over, in place. */
  const [titleEdit, setTitleEdit] = useState<{ id: string; value: string } | null>(null);
  const endTitle = (keep: boolean) => {
    const t = titleEdit;
    setTitleEdit(null);
    if (!t || !keep) return;
    const ch = sh.charts.find((c) => c.id === t.id);
    if (ch && t.value !== ch.title) xl.updateChart(id, t.id, { title: t.value.trim() }, "title");
  };
  const sh = x.wb.sheets[x.wb.active];
  const si = x.wb.active;
  const sel: XlSel = x.sel[sh.id] ?? { ranges: [{ r0: 0, c0: 0, r1: 0, c1: 0 }], active: { r: 0, c: 0 }, anchor: { r: 0, c: 0 } };
  const fr = sh.freeze?.rows ?? 0;
  const fc = sh.freeze?.cols ?? 0;
  const sc = x.scroll[sh.id] ?? { top: fr, left: fc };
  const z = x.zoom / 100;
  const headH = x.view.headings ? Math.round(HEAD_H * z) : 0;
  const lastRow = Math.max(usedSize(sh).rows, sc.top + 40);
  const headW = x.view.headings ? Math.round(Math.max(34, 10 + String(lastRow).length * 8) * z) : 0;
  const areaW = Math.max(40, size.w - headW - SCROLL_W);
  const areaH = Math.max(40, size.h - headH);
  const L = layout(sh, sc.top, sc.left, areaW, areaH, x.zoom);
  const lkey = `${sh.id}:${sc.top}:${sc.left}:${areaW}:${areaH}:${x.zoom}:${L.cols.length}:${L.rows.length}`;
  const today = xl.today();
  const comp = compute(x.wb, today);
  const editing = x.edit;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const m = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Keep the active cell (or a found / named cell) in view. */
  useLayoutEffect(() => {
    const req = xl.takeReveal(id);
    if (!req) return;
    const p = req.p;
    let top = sc.top;
    let left = sc.left;
    const fitRows = (from: number) => {
      let h = L.frozenH;
      let r = from;
      while (r < MAX_ROWS && h + Math.round((sh.hiddenRows.includes(r) ? 0 : (sh.rowH[r] ?? 22)) * z) <= areaH) {
        h += Math.round((sh.rowH[r] ?? 22) * z);
        r++;
      }
      return r - 1;
    };
    const fitCols = (from: number) => {
      let w = L.frozenW;
      let c = from;
      while (c < MAX_COLS && w + Math.round((sh.colW[c] ?? 76) * z) <= areaW) {
        w += Math.round((sh.colW[c] ?? 76) * z);
        c++;
      }
      return c - 1;
    };
    if (req.home) {
      top = fr;
      left = fc;
    }
    if (p.r >= fr) {
      if (p.r < top) top = p.r;
      else if (p.r > fitRows(top)) {
        while (top < p.r && p.r > fitRows(top)) top++;
      }
    }
    if (p.c >= fc) {
      if (p.c < left) left = p.c;
      else if (p.c > fitCols(left)) {
        while (left < p.c && p.c > fitCols(left)) left++;
      }
    }
    if (top !== sc.top || left !== sc.left) xl.setScroll(id, top, left);
  });

  const pt = (e: { clientX: number; clientY: number }) => {
    const r = cellsRef.current?.getBoundingClientRect();
    const k = scale() || 1;
    return r ? { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k } : { x: 0, y: 0 };
  };
  const cellAt = (p: { x: number; y: number }): Pos => ({ r: Math.max(0, Math.min(MAX_ROWS - 1, hit(L.rows, p.y))), c: Math.max(0, Math.min(MAX_COLS - 1, hit(L.cols, p.x))) });

  /* Drag with the mouse, scrolling when the pointer leaves the edge. */
  const track = (e: RPointerEvent, onMove: (p: { x: number; y: number }) => void, onUp: (p: { x: number; y: number }) => void) => {
    let last = { x: 0, y: 0 };
    let timer: ReturnType<typeof setInterval> | null = null;
    const edgeScroll = () => {
      const cur = ctl.get().apps[id];
      if (!cur || cur.kind !== "excel") return;
      const s0 = cur.scroll[sh.id] ?? { top: fr, left: fc };
      let { top, left } = s0;
      if (last.y > areaH) top++;
      else if (last.y < L.frozenH && top > fr) top--;
      if (last.x > areaW) left++;
      else if (last.x < L.frozenW && left > fc) left--;
      if (top !== s0.top || left !== s0.left) {
        xl.setScroll(id, top, left);
        onMove(last);
      }
    };
    const move = (ev: PointerEvent) => {
      last = pt(ev);
      onMove(last);
      const out = last.y > areaH || last.x > areaW || (last.y < L.frozenH && sc.top > fr) || (last.x < L.frozenW && sc.left > fc);
      if (out && !timer) timer = setInterval(edgeScroll, 60);
      if (!out && timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (timer) clearInterval(timer);
      onUp(pt(ev));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    void e;
  };

  /* ----- cells: click, drag, double-click, right-click ----- */

  const onCellsDown = (e: RPointerEvent) => {
    if (e.button === 2) return;
    if (e.button !== 0) return;
    const p0 = pt(e);
    const at = cellAt(p0);
    xl.closeFilterMenu(id);
    const ed = ctl.get().apps[id] as ExcelState;
    // While a formula is typed, clicking picks a reference.
    if (ed.edit && ed.edit.text.startsWith("=") && (ed.edit.point || xl.canPoint(ed.edit.text, ed.edit.caret))) {
      e.preventDefault();
      if (e.shiftKey && ed.edit.point) xl.point(id, norm(ed.edit.point.anchor, at), ed.edit.point.anchor, si);
      else xl.point(id, norm(at), at, si);
      const anchor = e.shiftKey && ed.edit.point ? ed.edit.point.anchor : at;
      track(e, (p) => xl.point(id, norm(anchor, cellAt(p)), anchor, si), () => undefined);
      return;
    }
    if (ed.edit) {
      if (!xl.commit(id, "none")) return;
    }
    if (e.shiftKey) xl.select(id, at, "extend");
    else if (e.ctrlKey || e.metaKey) xl.select(id, at, "add", null);
    else xl.select(id, at, "single", null);
    const startedPainter = !!ed.painter;
    track(
      e,
      (p) => xl.dragTo(id, cellAt(p)),
      () => {
        if (!startedPainter || ctl.get().apps[id]) xl.dragEnd(id);
      },
    );
  };
  const onCellsDouble = (e: React.MouseEvent) => {
    const at = cellAt(pt(e));
    const ed = ctl.get().apps[id] as ExcelState;
    if (ed.edit) return;
    const chartHit = (e.target as HTMLElement).closest("[data-chart]");
    if (chartHit) return;
    xl.select(id, at, "single", null);
    xl.startEdit(id, "edit");
  };
  const menuItems = (kind: "cell" | "col" | "row"): MenuItem[] => {
    const clip = s.clip;
    const canPaste = clip?.kind === "text";
    const pasteSub: MenuItem[] = [
      { id: "p.all", label: "Paste", shortcut: "Ctrl+V", disabled: !canPaste, run: () => xl.paste(id, "all") },
      { id: "p.values", label: "Values", disabled: !canPaste, run: () => xl.paste(id, "values") },
      { id: "p.formulas", label: "Formulas", disabled: !canPaste, run: () => xl.paste(id, "formulas") },
      { id: "p.formats", label: "Formatting", disabled: !canPaste, run: () => xl.paste(id, "formats") },
      { id: "p.transpose", label: "Transpose", disabled: !canPaste, run: () => xl.paste(id, "transpose") },
      { id: "p.widths", label: "Keep Source Column Widths", disabled: !canPaste, run: () => xl.paste(id, "widths") },
    ];
    const head: MenuItem[] = [
      { id: "cut", label: "Cut", icon: "cut", shortcut: "Ctrl+X", run: () => xl.copy(id, true) },
      { id: "copy", label: "Copy", icon: "copy", shortcut: "Ctrl+C", run: () => xl.copy(id) },
      { id: "pasteOpts", label: "Paste Options:", icon: "paste", submenu: pasteSub },
      { id: "pasteSpecial", label: "Paste Special...", submenu: pasteSub },
      { id: "s1", sep: true },
    ];
    if (kind === "col" || kind === "row") {
      return [
        ...head,
        { id: "insert", label: "Insert", run: () => xl.insert(id, kind) },
        { id: "delete", label: "Delete", run: () => xl.remove(id, kind) },
        { id: "clear", label: "Clear Contents", run: () => xl.clearContents(id) },
        { id: "s2", sep: true },
        { id: "format", label: "Format Cells...", run: () => ctl.info("formatCells") },
        { id: "size", label: kind === "col" ? "Column Width..." : "Row Height...", run: () => xl.setDialog(id, { kind: "size", axis: kind, value: String(kind === "col" ? sh.colW[sel.active.c] ?? 76 : sh.rowH[sel.active.r] ?? 22) }) },
        { id: "hide", label: "Hide", run: () => xl.hide(id, kind, true) },
        { id: "unhide", label: "Unhide", run: () => xl.hide(id, kind, false) },
      ];
    }
    return [
      ...head,
      { id: "insert", label: "Insert...", run: () => xl.insertOrAsk(id, "insert") },
      { id: "delete", label: "Delete...", run: () => xl.insertOrAsk(id, "delete") },
      { id: "clear", label: "Clear Contents", run: () => xl.clearContents(id) },
      { id: "s2", sep: true },
      { id: "quick", label: "Quick Analysis", run: () => xl.message(id, "Quick Analysis", "Quick Analysis offers charts, totals and colour rules for the cells you selected, in one click. This practice copy does each of these from the Home and Insert tabs.", undefined, "info") },
      {
        id: "filter",
        label: "Filter",
        submenu: [
          { id: "f.value", label: "Filter by Selected Cell's Value", run: () => filterBySelected() },
          { id: "f.clear", label: "Clear Filter", disabled: !sh.filter, run: () => xl.clearFilters(id) },
        ],
      },
      {
        id: "sort",
        label: "Sort",
        submenu: [
          { id: "s.az", label: "Sort A to Z", run: () => xl.sortQuick(id, "asc") },
          { id: "s.za", label: "Sort Z to A", run: () => xl.sortQuick(id, "desc") },
          { id: "s.custom", label: "Custom Sort...", run: () => xl.openSortDialog(id) },
        ],
      },
      { id: "s3", sep: true },
      { id: "comment", label: "New Comment", run: () => xl.message(id, "New Comment", "A comment starts a conversation about a cell with a colleague. They see it when they open the workbook.", undefined, "info") },
      { id: "note", label: "New Note", run: () => xl.message(id, "New Note", "A note is a small sticky label on a cell, for reminders that are not a conversation.", undefined, "info") },
      { id: "format", label: "Format Cells...", run: () => ctl.info("formatCells") },
      { id: "pick", label: "Pick From Drop-down List...", run: () => xl.message(id, "Pick From Drop-down List", "This shows the words already typed in this column, so you can pick one instead of typing it again.", undefined, "info") },
    ];
  };
  const filterBySelected = () => {
    const a = sel.active;
    if (!sh.filter) xl.toggleFilter(id);
    const t = displayText(x.wb, comp, si, a.r, a.c);
    xl.filterColumn(id, a.c, { kind: "values", values: [t] });
  };
  const contextMenu = (e: React.MouseEvent, kind: "cell" | "col" | "row") => {
    e.preventDefault();
    e.stopPropagation();
    const p = toDesign(e.clientX, e.clientY);
    ctl.openMenu({ name: `excel.${kind}`, x: p.x, y: p.y, items: menuItems(kind) });
  };
  const onCellsContext = (e: React.MouseEvent) => {
    const at = cellAt(pt(e));
    if (!sel.ranges.some((g) => inRange(g, at.r, at.c))) xl.select(id, at, "single");
    contextMenu(e, "cell");
  };

  /* ----- headers: select, resize, autofit ----- */

  const edgeAt = (list: typeof L.cols, at: number) => list.find((sg) => Math.abs(sg.at + sg.size - at) <= 4 && sg.size >= 0);
  const autofitCol = (c: number) => {
    let best = 0;
    const used = usedSize(sh);
    for (let r = 0; r < used.rows; r++) {
      const cell = sh.cells[addr(r, c)];
      if (!cell) continue;
      if (sh.merges.some((m) => inRange(m, r, c) && m.c0 !== m.c1)) continue;
      const t = x.view.formulas && cell.f ? cell.f : displayText(x.wb, comp, si, r, c);
      best = Math.max(best, measure(t, cellFont(cell, 1)));
    }
    return best ? Math.ceil(best + 10) : 76;
  };
  const onColHeadDown = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    const p = pt(e);
    const edge = edgeAt(L.cols, p.x);
    if (edge) {
      e.preventDefault();
      const startX = p.x;
      const start = edge.size / z;
      const selCols = sel.ranges.some((g) => g.r0 === 0 && g.r1 === MAX_ROWS - 1 && edge.i >= g.c0 && edge.i <= g.c1) ? sel.ranges.flatMap((g) => Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k)) : [edge.i];
      setSizing({ axis: "col", i: edge.i, px: start });
      track(
        e,
        (q) => setSizing({ axis: "col", i: edge.i, px: Math.max(0, Math.round(start + (q.x - startX) / z)) }),
        (q) => {
          setSizing(null);
          const px = Math.max(0, Math.round(start + (q.x - startX) / z));
          if (px !== Math.round(start)) xl.resize(id, "col", selCols, px, "drag");
        },
      );
      return;
    }
    const c = cellAt(p).c;
    const ed = ctl.get().apps[id] as ExcelState;
    if (ed.edit && !xl.commit(id, "none")) return;
    xl.selectCols(id, c, c, e.shiftKey ? "extend" : e.ctrlKey ? "add" : "single");
    track(
      e,
      (q) => {
        const c2 = cellAt(q).c;
        const cur = ctl.get().apps[id] as ExcelState;
        const sl = cur.sel[sh.id];
        if (sl) xl.selectCols(id, Math.min(sl.anchor.c, c2), Math.max(sl.anchor.c, c2), "extend");
      },
      () => undefined,
    );
  };
  const onColHeadDouble = (e: React.MouseEvent) => {
    const p = pt(e);
    const edge = edgeAt(L.cols, p.x);
    if (!edge) return;
    const cols = sel.ranges.some((g) => g.r0 === 0 && g.r1 === MAX_ROWS - 1 && edge.i >= g.c0 && edge.i <= g.c1) ? sel.ranges.flatMap((g) => Array.from({ length: g.c1 - g.c0 + 1 }, (_, k) => g.c0 + k)) : [edge.i];
    for (const c of cols) xl.resize(id, "col", [c], autofitCol(c), "autofit");
  };
  const onRowHeadDown = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    const p = { x: 0, y: pt(e).y };
    const edge = edgeAt(L.rows, p.y);
    if (edge) {
      e.preventDefault();
      const startY = p.y;
      const start = edge.size / z;
      setSizing({ axis: "row", i: edge.i, px: start });
      track(
        e,
        (q) => setSizing({ axis: "row", i: edge.i, px: Math.max(0, Math.round(start + (q.y - startY) / z)) }),
        (q) => {
          setSizing(null);
          const px = Math.max(0, Math.round(start + (q.y - startY) / z));
          if (px !== Math.round(start)) xl.resize(id, "row", [edge.i], px, "drag");
        },
      );
      return;
    }
    const r = cellAt(p).r;
    const ed = ctl.get().apps[id] as ExcelState;
    if (ed.edit && !xl.commit(id, "none")) return;
    xl.selectRows(id, r, r, e.shiftKey ? "extend" : e.ctrlKey ? "add" : "single");
    track(
      e,
      (q) => {
        const r2 = cellAt({ x: 0, y: q.y }).r;
        const cur = ctl.get().apps[id] as ExcelState;
        const sl = cur.sel[sh.id];
        if (sl) xl.selectRows(id, Math.min(sl.anchor.r, r2), Math.max(sl.anchor.r, r2), "extend");
      },
      () => undefined,
    );
  };
  const onRowHeadDouble = (e: React.MouseEvent) => {
    const edge = edgeAt(L.rows, pt(e).y);
    if (edge) xl.resize(id, "row", [edge.i], null, "autofit");
  };

  /* ----- wheel ----- */

  const onWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      xl.setZoom(id, x.zoom + (e.deltaY < 0 ? 10 : -10));
      return;
    }
    const n = Math.sign(e.deltaY) * Math.max(1, Math.round(Math.abs(e.deltaY) / 40));
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) xl.setScroll(id, sc.top, Math.max(fc, sc.left + (e.shiftKey ? n : Math.sign(e.deltaX))));
    else xl.setScroll(id, Math.max(fr, sc.top + n * 1), sc.left);
  };

  /* ----- fill handle ----- */

  const lastRange = sel.ranges[sel.ranges.length - 1];
  const onFillDown = (e: RPointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const src = lastRange;
    track(
      e,
      (p) => {
        const at = cellAt(p);
        const down = at.r - src.r1;
        const up = src.r0 - at.r;
        const right = at.c - src.c1;
        const left = src.c0 - at.c;
        const best = Math.max(down, up, right, left);
        if (best <= 0) return setFillPrev(null);
        if (best === down) setFillPrev({ ...src, r1: at.r });
        else if (best === up) setFillPrev({ ...src, r0: at.r });
        else if (best === right) setFillPrev({ ...src, c1: at.c });
        else setFillPrev({ ...src, c0: at.c });
      },
      () => {
        setFillPrev((g) => {
          if (g) setTimeout(() => xl.fillTo(id, g, "drag"), 0);
          return null;
        });
      },
    );
  };

  /* ----- charts: select, move, resize ----- */

  const onChartDown = (e: RPointerEvent, chartId: string, mode: "move" | "nw" | "ne" | "sw" | "se") => {
    e.stopPropagation();
    e.preventDefault();
    const ch = sh.charts.find((c) => c.id === chartId) ?? (sh.pictures ?? []).find((c) => c.id === chartId);
    if (!ch) return;
    const ed = ctl.get().apps[id] as ExcelState;
    if (ed.edit) xl.commit(id, "none");
    /* As in Excel: click a chart to select it, then click its title to
     * change the words in place. */
    const onTitle = mode === "move" && ed.chartSel === chartId && !!(e.target as Element).closest?.("[data-title-hit]");
    xl.selectChart(id, chartId);
    const start = pt(e);
    let moved = false;
    track(
      e,
      (p) => {
        const dx = (p.x - start.x) / z;
        const dy = (p.y - start.y) / z;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
        moved = true;
        if (mode === "move") setChartDrag({ id: chartId, x: Math.max(0, ch.x + dx), y: Math.max(0, ch.y + dy), w: ch.w, h: ch.h });
        else {
          let { x: cx, y: cy, w, h } = ch;
          if (mode.includes("e")) w = Math.max(120, ch.w + dx);
          if (mode.includes("s")) h = Math.max(90, ch.h + dy);
          if (mode.includes("w")) {
            w = Math.max(120, ch.w - dx);
            cx = ch.x + ch.w - w;
          }
          if (mode.includes("n")) {
            h = Math.max(90, ch.h - dy);
            cy = ch.y + ch.h - h;
          }
          setChartDrag({ id: chartId, x: cx, y: cy, w, h });
        }
      },
      () => {
        setChartDrag((d) => {
          if (d && moved)
            setTimeout(() => {
              xl.updateChart(id, chartId, mode === "move" ? { x: Math.round(d.x), y: Math.round(d.y) } : { x: Math.round(d.x), y: Math.round(d.y), w: Math.round(d.w), h: Math.round(d.h) }, mode === "move" ? "moved" : "resized");
              /* A chart moved down past the bottom of the window: scroll so all of it shows. */
              if (mode !== "move") return;
              const cur = (ctl.get().apps[id] as ExcelState | undefined)?.scroll[sh.id] ?? { top: fr, left: fc };
              const t = rowToShow(sh, cur.top, areaH, x.zoom, Math.round(d.y), d.h);
              if (t > cur.top) xl.setScroll(id, t, cur.left);
            }, 0);
          return null;
        });
        if (!moved && onTitle && "title" in ch) setTitleEdit({ id: chartId, value: ch.title || "Chart Title" });
      },
    );
  };

  /* ----- what is drawn over the cells ----- */

  const selRects = sel.ranges.map((g) => rectOf(L, g)).filter(Boolean) as { x: number; y: number; w: number; h: number }[];
  const activeRect = rectOf(L, sh.merges.find((m) => inRange(m, sel.active.r, sel.active.c)) ?? { r0: sel.active.r, c0: sel.active.c, r1: sel.active.r, c1: sel.active.c });
  const multi = sel.ranges.length > 1 || !isSingle(sel.ranges[0]);
  const lastRect = rectOf(L, lastRange);
  const antsRect = x.ants && x.ants.sheet === sh.id ? rectOf(L, x.ants.range) : null;
  const editRefs = editing && editing.text.startsWith("=") ? formulaRefs(editing.text) : [];
  const refBoxes = editRefs
    .map((ref, i) => {
      const target = ref.sheet ? x.wb.sheets.findIndex((q) => q.name.toLowerCase() === ref.sheet!.toLowerCase()) : editing!.sheet;
      if (target !== si) return null;
      const g = ref.ref.kind === "cell" ? { r0: ref.ref.a.r, c0: ref.ref.a.c, r1: ref.ref.a.r, c1: ref.ref.a.c } : ref.ref.kind === "area" ? norm({ r: ref.ref.a.r, c: ref.ref.a.c }, { r: ref.ref.b.r, c: ref.ref.b.c }) : ref.ref.kind === "cols" ? { r0: 0, r1: MAX_ROWS - 1, c0: ref.ref.c0, c1: ref.ref.c1 } : { c0: 0, c1: MAX_COLS - 1, r0: ref.ref.r0, r1: ref.ref.r1 };
      const rect = rectOf(L, g);
      return rect ? { rect, colour: REF_COLOURS[i % REF_COLOURS.length], pointing: !!editing?.point && editing.point.at === ref.at } : null;
    })
    .filter(Boolean) as { rect: { x: number; y: number; w: number; h: number }; colour: string; pointing: boolean }[];
  const colSel = (c: number) => sel.ranges.some((g) => c >= g.c0 && c <= g.c1);
  const colFull = (c: number) => sel.ranges.some((g) => c >= g.c0 && c <= g.c1 && g.r0 === 0 && g.r1 === MAX_ROWS - 1);
  const rowSel = (r: number) => sel.ranges.some((g) => r >= g.r0 && r <= g.r1);
  const rowFull = (r: number) => sel.ranges.some((g) => r >= g.r0 && r <= g.r1 && g.c0 === 0 && g.c1 === MAX_COLS - 1);
  const editCell = editing && editing.sheet === si ? editing : null;
  const editRect = editCell ? rectOf(L, { r0: editCell.at.r, c0: editCell.at.c, r1: editCell.at.r, c1: editCell.at.c }) : null;
  const f = sh.filter;

  const used = usedSize(sh);
  const vMax = Math.max(used.rows + 20, sc.top + L.rows.length + 10);

  return (
    <div className="xl-gridbox" ref={box} onWheel={onWheel} data-sim="excel.grid">
      {x.view.headings && (
        <>
          <div className="xl-corner" style={{ width: headW, height: headH }} data-sim="excel.selectAll" onPointerDown={() => xl.selectAll(id, true)} title="Select All">
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d="M10 0v10H0z" fill="#B7B7B7" />
            </svg>
          </div>
          <div className="xl-colheads" style={{ left: headW, height: headH, width: areaW }} onPointerDown={onColHeadDown} onDoubleClick={onColHeadDouble} onContextMenu={(e) => {
            const c = cellAt(pt(e)).c;
            if (!colFull(c)) xl.selectCols(id, c, c);
            contextMenu(e, "col");
          }}>
            {L.cols.map((cs) =>
              cs.size > 0 ? (
                <div key={cs.i} className="xl-ch" data-sel={colSel(cs.i) || undefined} data-full={colFull(cs.i) || undefined} data-sim={`excel.col.${colName(cs.i)}`} style={{ left: cs.at, width: cs.size, fontSize: Math.round(12.5 * z) }}>
                  {colName(cs.i)}
                </div>
              ) : null,
            )}
            {L.cols.map((cs) => <div key={`e${cs.i}`} className="xl-ch-edge" data-sim={`excel.colEdge.${colName(cs.i)}`} style={{ left: cs.at + cs.size - 4 }} />)}
          </div>
          <div className="xl-rowheads" style={{ top: headH, width: headW, height: areaH }} onPointerDown={onRowHeadDown} onDoubleClick={onRowHeadDouble} onContextMenu={(e) => {
            const r = cellAt({ x: 0, y: pt(e).y }).r;
            if (!rowFull(r)) xl.selectRows(id, r, r);
            contextMenu(e, "row");
          }}>
            {L.rows.map((rs) =>
              rs.size > 0 ? (
                <div key={rs.i} className="xl-rh" data-sel={rowSel(rs.i) || undefined} data-full={rowFull(rs.i) || undefined} data-sim={`excel.row.${rs.i + 1}`} style={{ top: rs.at, height: rs.size, fontSize: Math.round(12.5 * z) }}>
                  {rs.i + 1}
                </div>
              ) : null,
            )}
            {L.rows.map((rs) => <div key={`e${rs.i}`} className="xl-rh-edge" data-sim={`excel.rowEdge.${rs.i + 1}`} style={{ top: rs.at + rs.size - 3 }} />)}
          </div>
        </>
      )}
      <div
        className="xl-cells"
        ref={cellsRef}
        data-painter={x.painter ? "true" : undefined}
        style={{ left: headW, top: headH, width: areaW, height: areaH }}
        onPointerDown={onCellsDown}
        onDoubleClick={onCellsDouble}
        onContextMenu={onCellsContext}
        onScroll={(e) => {
          /* Older browsers without overflow: clip: never let the cells slide. */
          const el = e.currentTarget;
          if (el.scrollLeft || el.scrollTop) el.scrollTo(0, 0);
        }}
      >
        <CellsLayer wb={x.wb} si={si} comp={comp} L={L} lkey={lkey} gridlines={x.view.gridlines} formulas={x.view.formulas} />
        {/* frozen pane lines */}
        {fr > 0 && <div className="xl-freeze-h" style={{ top: L.frozenH - 1 }} />}
        {fc > 0 && <div className="xl-freeze-v" style={{ left: L.frozenW - 1 }} />}
        {/* selection */}
        {multi &&
          selRects.flatMap((r, i) => {
            // The active cell stays white inside a selected range, as in Excel.
            const a = activeRect;
            if (!a || a.x + a.w <= r.x || a.x >= r.x + r.w || a.y + a.h <= r.y || a.y >= r.y + r.h) return [<div key={i} className="xl-selfill" style={{ left: r.x, top: r.y, width: r.w, height: r.h }} />];
            const parts = [
              { x: r.x, y: r.y, w: r.w, h: a.y - r.y },
              { x: r.x, y: a.y + a.h, w: r.w, h: r.y + r.h - (a.y + a.h) },
              { x: r.x, y: a.y, w: a.x - r.x, h: a.h },
              { x: a.x + a.w, y: a.y, w: r.x + r.w - (a.x + a.w), h: a.h },
            ].filter((p) => p.w > 0 && p.h > 0);
            return parts.map((p, j) => <div key={`${i}-${j}`} className="xl-selfill" style={{ left: p.x, top: p.y, width: p.w, height: p.h }} />);
          })}
        {lastRect && !x.chartSel && (
          <div className="xl-selbox" data-sim="excel.selection" style={{ left: lastRect.x - 1, top: lastRect.y - 1, width: lastRect.w + 1, height: lastRect.h + 1 }}>
            {!editCell && sel.ranges.length === 1 && <div className="xl-handle" data-sim="excel.fillHandle" onPointerDown={onFillDown} onDoubleClick={(e) => {
              e.stopPropagation();
              xl.fillDouble(id);
            }} />}
          </div>
        )}
        {fillPrev && (() => {
          const r = rectOf(L, fillPrev);
          return r ? <div className="xl-fillprev" style={{ left: r.x - 1, top: r.y - 1, width: r.w + 1, height: r.h + 1 }} /> : null;
        })()}
        {antsRect && (
          <svg className="xl-ants" style={{ left: antsRect.x - 2, top: antsRect.y - 2 }} width={antsRect.w + 3} height={antsRect.h + 3} aria-hidden="true">
            <rect x="1.5" y="1.5" width={antsRect.w} height={antsRect.h} />
          </svg>
        )}
        {refBoxes.map((b, i) =>
          b.pointing ? (
            <svg key={i} className="xl-ants xl-ants-ref" style={{ left: b.rect.x - 2, top: b.rect.y - 2, ["--ant" as string]: b.colour }} width={b.rect.w + 3} height={b.rect.h + 3} aria-hidden="true">
              <rect x="1.5" y="1.5" width={b.rect.w} height={b.rect.h} />
            </svg>
          ) : (
            <div key={i} className="xl-refbox" style={{ left: b.rect.x - 1, top: b.rect.y - 1, width: b.rect.w + 1, height: b.rect.h + 1, borderColor: b.colour, background: `${b.colour}14` }}>
              <i style={{ background: b.colour, left: -3, top: -3 }} />
              <i style={{ background: b.colour, right: -3, top: -3 }} />
              <i style={{ background: b.colour, left: -3, bottom: -3 }} />
              <i style={{ background: b.colour, right: -3, bottom: -3 }} />
            </div>
          ),
        )}
        {/* filter buttons on the header row */}
        {f &&
          L.rows.some((rs) => rs.i === f.range.r0) &&
          L.cols
            .filter((cs) => cs.i >= f.range.c0 && cs.i <= f.range.c1 && cs.size > 0)
            .map((cs) => {
              const rs = L.rows.find((q) => q.i === f.range.r0)!;
              const on = !!f.criteria[cs.i];
              const sorted = f.sort?.col === cs.i;
              const bsz = Math.round(17 * z);
              return (
                <button
                  key={cs.i}
                  className="xl-fbtn"
                  data-on={on || undefined}
                  data-sim={`excel.filter.${colName(cs.i)}`}
                  title={on ? `(${colName(cs.i)}) filtered` : "Filter"}
                  aria-label={`Filter column ${colName(cs.i)}`}
                  style={{ left: cs.at + cs.size - bsz - 2, top: rs.at + rs.size - bsz - 2, width: bsz, height: bsz }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    const p = toDesign(r.right, r.bottom);
                    xl.openFilterMenu(id, cs.i, p.x, p.y);
                  }}
                >
                  {on ? XI.filterOn(12) : sorted ? XI.sortedUp(12) : XI.filterBtn(10)}
                </button>
              );
            })}
        {/* data validation drop-down arrow */}
        {!editCell &&
          activeRect &&
          sh.validations.some((v) => inRange(v.range, sel.active.r, sel.active.c)) && (
            <button
              className="xl-dvbtn"
              data-sim="excel.validationArrow"
              style={{ left: activeRect.x + activeRect.w + 1, top: activeRect.y + activeRect.h - 18 }}
              onPointerDown={(e) => {
                e.stopPropagation();
                const v = sh.validations.find((q) => inRange(q.range, sel.active.r, sel.active.c))!;
                const p = toDesign(e.clientX, e.clientY);
                ctl.openMenu({ name: "excel.validation", x: p.x - 60, y: p.y + 10, dropdown: true, items: v.items.map((it, i) => ({ id: `v${i}`, label: it, run: () => {
                  xl.startEdit(id, "enter", it);
                  xl.commit(id, "none");
                } })) });
              }}
            >
              {XI.filterBtn(10)}
            </button>
          )}
        {/* charts */}
        {sh.charts.map((ch) => {
          const d = chartDrag?.id === ch.id ? chartDrag : ch;
          const at = toScreen(sh, L, sc.top, sc.left, d.x, d.y);
          const selC = x.chartSel === ch.id;
          const data = chartData(x.wb, si, ch.range, today);
          const money = (() => {
            const fmt = effectiveFmt(x.wb, si, ch.range.r0 + 1, ch.range.c1);
            return fmt?.type === "currency" || fmt?.type === "accounting";
          })();
          return (
            <div key={ch.id} className="xl-chart" data-chart={ch.id} data-sel={selC || undefined} data-sim={`excel.chart.${ch.id}`} style={{ left: at.x, top: at.y, width: d.w * z, height: d.h * z }} onPointerDown={(e) => onChartDown(e, ch.id, "move")}>
              <div style={{ transform: `scale(${z})`, transformOrigin: "0 0", width: d.w, height: d.h }}>
                <ChartView kind={ch.kind} data={data} title={ch.title || (titleEdit?.id === ch.id ? " " : "")} w={d.w} h={d.h} legend={ch.legend} money={money} />
              </div>
              {selC && titleEdit?.id !== ch.id && <i className="xl-chart-titlehit" data-title-hit="" data-sim={`excel.chart.${ch.id}.title`} style={{ top: 4 * z, height: 28 * z }} />}
              {titleEdit?.id === ch.id && (
                <input
                  className="xl-chart-titleedit"
                  data-sim={`excel.chart.${ch.id}.titleEdit`}
                  aria-label="Chart title"
                  autoFocus
                  value={titleEdit.value}
                  style={{ top: 5 * z, height: 26 * z, fontSize: 15.5 * z }}
                  onFocus={(e) => e.currentTarget.select()}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => setTitleEdit({ id: ch.id, value: e.target.value })}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") endTitle(true);
                    if (e.key === "Escape") endTitle(false);
                  }}
                  onBlur={() => endTitle(true)}
                />
              )}
              {selC &&
                (["nw", "ne", "sw", "se"] as const).map((m) => <i key={m} className="xl-chart-h" data-h={m} data-sim={`excel.chart.${ch.id}.${m}`} onPointerDown={(e) => onChartDown(e, ch.id, m)} />)}
            </div>
          );
        })}
        {/* pictures (Insert > Pictures) */}
        {(sh.pictures ?? []).map((pic) => {
          const d = chartDrag?.id === pic.id ? chartDrag : pic;
          const at = toScreen(sh, L, sc.top, sc.left, d.x, d.y);
          const selP = x.chartSel === pic.id;
          return (
            <div key={pic.id} className="xl-chart xl-pic" data-chart={pic.id} data-sel={selP || undefined} data-sim={`excel.picture.${pic.name}`} title={pic.name} style={{ left: at.x, top: at.y, width: d.w * z, height: d.h * z }} onPointerDown={(e) => onChartDown(e, pic.id, "move")}>
              <svg width="100%" height="100%" viewBox="0 0 240 180" preserveAspectRatio="none" aria-hidden="true">
                <rect width="240" height="180" fill="#EEF2F5" />
                <path d="M0 150 L70 90 L120 135 L165 100 L240 160 V180 H0Z" fill="#9DB8C9" />
                <circle cx="182" cy="50" r="18" fill="#F2C811" />
              </svg>
              <span className="xl-pic-name">{pic.name}</span>
              {selP && (["nw", "ne", "sw", "se"] as const).map((mm) => <i key={mm} className="xl-chart-h" data-h={mm} onPointerDown={(e) => onChartDown(e, pic.id, mm)} />)}
            </div>
          );
        })}
        {/* the cell editor */}
        {editCell && editRect && <CellEditor id={id} x={x} rect={editRect} areaW={areaW} areaH={areaH} />}
        {sizing && (sizing.axis === "col" ? (() => {
          const sg = L.cols.find((q) => q.i === sizing.i);
          const lx = sg ? sg.at + sizing.px * z : 0;
          return (
            <>
              <div className="xl-sizeline-v" style={{ left: lx }} />
              <div className="xl-sizetip" style={{ left: lx + 6, top: 4 }}>
                Width: {((sizing.px - 5) / 7).toFixed(2)} ({sizing.px} pixels)
              </div>
            </>
          );
        })() : (() => {
          const sg = L.rows.find((q) => q.i === sizing.i);
          const ly = sg ? sg.at + sizing.px * z : 0;
          return (
            <>
              <div className="xl-sizeline-h" style={{ top: ly }} />
              <div className="xl-sizetip" style={{ left: 6, top: ly + 6 }}>
                Height: {(sizing.px * 0.75).toFixed(2)} ({sizing.px} pixels)
              </div>
            </>
          );
        })())}
      </div>
      <VScroll id={id} top={sc.top} min={fr} max={vMax} shown={L.rows.length} style={{ top: 0, height: size.h }} />
    </div>
  );
}

/* ---------- the vertical scroll bar ---------- */

function VScroll({ id, top, min, max, shown, style }: { id: string; top: number; min: number; max: number; shown: number; style: React.CSSProperties }) {
  const { ctl, scale } = useSim();
  const track = useRef<HTMLDivElement>(null);
  const h = (style.height as number) - 30;
  const thumbH = Math.max(24, Math.min(h, (shown / Math.max(shown, max)) * h));
  const pos = ((top - min) / Math.max(1, max - min)) * (h - thumbH);
  const x = ctl.get().apps[id] as ExcelState;
  const sh = x.wb.sheets[x.wb.active];
  const left = x.scroll[sh.id]?.left ?? 0;
  return (
    <div className="xl-vscroll" style={style}>
      <button className="xl-sarrow" aria-label="Scroll up" onPointerDown={() => ctl.excel.setScroll(id, Math.max(min, top - 1), left)}>
        <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M1 6l3-4 3 4z" fill="#8a8a8a" /></svg>
      </button>
      <div className="xl-strack" ref={track} onPointerDown={(e) => {
        if (e.target !== e.currentTarget) return;
        const r = track.current!.getBoundingClientRect();
        const y = (e.clientY - r.top) / (scale() || 1);
        ctl.excel.setScroll(id, Math.max(min, top + (y < pos ? -shown : shown)), left);
      }}>
        <div
          className="xl-sthumb"
          style={{ top: pos, height: thumbH }}
          onPointerDown={(e) => {
            e.stopPropagation();
            const y0 = e.clientY;
            const t0 = top;
            const k = scale() || 1;
            const mv = (ev: PointerEvent) => {
              const dy = (ev.clientY - y0) / k;
              const rows = Math.round((dy / Math.max(1, h - thumbH)) * (max - min));
              ctl.excel.setScroll(id, Math.max(min, t0 + rows), left);
            };
            const up = () => {
              window.removeEventListener("pointermove", mv);
              window.removeEventListener("pointerup", up);
            };
            window.addEventListener("pointermove", mv);
            window.addEventListener("pointerup", up);
          }}
        />
      </div>
      <button className="xl-sarrow" aria-label="Scroll down" onPointerDown={() => ctl.excel.setScroll(id, top + 1, left)}>
        <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M1 2l3 4 3-4z" fill="#8a8a8a" /></svg>
      </button>
    </div>
  );
}

/* ---------- the in-cell editor ---------- */

/** Draw the text with each reference in its colour (behind a clear textarea). */
export function ColouredText({ text }: { text: string }) {
  if (!text.startsWith("=")) return <>{text}</>;
  const refs = formulaRefs(text);
  if (!refs.length) return <>{text}</>;
  const out: React.ReactNode[] = [];
  let i = 0;
  refs.forEach((r, k) => {
    if (r.at > i) out.push(text.slice(i, r.at));
    out.push(
      <span key={k} style={{ color: REF_COLOURS[k % REF_COLOURS.length] }}>
        {text.slice(r.at, r.at + r.len)}
      </span>,
    );
    i = r.at + r.len;
  });
  out.push(text.slice(i));
  return <>{out}</>;
}

/** Keys shared by the cell editor and the formula bar. */
export function editorKeys(ctl: ReturnType<typeof useSim>["ctl"], id: string, e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>, from: "cell" | "bar") {
  const xl = ctl.excel;
  const x = ctl.get().apps[id] as ExcelState;
  const ed = x?.edit;
  if (!ed) return;
  const ctrl = e.ctrlKey || e.metaKey;
  const stop = () => {
    e.preventDefault();
    e.stopPropagation();
  };
  if (ed.suggest && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    stop();
    xl.moveSuggestion(id, e.key === "ArrowDown" ? 1 : -1);
    return;
  }
  if (e.key === "Tab" && ed.suggest) {
    stop();
    xl.acceptSuggestion(id);
    return;
  }
  if (e.key === "Enter" && e.altKey) {
    stop();
    const el = e.currentTarget;
    const pos = el.selectionStart ?? ed.text.length;
    xl.setEditText(id, `${ed.text.slice(0, pos)}\n${ed.text.slice(el.selectionEnd ?? pos)}`, pos + 1);
    return;
  }
  if (e.key === "Enter") {
    stop();
    xl.commit(id, e.shiftKey ? "up" : "down", ctrl);
    return;
  }
  if (e.key === "Tab") {
    stop();
    xl.commit(id, e.shiftKey ? "left" : "right");
    return;
  }
  if (e.key === "Escape") {
    stop();
    if (ed.suggest) xl.patch(id, (y) => (y.edit ? { ...y, edit: { ...y.edit, suggest: null } } : y));
    else xl.cancelEdit(id);
    return;
  }
  if (e.key === "F2") {
    stop();
    xl.editModeToggle(id);
    return;
  }
  if (e.key === "F4") {
    stop();
    toggleAbsolute(ctl, id, e.currentTarget.selectionStart ?? ed.caret);
    return;
  }
  if (ctrl && ["s", "b", "i", "u", "f", "h", "w", "n", "p", "o", "g"].includes(e.key.toLowerCase())) {
    e.preventDefault();
    if (e.key.toLowerCase() === "s") {
      xl.commit(id, "none");
      xl.save(id);
    }
    return;
  }
  if (e.key.startsWith("Arrow") && from === "cell" && ed.mode === "enter") {
    const d = e.key === "ArrowUp" ? [-1, 0] : e.key === "ArrowDown" ? [1, 0] : e.key === "ArrowLeft" ? [0, -1] : [0, 1];
    if (xl.pointMove(id, d[0], d[1], e.shiftKey)) {
      stop();
      return;
    }
    stop();
    if (xl.commit(id, "none")) xl.move(id, d[0], d[1]);
  }
}

/** F4: $A$1 -> A$1 -> $A1 -> A1 for the reference at the caret. */
function toggleAbsolute(ctl: ReturnType<typeof useSim>["ctl"], id: string, caret: number) {
  const x = ctl.get().apps[id] as ExcelState;
  const ed = x.edit;
  if (!ed || !ed.text.startsWith("=")) return;
  let toks;
  try {
    toks = tokenize(ed.text);
  } catch {
    return;
  }
  const t = toks.find((k) => k.k === "ref" && caret >= k.at && caret <= k.at + k.s.length);
  if (!t) return;
  const cycle = (part: string) => {
    const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/.exec(part);
    if (!m) return part;
    const state = `${m[1] ? 1 : 0}${m[3] ? 1 : 0}`;
    const next = state === "00" ? ["$", "$"] : state === "11" ? ["", "$"] : state === "01" ? ["$", ""] : ["", ""];
    return `${next[0]}${m[2]}${next[1]}${m[4]}`;
  };
  const bang = t.s.lastIndexOf("!");
  const pre = bang >= 0 ? t.s.slice(0, bang + 1) : "";
  const body = t.s.slice(pre.length).split(":").map(cycle).join(":");
  const repl = pre + body;
  const text = ed.text.slice(0, t.at) + repl + ed.text.slice(t.at + t.s.length);
  ctl.excel.setEditText(id, text, t.at + repl.length);
}

function CellEditor({ id, x, rect, areaW, areaH }: { id: string; x: ExcelState; rect: { x: number; y: number; w: number; h: number }; areaW: number; areaH: number }) {
  const { ctl } = useSim();
  const ed = x.edit!;
  const ta = useRef<HTMLTextAreaElement>(null);
  const sh = x.wb.sheets[ed.sheet];
  const cell = sh.cells[addr(ed.at.r, ed.at.c)];
  const z = x.zoom / 100;
  const font = cellFont(cell, z);
  const lines = ed.text.split("\n");
  const textW = Math.max(...lines.map((l) => measure(l, font))) + 14;
  const w = Math.max(rect.w + 1, Math.min(textW, 900));
  const h = Math.max(rect.h + 1, lines.length * fontPx(cell?.s?.size, z) * 1.3 + 6);

  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    if (ed.from === "cell" && document.activeElement !== el) el.focus({ preventScroll: true });
    if (document.activeElement === el && (el.selectionStart !== ed.caret || el.selectionEnd !== ed.caret) && el.value === ed.text) el.setSelectionRange(ed.caret, ed.caret);
  });
  /* When the typing is put in (or cancelled) the editor goes away: the
   * keyboard goes back to the sheet, so the next keys move and type. */
  useLayoutEffect(() => {
    const el = ta.current;
    const home = el?.closest<HTMLElement>(".w11-fit");
    return () => {
      const a = document.activeElement;
      if (home && (!a || a === document.body || a === el || !document.contains(a))) home.focus({ preventScroll: true });
    };
  }, []);

  const argHelp = ed.text.startsWith("=") ? argumentAt(ed.text, ed.caret) : null;
  const spec = argHelp ? FUNCTIONS[argHelp.name] : undefined;
  return (
    <>
      <div className="xl-editor" style={{ left: rect.x - 1, top: rect.y - 1, width: w, minHeight: h, font, background: cell?.s?.fill ?? "#fff" }}>
        <div className="xl-editor-mirror" aria-hidden="true">
          <ColouredText text={ed.text} />
          {"​"}
        </div>
        <textarea
          ref={ta}
          className="xl-editor-input"
          data-sim="excel.cellEditor"
          spellCheck={false}
          value={ed.text}
          readOnly={ed.from === "bar"}
          onChange={(e) => ctl.excel.setEditText(id, e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onSelect={(e) => {
            const el = e.currentTarget;
            if (el.selectionStart === el.selectionEnd && el.selectionStart !== ed.caret) ctl.excel.setCaret(id, el.selectionStart);
          }}
          onKeyDown={(e) => editorKeys(ctl, id, e, "cell")}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          style={{ font, color: ed.text.startsWith("=") ? "transparent" : undefined }}
        />
      </div>
      {ed.suggest && (
        <div className="xl-suggest" data-sim="excel.suggest" data-tipleft={rect.x + 460 > areaW || undefined} style={{ left: Math.max(0, Math.min(rect.x, areaW - 200)), top: rect.y + rect.h + 2 + 180 > areaH ? Math.max(0, rect.y - 182) : rect.y + rect.h + 2 }}>
          {ed.suggest.items.map((n, i) => (
            <div
              key={n}
              className="xl-sug"
              data-on={i === ed.suggest!.index || undefined}
              data-sim={`excel.suggest.${n}`}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onDoubleClick={() => ctl.excel.acceptSuggestion(id, n)}
              onClick={() => ctl.excel.patch(id, (y) => (y.edit?.suggest ? { ...y, edit: { ...y.edit, suggest: { ...y.edit.suggest, index: i } } } : y))}
            >
              <span className="xl-sug-fx">{XI.fxSmall(14)}</span>
              {n}
            </div>
          ))}
          {ed.suggest.items[ed.suggest.index] && <div className="xl-sug-tip">{FUNCTIONS[ed.suggest.items[ed.suggest.index]]?.what}</div>}
        </div>
      )}
      {!ed.suggest && spec && (
        <div className="xl-argtip" data-sim="excel.argTip" style={{ left: Math.max(0, Math.min(rect.x, areaW - 300)), top: rect.y + Math.max(rect.h, h) + 3 }}>
          {renderSig(spec.sig, argHelp!.index)}
        </div>
      )}
    </>
  );
}

/** "SUM(number1, [number2], ...)" with the current argument in bold. */
export function renderSig(sig: string, index: number) {
  const m = /^([A-Z.]+)\((.*)\)$/.exec(sig);
  if (!m) return sig;
  const parts = m[2].split(", ");
  const at = Math.min(index, parts.length - 1);
  return (
    <>
      {m[1]}(
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && ", "}
          {i === at || (i === parts.length - 1 && p === "..." && index >= parts.length - 1) ? <b>{p}</b> : p}
        </span>
      ))}
      )
    </>
  );
}

export { formulaBarText, sheetOffset, CF_LOOKS, useEffect };
