"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart, type Side } from "../shell/Figure";
import { ExcelMark, XI } from "../win11/excel/xlIcons";
import { ChartView } from "../win11/excel/ChartView";

/* Part 2 figures: drawn copies of Excel for Microsoft 365 (the Excel on the
 * practice computer), light look, with numbered parts named OUTSIDE the
 * picture and arrows to them, a caption naming the real product, and a
 * legend that lights a part on tap (spec section 5). One picture, set up
 * per lesson: which file, which sheet, what is in the cells, which cell is
 * selected, which ribbon tab is showing. The icons are the practice
 * Excel's own, so what the learner reads here is what they click in the
 * Do it. No Microsoft artwork. Shared by Modules 4 and 5 (and 6 and 7). */

const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const CELLF = "'Aptos Narrow', Aptos, Calibri, 'Segoe UI', system-ui, sans-serif";
const X = { brand: "#107c41", brandDark: "#0b5f31", frame: "#f3f3f3", grid: "#e1e1e1", head: "#f5f5f5", headLine: "#d4d4d4", text: "#242424", text2: "#424242", text3: "#616161", selHead: "#d3f0e0", selFill: "#e8f3ec" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", fontFamily: UI, ...extra });

export const CAP_EXCEL = "This is a copy of Excel for Microsoft 365, the spreadsheet program on most work computers. At your work the buttons may sit in slightly different places.";

/* ── layout (picture pixels) ───────────────────────────────────────── */

const W = 640;
const TITLE_H = 30;
const TABS_Y = 30;
const RIB_Y = 54;
const RIB_H = 52;
const FB_Y = 112;
const FB_H = 22;
const HEAD_Y = 140;
const HEAD_H = 20;
const ROW_H = 21;
const RH = 34;
const GX = 4 + RH;
/** The sheet tabs: where the first starts, and each one's width (drawn and pointed at alike). */
const TAB_X0 = 40;
const tabW = (name: string) => Math.round(name.length * 6.2 + 22);

export interface SheetSetup {
  file: string;
  /** Title bar: "Saved" (default) or "Not saved" after a change. */
  saved?: boolean;
  ribbon?: "home" | "data" | "view" | "insert";
  sheets: string[];
  active?: number;
  /** Row 1 first. Numbers and dates are drawn on the right, as Excel does. */
  grid: (string | number | null)[][];
  /** Column widths in picture pixels, from the first column shown. */
  widths: number[];
  /** The selected cell [row, column], zero-based in the picture. */
  sel: [number, number];
  /** Where a "cell" spot or arrow sits when it is not the selected cell
   *  [row, column], so a quick check's picture does not give its answer away. */
  spotAt?: [number, number];
  /** What the formula bar shows (default: the selected cell's text). */
  formula?: string;
  /** Filter arrows on row 1. */
  filter?: boolean;
  /** The heading row frozen (a darker line under it). */
  frozen?: boolean;
  /** Cells to fill pale green, as a lit block ("row" or "column" help). */
  rowLit?: number;
  colLit?: number;
  /** How many rows of cells show (default 8). */
  rows?: number;
  /** The sheet scrolled right: the first column shown (0 is A). */
  col0?: number;
  /** The sheet's own row number for each picture row (a frozen heading
   *  row, then the list scrolled down). Default 1, 2, 3... */
  rowNums?: number[];
  /** Cells a formula being read points at, boxed in their colour as Excel
   *  does: [row, col, lastRow, lastCol] in picture places. */
  refs?: { at: [number, number, number, number]; color: string }[];
  /** Cells coloured by a rule (conditional formatting): [row, col, fill, text colour]. */
  tints?: [number, number, string, string?][];
  /** A chart on the sheet, in picture pixels. */
  chart?: { x: number; y: number; w: number; h: number; title: string; cats: string[]; vals: number[]; selected?: boolean };
}

const ROWS_DEFAULT = 8;
const rowsOf = (s: SheetSetup) => s.rows ?? ROWS_DEFAULT;
const gridBottom = (s: SheetSetup) => HEAD_Y + HEAD_H + rowsOf(s) * ROW_H;
const tabbarY = (s: SheetSetup) => gridBottom(s) + 4;
const statusY = (s: SheetSetup) => tabbarY(s) + 24;
/** The picture's height. */
export const picH = (s: SheetSetup) => statusY(s) + 22;

const letter = (c: number) => (c < 26 ? String.fromCharCode(65 + c) : String.fromCharCode(64 + Math.floor(c / 26)) + String.fromCharCode(65 + (c % 26)));
const colName = (s: SheetSetup, c: number) => letter((s.col0 ?? 0) + c);
const rowNum = (s: SheetSetup, r: number) => s.rowNums?.[r] ?? r + 1;
const colX = (s: SheetSetup, c: number) => GX + s.widths.slice(0, c).reduce((a, b) => a + b, 0);
const colW = (s: SheetSetup, c: number) => s.widths[c] ?? 76;
const rowY = (r: number) => HEAD_Y + HEAD_H + r * ROW_H;
const isNum = (v: string | number | null) => typeof v === "number" || (typeof v === "string" && (/^£?-?[\d,]+(\.\d+)?%?$/.test(v) || /^\d{2}\/\d{2}\/\d{4}$/.test(v) || /^#+$/.test(v)));

/* ── the picture ───────────────────────────────────────────────────── */

function RibbonButtons({ which }: { which: NonNullable<SheetSetup["ribbon"]> }) {
  const small = (icon: ReactNode, label: string, x: number, y: number, w = 96) => (
    <span style={abs(x, y, w, 20, { display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: X.text, whiteSpace: "nowrap" })}>
      {icon}
      {label}
    </span>
  );
  const big = (icon: ReactNode, label: string, x: number, w = 46) => (
    <span style={abs(x, RIB_Y + 4, w, RIB_H - 8, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start", gap: 2, fontSize: 10.5, color: X.text, textAlign: "center", lineHeight: 1.1 })}>
      {icon}
      <span>{label}</span>
    </span>
  );
  const sep = (x: number) => <span style={abs(x, RIB_Y + 6, 1, RIB_H - 12, { background: "#d6d6d6" })} />;
  if (which === "data")
    return (
      <>
        {big(XI.dataGet(24), "Get Data", 10, 52)}
        {sep(70)}
        {small(XI.sortAZ(16), "Sort A to Z", 80, RIB_Y + 6)}
        {small(XI.sortZA(16), "Sort Z to A", 80, RIB_Y + 28)}
        {big(XI.sortBig(24), "Sort", 178)}
        {big(XI.filter(24), "Filter", 226)}
        {small(XI.clearFilter(14), "Clear", 276, RIB_Y + 6, 64)}
        {sep(344)}
        {small(XI.dup(16), "Remove Duplicates", 354, RIB_Y + 6, 130)}
        {small(XI.validate(16), "Data Validation", 354, RIB_Y + 28, 130)}
      </>
    );
  if (which === "view")
    return (
      <>
        {big(XI.normalView(24), "Normal", 10)}
        {big(XI.layoutView(24), "Page Layout", 58, 56)}
        {sep(120)}
        {small(XI.tick(14), "Gridlines", 130, RIB_Y + 6, 80)}
        {small(XI.tick(14), "Headings", 130, RIB_Y + 28, 80)}
        {sep(214)}
        {big(XI.zoom(24), "Zoom", 222)}
        {sep(274)}
        {big(XI.freeze(24), "Freeze Panes", 282, 64)}
        {small(null, "Freeze Top Row", 352, RIB_Y + 6, 100)}
      </>
    );
  if (which === "insert")
    return (
      <>
        {big(XI.pivot(24), "PivotTable", 8, 56)}
        {big(XI.table(24), "Table", 66, 40)}
        {sep(112)}
        {big(XI.picture(24), "Pictures", 120, 50)}
        {big(XI.shapes(24), "Shapes", 172, 46)}
        {sep(224)}
        {big(XI.recCharts(24), "Recommended Charts", 230, 76)}
        <span style={abs(312, RIB_Y + 6, 76, 42, { display: "grid", gridTemplateColumns: "repeat(3, 22px)", gridAutoRows: "20px", gap: "2px 4px", alignItems: "center", color: X.text })}>
          {XI.colChart(18)}
          {XI.lineChart(18)}
          {XI.pieChart(18)}
          {XI.barChart(18)}
          {XI.otherChart(18)}
        </span>
        {sep(394)}
        {big(XI.link(24), "Link", 402, 40)}
        {big(XI.comment(24), "Comment", 446, 54)}
        {sep(506)}
        {big(XI.textBox(24), "Text Box", 514, 50)}
        {big(XI.symbol(24), "Symbols", 568, 50)}
      </>
    );
  return (
    <>
      {big(XI.paste(26), "Paste", 8, 40)}
      {sep(52)}
      <span style={abs(60, RIB_Y + 6, 98, 20, { border: "1px solid #c8c8c8", borderRadius: 3, fontSize: 11, color: X.text, padding: "1px 5px", background: "#fff" })}>Aptos Narrow</span>
      <span style={abs(162, RIB_Y + 6, 34, 20, { border: "1px solid #c8c8c8", borderRadius: 3, fontSize: 11, color: X.text, padding: "1px 5px", background: "#fff" })}>11</span>
      <span style={abs(60, RIB_Y + 28, 140, 20, { display: "flex", gap: 6, alignItems: "center" })}>
        {XI.bold(16)}
        {XI.italic(16)}
        {XI.underline(16)}
        {XI.borders(16)}
        {XI.fillColor(undefined, 16)}
        {XI.fontColor(undefined, 16)}
      </span>
      {sep(206)}
      <span style={abs(214, RIB_Y + 8, 90, 40, { display: "grid", gridTemplateColumns: "repeat(3, 20px)", gap: 4 })}>
        {XI.alignLeft(16)}
        {XI.alignCenter(16)}
        {XI.alignRight(16)}
        {XI.wrap(16)}
        {XI.merge(16)}
      </span>
      {sep(292)}
      <span style={abs(300, RIB_Y + 6, 96, 20, { border: "1px solid #c8c8c8", borderRadius: 3, fontSize: 11, color: X.text, padding: "1px 5px", background: "#fff" })}>General</span>
      <span style={abs(300, RIB_Y + 28, 96, 20, { display: "flex", gap: 6, alignItems: "center" })}>
        {XI.accounting(16)}
        {XI.percent(16)}
        {XI.comma(16)}
      </span>
      {sep(403)}
      {big(XI.condFmt(24), "Conditional Formatting", 408, 72)}
      {sep(484)}
      {small(XI.autosum(14), "AutoSum", 490, RIB_Y + 6, 74)}
      {small(XI.eraser(14), "Clear", 490, RIB_Y + 28, 74)}
      {big(XI.sortFilter(24), "Sort & Filter", 566, 64)}
    </>
  );
}

/** A chart on the sheet, drawn by the practice Excel's own chart code. */
function ChartDrawing({ c }: { c: NonNullable<SheetSetup["chart"]> }) {
  return (
    <div style={abs(c.x, c.y, c.w, c.h, { background: "#fff", border: c.selected ? "1px solid #7a7a7a" : "1px solid #d9d9d9" })}>
      <ChartView kind="column" data={{ categories: c.cats, series: [{ name: c.title, values: c.vals }] }} title={c.title} w={c.w - 2} h={c.h - 2} legend="none" money />
    </div>
  );
}

export function SheetPicture({ s }: { s: SheetSetup }) {
  const active = s.active ?? 0;
  const [sr, sc] = s.sel;
  const selText = s.grid[sr]?.[sc];
  const formula = s.formula ?? (selText === null || selText === undefined ? "" : String(selText));
  const cols = s.widths.length;
  const gridRight = Math.min(W - 4, colX(s, cols));
  const tabNames = ["File", "Home", "Insert", "Draw", "Page Layout", "Formulas", "Data", "Review", "View", "Help"];
  const onTab = s.ribbon === "data" ? "Data" : s.ribbon === "view" ? "View" : s.ribbon === "insert" ? "Insert" : "Home";
  const ROWS = rowsOf(s);
  const H = picH(s);
  const TABBAR_Y = tabbarY(s);
  const STATUS_Y = statusY(s);
  let tx = 10;
  return (
    <>
      <div style={abs(0, 0, W, H, { background: X.frame, border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      {/* title bar */}
      <div style={abs(0, 0, W, TITLE_H, { background: X.brand, borderRadius: "8px 8px 0 0", display: "flex", alignItems: "center", gap: 8, padding: "0 10px", color: "#fff", fontSize: 12 })}>
        <span style={{ width: 18, height: 18, borderRadius: 3, background: "#fff", display: "grid", placeItems: "center" }}>
          <ExcelMark size={14} />
        </span>
        <span style={{ fontSize: 11.5, opacity: 0.95 }}>AutoSave</span>
        <span style={{ width: 26, height: 13, borderRadius: 7, border: "1.3px solid #fff", position: "relative" }}>
          <span style={{ position: "absolute", left: 2, top: 2, width: 7, height: 7, borderRadius: "50%", background: "#fff" }} />
        </span>
        <span style={{ display: "flex", color: "#fff" }}>{XI.save(16)}</span>
        <span style={{ display: "flex", color: "#fff" }}>{XI.undo(16)}</span>
      </div>
      <div style={abs(176, 6, 210, 18, { fontSize: 12, color: "#fff", whiteSpace: "nowrap", overflow: "hidden" })}>
        {s.file.replace(/\.xlsx$/i, "")} <span style={{ opacity: 0.9 }}>{"•"} {s.saved === false ? "Not saved" : "Saved"}</span>
      </div>
      <div style={abs(400, 5, 150, 20, { borderRadius: 4, background: "rgba(255,255,255,.88)", display: "flex", alignItems: "center", gap: 5, padding: "0 7px", fontSize: 11, color: X.text3 })}>
        {XI.search(12)} Search
      </div>
      <span style={abs(568, 6, 64, 18, { display: "flex", justifyContent: "space-between", color: "#fff", fontSize: 13, lineHeight: "18px" })}>
        <span>{"–"}</span>
        <span>{"□"}</span>
        <span>{"✕"}</span>
      </span>
      {/* ribbon tabs */}
      {tabNames.map((t) => {
        const w = t.length * 6.3 + 14;
        const x = tx;
        tx += w;
        const on = t === onTab;
        return (
          <span key={t} style={abs(x, TABS_Y + 3, w, 20, { fontSize: 11.5, color: on ? X.brandDark : X.text, fontWeight: on ? 600 : 400, textAlign: "center", lineHeight: "20px", borderBottom: on ? `2.5px solid ${X.brand}` : undefined })}>
            {t}
          </span>
        );
      })}
      <div style={abs(4, RIB_Y, W - 8, RIB_H, { background: "#fff", borderRadius: 6, border: "1px solid #e3e3e3" })} />
      <RibbonButtons which={s.ribbon ?? "home"} />
      {/* Name Box and formula bar */}
      <div style={abs(6, FB_Y, 80, FB_H, { background: "#fff", border: "1px solid #c8c8c8", fontSize: 12, color: X.text, padding: "2px 6px" })}>
        {colName(s, sc)}
        {rowNum(s, sr)}
      </div>
      <span style={abs(92, FB_Y + 2, 26, 18, { color: X.text3, fontSize: 12, fontStyle: "italic", textAlign: "center" })}>fx</span>
      <div style={abs(122, FB_Y, W - 128, FB_H, { background: "#fff", border: "1px solid #c8c8c8", fontSize: 12, color: X.text, padding: "2px 6px", whiteSpace: "nowrap", overflow: "hidden" })}>{formula}</div>
      {/* the grid */}
      <div style={abs(4, HEAD_Y, W - 8, HEAD_H + ROWS * ROW_H, { background: "#fff" })} />
      <div style={abs(4, HEAD_Y, RH, HEAD_H, { background: X.head, borderRight: `1px solid ${X.headLine}`, borderBottom: `1px solid ${X.headLine}` })} />
      {s.widths.map((w, c) => {
        const x = colX(s, c);
        if (x >= W - 4) return null;
        const on = c === sc;
        return (
          <span key={c} style={abs(x, HEAD_Y, Math.min(w, W - 4 - x), HEAD_H, { background: on ? X.selHead : X.head, borderRight: `1px solid ${X.headLine}`, borderBottom: on ? `2px solid ${X.brand}` : `1px solid ${X.headLine}`, fontSize: 11.5, color: on ? X.brandDark : X.text2, fontWeight: on ? 600 : 400, textAlign: "center", lineHeight: "19px" })}>
            {colName(s, c)}
          </span>
        );
      })}
      {gridRight < W - 4 && <span style={abs(gridRight, HEAD_Y, W - 4 - gridRight, HEAD_H, { background: X.head, borderBottom: `1px solid ${X.headLine}` })} />}
      {Array.from({ length: ROWS }, (_, r) => {
        const on = r === sr;
        return (
          <span key={r} style={abs(4, rowY(r), RH, ROW_H, { background: on ? X.selHead : X.head, borderRight: on ? `2px solid ${X.brand}` : `1px solid ${X.headLine}`, borderBottom: `1px solid ${X.headLine}`, fontSize: 11.5, color: on ? X.brandDark : X.text2, fontWeight: on ? 600 : 400, textAlign: "center", lineHeight: "20px" })}>
            {rowNum(s, r)}
          </span>
        );
      })}
      {/* lit row or column */}
      {s.rowLit !== undefined && <span style={abs(GX, rowY(s.rowLit), gridRight - GX, ROW_H, { background: X.selFill })} />}
      {s.colLit !== undefined && <span style={abs(colX(s, s.colLit), rowY(0), colW(s, s.colLit), ROWS * ROW_H, { background: X.selFill })} />}
      {/* gridlines */}
      {Array.from({ length: ROWS }, (_, r) => (
        <span key={`h${r}`} style={abs(GX, rowY(r) + ROW_H - 1, W - 4 - GX, 1, { background: X.grid })} />
      ))}
      {Array.from({ length: Math.max(cols, 1) + 6 }, (_, c) => {
        const x = c < cols ? colX(s, c + 1) - 1 : gridRight + (c - cols + 1) * 76 - 1;
        if (x >= W - 4) return null;
        return <span key={`v${c}`} style={abs(x, rowY(0), 1, ROWS * ROW_H, { background: X.grid })} />;
      })}
      {s.frozen && <span style={abs(GX, rowY(1) - 1, W - 4 - GX, 1.5, { background: "#8a8a8a" })} />}
      {/* cells coloured by a rule */}
      {(s.tints ?? []).map(([r, c, fill]) => (r < ROWS && c < cols ? <span key={`t${r}-${c}`} style={abs(colX(s, c), rowY(r), colW(s, c) - 1, ROW_H - 1, { background: fill })} /> : null))}
      {/* cells */}
      {s.grid.slice(0, ROWS).map((row, r) =>
        row.map((v, c) => {
          if (v === null || v === "" || c >= cols) return null;
          const x = colX(s, c);
          if (x >= W - 4) return null;
          const right = isNum(v);
          const head = r === 0;
          const tint = (s.tints ?? []).find(([tr, tc]) => tr === r && tc === c);
          return (
            <span key={`${r}-${c}`} style={abs(x + 3, rowY(r), Math.min(colW(s, c), W - 4 - x) - 6 - (s.filter && head ? 16 : 0), ROW_H, { fontFamily: CELLF, fontSize: 12.5, color: tint?.[3] ?? X.text, fontWeight: head ? 700 : 400, textAlign: right && !head ? "right" : "left", lineHeight: "20px", whiteSpace: "nowrap", overflow: "hidden" })}>
              {typeof v === "number" ? String(v) : v}
            </span>
          );
        }),
      )}
      {s.filter &&
        s.widths.map((w, c) => {
          const x = colX(s, c) + w - 17;
          if (x >= W - 20) return null;
          return (
            <span key={`f${c}`} style={abs(x, rowY(0) + 3, 14, 14, { border: "1px solid #b5b5b5", borderRadius: 2, background: "#fff", display: "grid", placeItems: "center", color: X.text2 })}>
              {XI.chevron(8)}
            </span>
          );
        })}
      {/* the cells a formula reads, boxed in colour as Excel does while you type it */}
      {(s.refs ?? []).map((f, i) => (
        <span key={`ref${i}`} style={abs(colX(s, f.at[1]), rowY(f.at[0]), colX(s, f.at[3] + 1) - colX(s, f.at[1]), (f.at[2] - f.at[0] + 1) * ROW_H, { border: `2px solid ${f.color}`, background: `${f.color}14` })} />
      ))}
      {s.chart && <ChartDrawing c={s.chart} />}
      {/* the selected cell */}
      <span style={abs(colX(s, sc) - 1, rowY(sr) - 1, colW(s, sc) + 2, ROW_H + 1, { border: `2px solid ${X.brand}` })} />
      <span style={abs(colX(s, sc) + colW(s, sc) - 3, rowY(sr) + ROW_H - 3, 6, 6, { background: X.brand, border: "1px solid #fff" })} />
      {/* sheet tabs */}
      <div style={abs(4, TABBAR_Y, W - 8, 22, { display: "flex", alignItems: "center", gap: 2, fontSize: 11.5, color: X.text2 })}>
        <span style={{ width: TAB_X0 - 6, boxSizing: "border-box", flex: "none", display: "flex", gap: 4, padding: "0 6px", color: X.text3 }}>
          {XI.chevronLeft(9)}
          {XI.chevronRight(9)}
        </span>
        {s.sheets.map((n, i) => (
          <span key={n} style={{ width: tabW(n), flex: "none", textAlign: "center", padding: "2px 0", borderRadius: 3, background: i === active ? "#fff" : "transparent", color: i === active ? X.brandDark : X.text2, fontWeight: i === active ? 600 : 400, borderBottom: i === active ? `2.5px solid ${X.brand}` : "2.5px solid transparent", whiteSpace: "nowrap" }}>{n}</span>
        ))}
        <span style={{ marginLeft: 4, flex: "none", width: 20, height: 20, display: "grid", placeItems: "center", color: X.text2 }}>{XI.plus(12)}</span>
      </div>
      {/* status bar */}
      <div style={abs(4, STATUS_Y, W - 8, 20, { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 8px", fontSize: 11, color: X.text2 })}>
        <span>Ready</span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {XI.normalView(13)} {XI.layoutView(13)} <span style={{ width: 70, height: 2, background: "#9a9a9a" }} /> 100%
        </span>
      </div>
    </>
  );
}

/* ── the numbered parts ────────────────────────────────────────────── */

export type SheetPartKey =
  | "file" | "saved" | "colEdge" | "save" | "undo" | "fileTab" | "ribbon" | "tabsRow" | "namebox" | "formulabar" | "letters" | "numbers"
  | "cell" | "fillHandle" | "row" | "column" | "headings" | "tabs" | "newsheet" | "sortAZ" | "sortZA" | "filter" | "filterArrow" | "freeze"
  | "autosum" | "condFmt" | "percent" | "accounting" | "chartColumn" | "recCharts" | "refs" | "tint" | "tint2" | "tint3" | "chart" | "chartTitle" | "bars";

type PartText = { name: string; what: string; side?: Side };

/* Each part has a way in: a lane inside the picture that crosses no words.
 * The leader line travels in the empty margin round the picture and comes
 * in square on, along that lane (the Figure's "elbow" route):
 *   - the title bar and the sheet tabs straight from above or below, where
 *     they sit right at the edge;
 *   - a cell along the gridline under its row, from the right, to its
 *     bottom-right corner (the fill handle), so it runs under the next
 *     cells' words, never through them;
 *   - a column along the gap under the grid, then a short way up into it;
 *   - a ribbon button along the thin gap above the ribbon (under the tab
 *     names) or below it (over the formula bar), then square into the
 *     button from that side. */
const LANE_ABOVE_RIBBON = RIB_Y - 1.5;
const LANE_BELOW_RIBBON = RIB_Y + RIB_H + 3;

type Geo = { at: [number, number]; box: [number, number, number, number]; side: Side; via?: [number, number][] };

/** Where each part is on a set-up picture, and its way in. */
function partGeometry(s: SheetSetup, k: SheetPartKey): Geo {
  const [sr, sc] = s.sel;
  const cx = colX(s, sc);
  const gridRight = Math.min(W - 4, colX(s, s.widths.length));
  const tabsW = s.sheets.reduce((a, n) => a + tabW(n) + 2, 0) - 2;
  const rowsAt = (s.rowLit ?? sr) as number;
  const colAt = (s.colLit ?? sc) as number;
  const ROWS = rowsOf(s);
  const GRID_BOTTOM = gridBottom(s);
  const TABBAR_Y = tabbarY(s);
  const LANE_UNDER_GRID = GRID_BOTTOM + 2;
  /* a ribbon button on the top row of buttons, entered from the gap above the ribbon, from the right */
  const fromAbove = (x: number, box: Geo["box"]): Geo => ({ at: [x, RIB_Y + 7], box, side: "right", via: [[x, LANE_ABOVE_RIBBON]] });
  /* a ribbon button, entered from below its row of buttons */
  const fromBelow = (x: number, box: Geo["box"], side: Side): Geo => ({ at: [x, RIB_Y + RIB_H - 3], box, side, via: [[x, LANE_BELOW_RIBBON]] });
  switch (k) {
    case "file":
      return { at: [196, 5], box: [174, 4, 214, 22], side: "top" };
    case "saved": {
      /* the word after the name: Saved, or Not saved */
      const x0 = 176 + Math.round(s.file.replace(/\.xlsx$/i, "").length * 6.6) + 10;
      return { at: [x0 + 14, 5], box: [x0 - 2, 4, 66, 22], side: "top" };
    }
    case "save":
      return { at: [136, 6], box: [126, 4, 20, 22], side: "top" };
    case "undo":
      return { at: [160, 6], box: [150, 4, 20, 22], side: "top" };
    case "fileTab":
      return { at: [10, 42], box: [8, TABS_Y + 2, 34, 22], side: "left" };
    case "tabsRow":
      return { at: [6, 42], box: [6, TABS_Y + 2, 430, 22], side: "left" };
    case "ribbon":
      return { at: [W - 6, RIB_Y + 26], box: [4, RIB_Y, W - 8, RIB_H], side: "right" };
    case "namebox":
      return { at: [6, FB_Y + 11], box: [6, FB_Y, 80, FB_H], side: "left" };
    case "formulabar":
      return { at: [W - 6, FB_Y + 11], box: [122, FB_Y, W - 128, FB_H], side: "right" };
    case "letters":
      return { at: [W - 6, HEAD_Y + 10], box: [GX, HEAD_Y, gridRight - GX, HEAD_H], side: "right" };
    case "numbers":
      return { at: [4, rowY(sr) + 10], box: [4, rowY(0), RH, ROWS * ROW_H], side: "left" };
    case "cell": {
      const [cr, cc] = s.spotAt ?? s.sel;
      return { at: [colX(s, cc) + colW(s, cc) + 1, rowY(cr) + ROW_H - 1], box: [colX(s, cc), rowY(cr), colW(s, cc), ROW_H], side: "right" };
    }
    case "fillHandle":
      return { at: [cx + colW(s, sc) + 1, rowY(sr) + ROW_H - 1], box: [cx, rowY(sr), colW(s, sc), ROW_H], side: "right" };
    case "row":
      return { at: [4, rowY(rowsAt) + 10], box: [4, rowY(rowsAt), gridRight - 4, ROW_H], side: "left" };
    case "column": {
      const mx = colX(s, colAt) + colW(s, colAt) / 2;
      return { at: [mx, GRID_BOTTOM - 7], box: [colX(s, colAt), HEAD_Y, colW(s, colAt), HEAD_H + ROWS * ROW_H], side: "right", via: [[mx, LANE_UNDER_GRID]] };
    }
    case "colEdge": {
      /* the line between this column's letter and the next one's, reached along the gap over the letters */
      const ex = colX(s, sc) + colW(s, sc);
      return { at: [ex, HEAD_Y + 5], box: [ex - 5, HEAD_Y, 10, HEAD_H], side: "right", via: [[ex, HEAD_Y - 3]] };
    }
    case "headings":
      return { at: [4, rowY(0) + 10], box: [GX, rowY(0), gridRight - GX, ROW_H], side: "left" };
    case "tabs":
      return { at: [TAB_X0 + Math.min(tabsW, 460) / 2, TABBAR_Y + 23], box: [TAB_X0, TABBAR_Y, Math.min(tabsW, 460), 22], side: "bottom" };
    case "newsheet":
      return { at: [TAB_X0 + tabsW + 16, TABBAR_Y + 20], box: [TAB_X0 + tabsW + 5, TABBAR_Y, 22, 22], side: "bottom" };
    case "sortAZ":
      return { at: [87, RIB_Y + 7], box: [78, RIB_Y + 4, 92, 22], side: "left", via: [[87, LANE_ABOVE_RIBBON]] };
    case "sortZA":
      return { at: [87, RIB_Y + 45], box: [78, RIB_Y + 26, 92, 22], side: "left", via: [[87, LANE_BELOW_RIBBON]] };
    case "filter":
      return fromBelow(249, [226, RIB_Y + 4, 46, RIB_H - 8], "right");
    case "filterArrow": {
      const x = colX(s, 1) + colW(s, 1) - 10;
      return { at: [x, rowY(0) + 3], box: [x - 8, rowY(0) + 2, 16, 16], side: "right", via: [[x, HEAD_Y + HEAD_H]] };
    }
    case "freeze":
      return fromBelow(314, [282, RIB_Y + 4, 172, RIB_H - 8], "right");
    case "autosum":
      return fromAbove(497, [488, RIB_Y + 5, 76, 22]);
    case "condFmt":
      return fromBelow(444, [408, RIB_Y + 4, 72, RIB_H - 8], "right");
    case "percent":
      return fromBelow(330, [319, RIB_Y + 27, 22, 22], "left");
    case "accounting":
      return fromBelow(308, [298, RIB_Y + 27, 22, 22], "left");
    case "chartColumn":
      return fromAbove(321, [310, RIB_Y + 5, 24, 22]);
    case "recCharts":
      return fromBelow(268, [230, RIB_Y + 4, 76, RIB_H - 8], "left");
    case "refs": {
      /* the coloured boxes round the cells a formula reads, reached up the column line on their right */
      const all = s.refs?.map((x) => x.at) ?? [[sr, sc, sr, sc] as [number, number, number, number]];
      const g0: [number, number, number, number] = [Math.min(...all.map((a) => a[0])), Math.min(...all.map((a) => a[1])), Math.max(...all.map((a) => a[2])), Math.max(...all.map((a) => a[3]))];
      const f = g0;
      /* The line runs up a column line from under the grid. Take the side
       * where nothing in the rows below sits against that line: a number
       * (drawn on the right of its cell) in the boxes' last column touches
       * their right edge; one in the column before them touches their left. */
      const numBelow = (col: number) => col >= 0 && s.grid.slice(f[2] + 1, ROWS).some((row) => row[col] !== null && row[col] !== undefined && isNum(row[col] as string | number));
      const under = sc >= g0[1] && sc <= f[3] && sr > f[2];
      const useLeft = under || (numBelow(f[3]) && !numBelow(g0[1] - 1));
      const right = colX(s, f[3] + 1);
      const ex = useLeft ? colX(s, g0[1]) : right;
      return { at: [ex, rowY(f[2]) + ROW_H + 1], box: [colX(s, g0[1]), rowY(Math.min(g0[0], f[0])), right - colX(s, g0[1]), (Math.max(g0[2], f[2]) - Math.min(g0[0], f[0]) + 1) * ROW_H], side: "right", via: [[ex, LANE_UNDER_GRID]] };
    }
    case "tint":
    case "tint2":
    case "tint3": {
      const [tr, tc] = s.tints?.[k === "tint" ? 0 : k === "tint2" ? 1 : 2] ?? [sr, sc];
      const tx = colX(s, tc);
      return { at: [tx + colW(s, tc) + 1, rowY(tr) + ROW_H - 1], box: [tx, rowY(tr), colW(s, tc), ROW_H], side: "right" };
    }
    case "chart": {
      const c = s.chart!;
      return { at: [c.x + c.w, c.y + c.h - 30], box: [c.x, c.y, c.w, c.h], side: "right" };
    }
    case "chartTitle": {
      const c = s.chart!;
      const half = Math.min(c.w / 2 - 10, c.title.length * 4.1 + 8);
      return { at: [c.x + c.w / 2 + half, c.y + 19], box: [c.x + c.w / 2 - half, c.y + 6, half * 2, 26], side: "right" };
    }
    case "bars": {
      const c = s.chart!;
      /* the last (right-hand) bar, from the chart's empty right margin */
      return { at: [c.x + c.w * 0.93, c.y + c.h * 0.55], box: [c.x + 40, c.y + 40, c.w - 52, c.h - 70], side: "right" };
    }
  }
}

/** Number and place the parts a figure shows, in the order given. Each
 *  part comes in from the side its lane opens on. */
export function sheetParts(s: SheetSetup, list: [SheetPartKey, PartText][]): FigPart[] {
  return list.map(([k, t], i) => {
    const g = partGeometry(s, k);
    return { k, n: i + 1, name: t.name, what: t.what, at: g.at, side: g.side, box: g.box, via: g.via };
  });
}

export function SheetFigure({ s, parts, focus, caption, label }: { s: SheetSetup; parts: FigPart[]; focus?: string[]; caption?: string; label: string }) {
  return (
    <Figure caption={caption ? `${CAP_EXCEL} ${caption}` : CAP_EXCEL} width={W} height={picH(s)} parts={parts} focus={focus} label={label} route="elbow">
      <SheetPicture s={s} />
    </Figure>
  );
}

/* ── for the quick checks: a picture with spots to pick ────────────── */

export type SpotProps = { pick: (id: string) => void; marks: Record<string, "right" | "wrong"> };

const area = (b: readonly number[]) => b[2] * b[3];

/** The sheet picture with clickable spots over chosen parts. */
export function SheetSpot({ s, spots, pick, marks }: SpotProps & { s: SheetSetup; spots: SheetPartKey[] }) {
  const k = 0.82;
  const H = picH(s);
  return (
    <div style={{ width: "100%", maxWidth: W * k, overflow: "hidden" }}>
      <div style={{ position: "relative", width: W * k, height: H * k }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0" }}>
          <SheetPicture s={s} />
          {spots.map((id) => {
            const b = partGeometry(s, id).box;
            /* A small spot inside a big one (a cell in the heading row) sits
             * on top, so it can be clicked; the big one is clicked round it. */
            const z = spots.filter((o) => o !== id && area(partGeometry(s, o).box) > area(b)).length + 1;
            return (
              <button
                key={id}
                type="button"
                aria-label={id}
                className="dr2-spotbtn"
                data-mark={marks[id]}
                onClick={() => pick(id)}
                style={{ position: "absolute", zIndex: z, left: b[0] - 3, top: b[1] - 3, width: b[2] + 6, height: b[3] + 6, background: "rgba(255,255,255,0.01)", border: "2px dashed rgba(16,124,65,.55)", borderRadius: 6, padding: 0 }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── the stock list and delivery sheets the figures show ───────────── */

export const STOCK_AISLE_A: (string | number)[][] = [
  ["Item", "Boxes", "Location", "Counted by"],
  ["Plain flour 25kg", 60, "A-01", "SP"],
  ["Sugar 25kg", 32, "A-02", "SP"],
  ["Rice 10kg", 28, "A-03", "SP"],
  ["Cooking oil 20L", 14, "A-04", "SP"],
  ["Salt 25kg", 9, "A-05", "SP"],
  ["Pasta 5kg", 41, "A-06", "SP"],
  ["Tinned tomatoes", 75, "A-07", "SP"],
];
export const STOCK_WIDTHS = [150, 70, 84, 96];

export const DELIVERY_GRID: (string | number)[][] = [
  ["Date", "Delivery note", "Supplier", "Item", "Number expected", "Number received"],
  ["30/11/2026", "DN-40971", "Kent Flour Mills", "Plain flour 25kg", 40, 40],
  ["30/11/2026", "DN-77902", "Harlow Packaging", "Pallet wrap", 12, 10],
  ["30/11/2026", "DN-11705", "Brightwater Cups", "Paper cups (case of 500)", 30, 30],
];
export const DELIVERY_WIDTHS = [74, 84, 112, 112, 104, 104];
