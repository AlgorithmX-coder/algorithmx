"use client";

/* The classic ribbon for each tab. Home is complete and working; Insert,
 * Data, View, Formulas, Page Layout and the chart and table tabs work where
 * the course needs them. A button this practice copy does not carry out
 * opens a short note on what it does at work, never a dead click. When the
 * window is narrow the groups fold up the way Excel's do. */

import { memo, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSim } from "../ctx";
import type { MenuItem } from "../types";
import { addr } from "./addr";
import { FUNCTIONS } from "./formula";
import { XI } from "./xlIcons";
import { CF_LOOKS, TABLE_STYLES, effectiveFmt, compute, valueOf, type Style } from "./workbook";
import { fmtLabel, formatValue, type NumFmt } from "./values";
import type { ExcelState, XlTab } from "./state";

/** Tick boxes act on click: inside the scaled simulator a mouse click on a
 * tick box does not always reach React as a change, a click always does. */
const noop = () => undefined;
type Ctl = ReturnType<typeof useSim>["ctl"];

export const FONTS = ["Aptos Narrow", "Aptos", "Aptos Display", "Arial", "Calibri", "Cambria", "Georgia", "Segoe UI", "Times New Roman", "Verdana"];
export const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
export const THEME = [
  ["#FFFFFF", "#000000", "#E8E8E8", "#0E2841", "#156082", "#E97132", "#196B24", "#0F9ED5", "#A02B93", "#4EA72E"],
  ["#F2F2F2", "#7F7F7F", "#D0D0D0", "#C0D5ED", "#C1E4F5", "#FBE2D5", "#C1F0C8", "#CAEEFB", "#F2CEEF", "#D9F2D0"],
  ["#D9D9D9", "#595959", "#AEAEAE", "#83A6D9", "#83CBEB", "#F7C7AC", "#83E28E", "#95DCF7", "#E59EDD", "#B4E5A2"],
  ["#BFBFBF", "#404040", "#747474", "#4675C4", "#45B0E1", "#F1A983", "#47D359", "#61CBF3", "#D86DCB", "#8ED973"],
  ["#A6A6A6", "#262626", "#3A3A3A", "#1A3561", "#104862", "#C04F15", "#124F1A", "#0B76A0", "#782170", "#3A7D22"],
];
export const STANDARD = ["#C00000", "#FF0000", "#FFC000", "#FFFF00", "#92D050", "#00B050", "#00B0F0", "#0070C0", "#002060", "#7030A0"];

type Pop = { kind: "fill" | "font" | "tables" | "styles" | "numfmt"; x: number; y: number } | null;

type ToDesign = (x: number, y: number) => { x: number; y: number };

/** What the ribbon shows, so it is drawn again only when that changes
 * (not on every arrow key). */
function ribbonSig(x: ExcelState): string {
  const sh = x.wb.sheets[x.wb.active];
  const a = x.sel[sh.id]?.active ?? { r: 0, c: 0 };
  const cell = sh.cells[addr(a.r, a.c)];
  const fmt = effectiveFmt(x.wb, x.wb.active, a.r, a.c);
  const table = sh.tables.find((t) => a.r >= t.range.r0 && a.r <= t.range.r1 && a.c >= t.range.c0 && a.c <= t.range.c1);
  const chart = sh.charts.find((c) => c.id === x.chartSel);
  return [x.wb.active, JSON.stringify(cell?.s ?? null), JSON.stringify(fmt ?? null), x.undo.length > 0, x.redo.length > 0, !!x.painter, JSON.stringify(x.view), !!sh.filter, chart ? JSON.stringify([chart.id, chart.kind, chart.legend, chart.title]) : "", x.zoom, !!sh.freeze, table?.name ?? "", x.protectedView, x.wb.sheets.length].join("|");
}

export const Ribbon = memo(RibbonImpl, (p, q) => p.id === q.id && p.tab === q.tab && p.ctl === q.ctl && ribbonSig(p.x) === ribbonSig(q.x));

function RibbonImpl({ id, x, tab, ctl, toDesign }: { id: string; x: ExcelState; tab: XlTab; ctl: Ctl; toDesign: ToDesign }) {
  const xl = ctl.excel;
  const ref = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(0);
  const [pop, setPop] = useState<Pop>(null);
  const [lastFill, setLastFill] = useState("#FFFF00");
  const [lastFont, setLastFont] = useState("#FF0000");

  const [width, setWidth] = useState(0);
  /* When the ribbon's width changes, start unfolded and fold again. */
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setWidth((w) => {
        if (Math.abs(w - el.clientWidth) > 1) {
          setLevel(0);
          return el.clientWidth;
        }
        return w;
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => setLevel(0), [tab]);
  /* Fold one more step per render until it fits, as Excel's groups fold. */
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth + 1 && level < 7) setLevel(level + 1);
  }, [level, width, tab]);

  const sh = x.wb.sheets[x.wb.active];
  const sel = x.sel[sh.id] ?? { ranges: [{ r0: 0, c0: 0, r1: 0, c1: 0 }], active: { r: 0, c: 0 }, anchor: { r: 0, c: 0 } };
  const cell = sh.cells[addr(sel.active.r, sel.active.c)];
  const st: Style = cell?.s ?? {};
  const fmt = effectiveFmt(x.wb, x.wb.active, sel.active.r, sel.active.c);
  const note = (title: string, body: string) => xl.message(id, title, body, undefined, "info");
  const below = (e: React.MouseEvent, items: MenuItem[], name: string) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.bottom);
    ctl.openMenu({ name, x: p.x, y: p.y + 2, dropdown: true, items });
  };
  const popAt = (e: React.MouseEvent, kind: NonNullable<Pop>["kind"]) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const host = ref.current!.closest(".xl")!.getBoundingClientRect();
    const k = (ref.current!.offsetWidth || 1) / (ref.current!.getBoundingClientRect().width || 1);
    setPop((p) => (p?.kind === kind ? null : { kind, x: (r.left - host.left) * k, y: (r.bottom - host.top) * k + 2 }));
  };
  const props = { id, x, ctl, st, fmt, note, below, popAt, level, lastFill, lastFont, toDesign };

  let body: ReactNode;
  switch (tab) {
    case "home":
      body = <HomeTab {...props} />;
      break;
    case "insert":
      body = <InsertTab {...props} />;
      break;
    case "draw":
      body = <DrawTab {...props} />;
      break;
    case "pageLayout":
      body = <PageLayoutTab {...props} />;
      break;
    case "formulas":
      body = <FormulasTab {...props} />;
      break;
    case "data":
      body = <DataTab {...props} />;
      break;
    case "review":
      body = <ReviewTab {...props} />;
      break;
    case "view":
      body = <ViewTab {...props} />;
      break;
    case "help":
      body = <HelpTab {...props} />;
      break;
    case "chartDesign":
      body = <ChartDesignTab {...props} />;
      break;
    case "format":
      body = <FormatTab {...props} />;
      break;
    case "tableDesign":
      body = <TableDesignTab {...props} />;
      break;
    default:
      body = null;
  }

  return (
    <div className="xl-ribbon-wrap">
      <div className="xl-ribbon" ref={ref} data-level={level} data-sim={`excel.ribbon.${tab}`}>
        {body}
        <button className="xl-rb-collapse" aria-label="Ribbon display options" onClick={() => note("Ribbon display options", "These choose whether the ribbon is always shown, shown as tabs only, or hidden until you need it.")}>
          {XI.chevron(9)}
        </button>
      </div>
      {pop && (
        <>
          <div className="xl-pop-back" onPointerDown={() => setPop(null)} />
          <div className="xl-pop" style={{ left: pop.x, top: pop.y }} data-sim={`excel.pop.${pop.kind}`}>
            {(pop.kind === "fill" || pop.kind === "font") && (
              <Palette
                kind={pop.kind}
                pick={(c) => {
                  setPop(null);
                  if (pop.kind === "fill") {
                    if (c) setLastFill(c);
                    xl.style(id, "fill", { fill: c ?? undefined }, c);
                  } else {
                    if (c) setLastFont(c);
                    xl.style(id, "fontColor", { color: c ?? undefined }, c);
                  }
                }}
              />
            )}
            {pop.kind === "tables" && (
              <div className="xl-gallery">
                <div className="xl-gal-h">Medium</div>
                <div className="xl-gal-grid">
                  {Object.entries(TABLE_STYLES).map(([name, t]) => (
                    <button
                      key={name}
                      className="xl-tstyle"
                      title={t.label}
                      data-sim={`excel.tableStyle.${name}`}
                      onClick={() => {
                        setPop(null);
                        xl.openTableDialog(id, name);
                      }}
                    >
                      <svg width="58" height="42" viewBox="0 0 58 42" aria-hidden="true">
                        <rect x="0.5" y="0.5" width="57" height="41" fill="#fff" stroke="#d0d0d0" />
                        <rect x="1" y="1" width="56" height="8" fill={t.head} stroke={t.head === "#FFFFFF" ? "#000" : "none"} strokeWidth="0.5" />
                        {[1, 3].map((k) => (
                          <rect key={k} x="1" y={1 + k * 8} width="56" height="8" fill={t.band} />
                        ))}
                        {[9, 17, 25, 33].map((yy) => (
                          <line key={yy} x1="1" x2="57" y1={yy} y2={yy} stroke="#ffffff" strokeWidth="0.6" />
                        ))}
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {pop.kind === "styles" && (
              <div className="xl-gallery">
                {[
                  ["Good, Bad and Neutral", ["Normal", "Bad", "Good", "Neutral"]],
                  ["Data and Model", ["Calculation", "Check Cell", "Input", "Note"]],
                  ["Titles and Headings", ["Heading 1", "Heading 2", "Title", "Total"]],
                  ["Number Format", ["Comma", "Currency", "Percent"]],
                ].map(([h, names]) => (
                  <div key={h as string}>
                    <div className="xl-gal-h">{h}</div>
                    <div className="xl-gal-grid">
                      {(names as string[]).map((n) => (
                        <button
                          key={n}
                          className="xl-cstyle"
                          data-style={n}
                          data-sim={`excel.cellStyle.${n}`}
                          onClick={() => {
                            setPop(null);
                            xl.cellStyle(id, n);
                          }}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {pop.kind === "numfmt" && <NumFormats id={id} x={x} ctl={ctl} done={() => setPop(null)} />}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- building blocks ---------- */

export function Group({ label, launch, children, sim, className }: { label: string; launch?: () => void; children: ReactNode; sim?: string; className?: string }) {
  return (
    <div className={`xl-group ${className ?? ""}`} data-sim={sim}>
      <div className="xl-group-body">{children}</div>
      <div className="xl-group-label">
        {label}
        {launch && (
          <button className="xl-launch" aria-label={`${label} settings`} onClick={launch}>
            {XI.launcher(9)}
          </button>
        )}
      </div>
    </div>
  );
}

export function Big({ icon, label, sim, onClick, drop, on, disabled }: { icon: ReactNode; label: ReactNode; sim: string; onClick?: (e: React.MouseEvent) => void; drop?: (e: React.MouseEvent) => void; on?: boolean; disabled?: boolean }) {
  if (drop && onClick) {
    return (
      <div className="xl-big xl-big-split" data-on={on || undefined}>
        <button className="xl-big-top" data-sim={sim} onClick={onClick} disabled={disabled}>
          {icon}
        </button>
        <button className="xl-big-bottom" data-sim={`${sim}.more`} onClick={drop} disabled={disabled}>
          <span>{label}</span>
          {XI.chevron(8)}
        </button>
      </div>
    );
  }
  return (
    <button className="xl-big" data-sim={sim} data-on={on || undefined} onClick={onClick ?? drop} disabled={disabled}>
      {icon}
      <span className="xl-big-label">
        {label}
        {drop && <span className="xl-big-chev">{XI.chevron(8)}</span>}
      </span>
    </button>
  );
}

export function Small({ icon, label, sim, onClick, drop, on, title, disabled }: { icon?: ReactNode; label?: ReactNode; sim: string; onClick?: (e: React.MouseEvent) => void; drop?: (e: React.MouseEvent) => void; on?: boolean; title?: string; disabled?: boolean }) {
  if (drop && onClick) {
    return (
      <span className="xl-small-split" data-on={on || undefined}>
        <button className="xl-small" data-sim={sim} title={title} aria-label={title ?? (typeof label === "string" ? label : undefined)} onClick={onClick} disabled={disabled}>
          {icon}
          {label && <span>{label}</span>}
        </button>
        <button className="xl-small-drop" data-sim={`${sim}.more`} aria-label={`${title ?? label} options`} onClick={drop} disabled={disabled}>
          {XI.chevron(8)}
        </button>
      </span>
    );
  }
  return (
    <button className="xl-small" data-sim={sim} data-on={on || undefined} title={title} aria-label={title ?? (typeof label === "string" ? label : undefined)} onClick={onClick ?? drop} disabled={disabled}>
      {icon}
      {label && <span>{label}</span>}
      {drop && <span className="xl-small-chev">{XI.chevron(8)}</span>}
    </button>
  );
}

function Palette({ kind, pick }: { kind: "fill" | "font"; pick: (c: string | null) => void }) {
  return (
    <div className="xl-palette">
      {kind === "font" && (
        <button className="xl-pal-wide" onClick={() => pick(null)}>
          <i style={{ background: "#000" }} /> Automatic
        </button>
      )}
      <div className="xl-pal-h">Theme Colours</div>
      <div className="xl-pal-grid">
        {THEME[0].map((c) => (
          <button key={c} className="xl-sw" style={{ background: c }} title={c} data-sim={`excel.colour.${c}`} onClick={() => pick(c)} />
        ))}
      </div>
      <div className="xl-pal-grid xl-pal-tints">
        {THEME.slice(1).flat().map((c, i) => (
          <button key={`${c}${i}`} className="xl-sw" style={{ background: c }} title={c} data-sim={`excel.colour.${c}`} onClick={() => pick(c)} />
        ))}
      </div>
      <div className="xl-pal-h">Standard Colours</div>
      <div className="xl-pal-grid">
        {STANDARD.map((c) => (
          <button key={c} className="xl-sw" style={{ background: c }} title={c} data-sim={`excel.colour.${c}`} onClick={() => pick(c)} />
        ))}
      </div>
      {kind === "fill" && (
        <button className="xl-pal-wide" data-sim="excel.colour.none" onClick={() => pick(null)}>
          No Fill
        </button>
      )}
      <button className="xl-pal-wide" onClick={() => pick(kind === "fill" ? "#FFFF00" : "#FF0000")}>
        More Colours...
      </button>
    </div>
  );
}

const NUMFMTS: { label: string; fmt: NumFmt }[] = [
  { label: "General", fmt: { type: "general" } },
  { label: "Number", fmt: { type: "number", dp: 2 } },
  { label: "Currency", fmt: { type: "currency", dp: 2 } },
  { label: "Accounting", fmt: { type: "accounting", dp: 2 } },
  { label: "Short Date", fmt: { type: "shortDate" } },
  { label: "Long Date", fmt: { type: "longDate" } },
  { label: "Time", fmt: { type: "time" } },
  { label: "Percentage", fmt: { type: "percent", dp: 2 } },
  { label: "Fraction", fmt: { type: "fraction" } },
  { label: "Scientific", fmt: { type: "scientific", dp: 2 } },
  { label: "Text", fmt: { type: "text" } },
];

function NumFormats({ id, x, done, ctl }: { id: string; x: ExcelState; done: () => void; ctl: Ctl }) {
  const sh = x.wb.sheets[x.wb.active];
  const sel = x.sel[sh.id] ?? { active: { r: 0, c: 0 } };
  const v = valueOf(x.wb, compute(x.wb, ctl.excel.today()), x.wb.active, sel.active.r, sel.active.c);
  return (
    <div className="xl-nf">
      {NUMFMTS.map((n) => (
        <button
          key={n.label}
          className="xl-nf-row"
          data-sim={`excel.numfmt.${n.label}`}
          onClick={() => {
            done();
            ctl.excel.numberFormat(id, n.fmt);
          }}
        >
          <span className="xl-nf-ico">{n.label === "General" ? "123" : n.label === "Number" ? "12" : n.label === "Currency" ? "£" : n.label === "Accounting" ? "£" : n.label.includes("Date") ? "▦" : n.label === "Time" ? "◷" : n.label === "Percentage" ? "%" : n.label === "Fraction" ? "½" : n.label === "Scientific" ? "10²" : "ab"}</span>
          <span className="xl-nf-text">
            <b>{n.label}</b>
            <small>{typeof v === "number" ? formatValue(v, n.fmt) : typeof v === "string" && v ? v : n.label === "General" || n.label === "Text" ? "No specific format" : ""}</small>
          </span>
        </button>
      ))}
      <button className="xl-nf-more" onClick={() => {
        done();
        ctl.info("formatCells");
      }}>
        More Number Formats...
      </button>
    </div>
  );
}

interface TabProps {
  id: string;
  x: ExcelState;
  ctl: Ctl;
  st: Style;
  fmt: NumFmt | undefined;
  note: (t: string, b: string) => void;
  below: (e: React.MouseEvent, items: MenuItem[], name: string) => void;
  popAt: (e: React.MouseEvent, kind: NonNullable<Pop>["kind"]) => void;
  level: number;
  lastFill: string;
  lastFont: string;
  toDesign: ToDesign;
}

/* ---------- Home ---------- */

function HomeTab({ id, x, ctl, st, fmt, note, below, popAt, level, lastFill, lastFont, toDesign }: TabProps) {
  const xl = ctl.excel;
  const pasteMenu = (canPaste = ctl.get().clip?.kind === "text"): MenuItem[] => [
    { id: "p.all", label: "Paste", shortcut: "Ctrl+V", disabled: !canPaste, run: () => xl.paste(id, "all") },
    { id: "p.formulas", label: "Formulas", disabled: !canPaste, run: () => xl.paste(id, "formulas") },
    { id: "p.noBorders", label: "No Borders", disabled: !canPaste, run: () => xl.paste(id, "noBorders") },
    { id: "p.widths", label: "Keep Source Column Widths", disabled: !canPaste, run: () => xl.paste(id, "widths") },
    { id: "p.transpose", label: "Transpose", disabled: !canPaste, run: () => xl.paste(id, "transpose") },
    { id: "s1", sep: true },
    { id: "p.values", label: "Paste Values", disabled: !canPaste, run: () => xl.paste(id, "values") },
    { id: "p.formats", label: "Formatting", disabled: !canPaste, run: () => xl.paste(id, "formats") },
    { id: "s2", sep: true },
    { id: "p.special", label: "Paste Special...", disabled: !canPaste, run: () => note("Paste Special", "Paste Special picks exactly what to paste: values, formulas or formats. The most used ones are in this list too: Paste Values and Formatting.") },
  ];
  const fontSize = st.size ?? 11;
  return (
    <>
      {level < 3 && (
        <Group label="Undo" sim="excel.group.undo">
          <div className="xl-col">
            <Small icon={XI.undo(16)} sim="excel.rb.undo" title="Undo (Ctrl+Z)" onClick={() => xl.undo(id)} disabled={!x.undo.length} />
            <Small icon={XI.redo(16)} sim="excel.rb.redo" title="Redo (Ctrl+Y)" onClick={() => xl.redo(id)} disabled={!x.redo.length} />
          </div>
        </Group>
      )}
      <Group label="Clipboard" launch={() => note("Clipboard", "The Clipboard pane keeps the last things you copied, so you can paste an older one.")} sim="excel.group.clipboard">
        <Big icon={XI.paste(32)} label="Paste" sim="excel.rb.paste" onClick={() => xl.paste(id)} drop={(e) => below(e, pasteMenu(), "excel.paste")} />
        <div className="xl-col">
          <Small icon={XI.cut(16)} sim="excel.rb.cut" title="Cut (Ctrl+X)" label={level < 2 ? undefined : undefined} onClick={() => xl.copy(id, true)} />
          <Small icon={XI.copy(16)} sim="excel.rb.copy" title="Copy (Ctrl+C)" onClick={() => xl.copy(id)} drop={(e) => below(e, [{ id: "copy", label: "Copy", run: () => xl.copy(id) }, { id: "pic", label: "Copy as Picture...", run: () => note("Copy as Picture", "Copy as Picture copies the cells as an image, for pasting into a document where they should not change.") }], "excel.copyMenu")} />
          <Small icon={XI.painter(16)} sim="excel.rb.painter" title="Format Painter" on={!!x.painter} onClick={() => xl.startPainter(id)} />
        </div>
      </Group>
      <Group label="Font" launch={() => ctl.info("formatCells")} sim="excel.group.font">
        <div className="xl-col xl-col-font">
          <div className="xl-row">
            <Combo ctl={ctl} toDesign={toDesign} sim="excel.rb.fontName" value={st.font ?? "Aptos Narrow"} width={118} items={FONTS} onPick={(f) => xl.style(id, "font", { font: f === "Aptos Narrow" ? undefined : f }, f)} itemStyle={(f) => ({ fontFamily: `"${f}"` })} />
            <Combo ctl={ctl} toDesign={toDesign} sim="excel.rb.fontSize" value={String(fontSize)} width={46} items={SIZES.map(String)} onPick={(v) => {
              const n = Number(v);
              if (n > 0 && n <= 409) xl.style(id, "fontSize", { size: n === 11 ? undefined : n }, n);
            }} />
            <Small icon={XI.growFont(16)} sim="excel.rb.growFont" title="Increase Font Size" onClick={() => xl.fontSize(id, 1)} />
            <Small icon={XI.shrinkFont(16)} sim="excel.rb.shrinkFont" title="Decrease Font Size" onClick={() => xl.fontSize(id, -1)} />
          </div>
          <div className="xl-row">
            <Small icon={XI.bold(16)} sim="excel.rb.bold" title="Bold (Ctrl+B)" on={!!st.b} onClick={() => xl.toggle(id, "b")} />
            <Small icon={XI.italic(16)} sim="excel.rb.italic" title="Italic (Ctrl+I)" on={!!st.i} onClick={() => xl.toggle(id, "i")} />
            <Small icon={XI.underline(16)} sim="excel.rb.underline" title="Underline (Ctrl+U)" on={!!st.u} onClick={() => xl.toggle(id, "u")} drop={(e) => below(e, [{ id: "u1", label: "Underline", run: () => xl.toggle(id, "u") }, { id: "u2", label: "Double Underline", run: () => xl.toggle(id, "u") }], "excel.underline")} />
            <span className="xl-vsep" />
            <Small
              icon={XI.borders(16)}
              sim="excel.rb.borders"
              title="Bottom Border"
              onClick={() => xl.borders(id, "bottom")}
              drop={(e) =>
                below(
                  e,
                  [
                    { id: "b.bottom", label: "Bottom Border", run: () => xl.borders(id, "bottom") },
                    { id: "b.top", label: "Top Border", run: () => xl.borders(id, "top") },
                    { id: "b.left", label: "Left Border", run: () => xl.borders(id, "left") },
                    { id: "b.right", label: "Right Border", run: () => xl.borders(id, "right") },
                    { id: "s1", sep: true },
                    { id: "b.none", label: "No Border", run: () => xl.borders(id, "none") },
                    { id: "b.all", label: "All Borders", run: () => xl.borders(id, "all") },
                    { id: "b.outside", label: "Outside Borders", run: () => xl.borders(id, "outside") },
                    { id: "b.thickBox", label: "Thick Outside Borders", run: () => xl.borders(id, "thickOutside") },
                    { id: "s2", sep: true },
                    { id: "b.double", label: "Bottom Double Border", run: () => xl.borders(id, "bottomDouble") },
                    { id: "b.thick", label: "Thick Bottom Border", run: () => xl.borders(id, "thickBottom") },
                    { id: "b.tb", label: "Top and Bottom Border", run: () => xl.borders(id, "topBottom") },
                  ],
                  "excel.borders",
                )
              }
            />
            <span className="xl-vsep" />
            <Small icon={XI.fillColor(lastFill, 16)} sim="excel.rb.fill" title="Fill Colour" onClick={() => xl.style(id, "fill", { fill: lastFill }, lastFill)} drop={(e) => popAt(e, "fill")} />
            <Small icon={XI.fontColor(lastFont, 16)} sim="excel.rb.fontColor" title="Font Colour" onClick={() => xl.style(id, "fontColor", { color: lastFont }, lastFont)} drop={(e) => popAt(e, "font")} />
          </div>
        </div>
      </Group>
      <Group label="Alignment" launch={() => ctl.info("formatCells")} sim="excel.group.alignment">
        <div className="xl-col xl-col-align">
          <div className="xl-row">
            <Small icon={XI.alignTop(16)} sim="excel.rb.alignTop" title="Top Align" on={st.v === "top"} onClick={() => xl.style(id, "valign", { v: "top" })} />
            <Small icon={XI.alignMiddle(16)} sim="excel.rb.alignMiddle" title="Middle Align" on={st.v === "middle"} onClick={() => xl.style(id, "valign", { v: "middle" })} />
            <Small icon={XI.alignBottom(16)} sim="excel.rb.alignBottom" title="Bottom Align" on={!st.v || st.v === "bottom"} onClick={() => xl.style(id, "valign", { v: undefined }, "bottom")} />
            <Small icon={XI.orientation(16)} sim="excel.rb.orientation" title="Orientation" drop={(e) => below(e, [{ id: "o1", label: "Angle Counterclockwise", run: () => note("Orientation", "Orientation turns the text in a cell, for narrow column headings.") }, { id: "o2", label: "Vertical Text", run: () => note("Orientation", "Orientation turns the text in a cell, for narrow column headings.") }], "excel.orientation")} />
            <Small icon={XI.wrap(16)} label={level < 4 ? "Wrap Text" : undefined} sim="excel.rb.wrap" title="Wrap Text" on={!!st.wrap} onClick={() => xl.toggle(id, "wrap")} />
          </div>
          <div className="xl-row">
            <Small icon={XI.alignLeft(16)} sim="excel.rb.alignLeft" title="Align Left" on={st.h === "left"} onClick={() => xl.style(id, "align", { h: st.h === "left" ? undefined : "left" }, "left")} />
            <Small icon={XI.alignCenter(16)} sim="excel.rb.alignCenter" title="Centre" on={st.h === "center"} onClick={() => xl.style(id, "align", { h: st.h === "center" ? undefined : "center" }, "center")} />
            <Small icon={XI.alignRight(16)} sim="excel.rb.alignRight" title="Align Right" on={st.h === "right"} onClick={() => xl.style(id, "align", { h: st.h === "right" ? undefined : "right" }, "right")} />
            <Small icon={XI.indentDec(16)} sim="excel.rb.indentDec" title="Decrease Indent" onClick={() => xl.style(id, "indent", { indent: Math.max(0, (st.indent ?? 0) - 1) || undefined }, Math.max(0, (st.indent ?? 0) - 1))} />
            <Small icon={XI.indentInc(16)} sim="excel.rb.indentInc" title="Increase Indent" onClick={() => xl.style(id, "indent", { indent: (st.indent ?? 0) + 1, h: "left" }, (st.indent ?? 0) + 1)} />
            <Small
              icon={XI.merge(16)}
              label={level < 4 ? "Merge & Centre" : undefined}
              sim="excel.rb.merge"
              title="Merge & Centre"
              onClick={() => xl.merge(id, "center")}
              drop={(e) =>
                below(
                  e,
                  [
                    { id: "m.c", label: "Merge & Centre", run: () => xl.merge(id, "center") },
                    { id: "m.a", label: "Merge Across", run: () => xl.merge(id, "across") },
                    { id: "m.m", label: "Merge Cells", run: () => xl.merge(id, "cells") },
                    { id: "m.u", label: "Unmerge Cells", run: () => xl.merge(id, "unmerge") },
                  ],
                  "excel.merge",
                )
              }
            />
          </div>
        </div>
      </Group>
      <Group label="Number" launch={() => ctl.info("formatCells")} sim="excel.group.number">
        <div className="xl-col">
          <div className="xl-row">
            <button className="xl-combo xl-combo-nf" data-sim="excel.rb.numberFormat" style={{ width: 132 }} onClick={(e) => popAt(e, "numfmt")}>
              <span>{fmtLabel(fmt)}</span>
              {XI.chevron(8)}
            </button>
          </div>
          <div className="xl-row">
            <Small
              icon={XI.accounting(16)}
              sim="excel.rb.accounting"
              title="Accounting Number Format"
              onClick={() => xl.numberFormat(id, { type: "accounting", dp: 2 })}
              drop={(e) => below(e, [{ id: "gbp", label: "£ English (United Kingdom)", run: () => xl.numberFormat(id, { type: "accounting", dp: 2 }) }, { id: "cur", label: "Currency (£1,234.50)", run: () => xl.numberFormat(id, { type: "currency", dp: 2 }) }, { id: "more", label: "More Accounting Formats...", run: () => ctl.info("formatCells") }], "excel.accounting")}
            />
            <Small icon={XI.percent(16)} sim="excel.rb.percent" title="Percent Style (Ctrl+Shift+%)" onClick={() => xl.numberFormat(id, { type: "percent", dp: 0 })} />
            <Small icon={XI.comma(16)} sim="excel.rb.comma" title="Comma Style" onClick={() => xl.numberFormat(id, { type: "accounting", dp: 2, symbol: "" })} />
            <span className="xl-vsep" />
            <Small icon={XI.incDec(16)} sim="excel.rb.incDecimal" title="Increase Decimal" onClick={() => xl.decimals(id, 1)} />
            <Small icon={XI.decDec(16)} sim="excel.rb.decDecimal" title="Decrease Decimal" onClick={() => xl.decimals(id, -1)} />
          </div>
        </div>
      </Group>
      <Group label="Styles" sim="excel.group.styles" className={level >= 1 ? "xl-compact" : undefined}>
        {level >= 5 ? (
          <Big
            icon={XI.cellStyles(32)}
            label="Styles"
            sim="excel.rb.stylesGroup"
            drop={(e) =>
              below(
                e,
                [
                  { id: "st.cf", label: "Conditional Formatting", submenu: cfMenu(id, ctl) },
                  { id: "st.table", label: "Format as Table", submenu: Object.keys(TABLE_STYLES).map((n) => ({ id: n, label: n, run: () => xl.openTableDialog(id, n) })) },
                  { id: "st.cell", label: "Cell Styles", submenu: ["Normal", "Bad", "Good", "Neutral", "Heading 1", "Heading 2", "Title", "Total", "Note", "Currency", "Percent", "Comma"].map((n) => ({ id: n, label: n, run: () => xl.cellStyle(id, n) })) },
                ],
                "excel.stylesMenu",
              )
            }
          />
        ) : level >= 1 ? (
          <div className="xl-col">
            <Small icon={XI.condFmt(16)} label="Conditional Formatting" sim="excel.rb.condFmt" drop={(e) => below(e, cfMenu(id, ctl), "excel.cf")} />
            <Small icon={XI.formatTable(16)} label="Format as Table" sim="excel.rb.formatTable" drop={(e) => popAt(e, "tables")} />
            <Small icon={XI.cellStyles(16)} label="Cell Styles" sim="excel.rb.cellStyles" drop={(e) => popAt(e, "styles")} />
          </div>
        ) : (
          <>
            <Big icon={XI.condFmt(32)} label={<>Conditional<br />Formatting</>} sim="excel.rb.condFmt" drop={(e) => below(e, cfMenu(id, ctl), "excel.cf")} />
            <Big icon={XI.formatTable(32)} label={<>Format as<br />Table</>} sim="excel.rb.formatTable" drop={(e) => popAt(e, "tables")} />
            <Big icon={XI.cellStyles(32)} label={<>Cell<br />Styles</>} sim="excel.rb.cellStyles" drop={(e) => popAt(e, "styles")} />
          </>
        )}
      </Group>
      <Group label="Cells" sim="excel.group.cells" className={level >= 2 ? "xl-compact" : undefined}>
        {(() => {
          const ins: MenuItem[] = [
            { id: "i.cells", label: "Insert Cells...", run: () => xl.insertOrAsk(id, "insert") },
            { id: "i.rows", label: "Insert Sheet Rows", run: () => xl.insert(id, "row") },
            { id: "i.cols", label: "Insert Sheet Columns", run: () => xl.insert(id, "col") },
            { id: "s1", sep: true },
            { id: "i.sheet", label: "Insert Sheet", run: () => xl.addSheet(id) },
          ];
          const del: MenuItem[] = [
            { id: "d.cells", label: "Delete Cells...", run: () => xl.insertOrAsk(id, "delete") },
            { id: "d.rows", label: "Delete Sheet Rows", run: () => xl.remove(id, "row") },
            { id: "d.cols", label: "Delete Sheet Columns", run: () => xl.remove(id, "col") },
            { id: "s1", sep: true },
            { id: "d.sheet", label: "Delete Sheet", run: () => xl.deleteSheet(id, x.wb.active) },
          ];
          const sh = x.wb.sheets[x.wb.active];
          const a = (x.sel[sh.id] ?? { active: { r: 0, c: 0 } }).active;
          const fmtMenu: MenuItem[] = [
            { id: "f.rowh", label: "Row Height...", run: () => xl.setDialog(id, { kind: "size", axis: "row", value: String(sh.rowH[a.r] ?? 22) }) },
            { id: "f.autoRow", label: "AutoFit Row Height", run: () => xl.resize(id, "row", [a.r], null, "autofit") },
            { id: "s1", sep: true },
            { id: "f.colw", label: "Column Width...", run: () => xl.setDialog(id, { kind: "size", axis: "col", value: String(sh.colW[a.c] ?? 76) }) },
            { id: "f.autoCol", label: "AutoFit Column Width", run: () => autoFitSelection(ctl, id) },
            { id: "f.default", label: "Default Width...", run: () => note("Default Width", "Default Width sets the width every new column starts at.") },
            { id: "s2", sep: true },
            {
              id: "f.hide",
              label: "Hide & Unhide",
              submenu: [
                { id: "h.rows", label: "Hide Rows", run: () => xl.hide(id, "row", true) },
                { id: "h.cols", label: "Hide Columns", run: () => xl.hide(id, "col", true) },
                { id: "u.rows", label: "Unhide Rows", run: () => xl.hide(id, "row", false) },
                { id: "u.cols", label: "Unhide Columns", run: () => xl.hide(id, "col", false) },
              ],
            },
            { id: "s3", sep: true },
            { id: "f.rename", label: "Rename Sheet", run: () => note("Rename Sheet", "Double-click the sheet's tab at the bottom, type the new name, and press Enter.") },
            { id: "f.protect", label: "Protect Sheet...", run: () => note("Protect Sheet", "Protect Sheet locks a sheet so colleagues can only change the cells you allow.") },
            { id: "f.cells", label: "Format Cells...", run: () => ctl.info("formatCells") },
          ];
          if (level >= 6)
            return (
              <Big
                icon={XI.insertCells(32)}
                label="Cells"
                sim="excel.rb.cellsGroup"
                drop={(e) =>
                  below(
                    e,
                    [
                      { id: "c.ins", label: "Insert", submenu: ins },
                      { id: "c.del", label: "Delete", submenu: del },
                      { id: "c.fmt", label: "Format", submenu: fmtMenu },
                    ],
                    "excel.cellsMenu",
                  )
                }
              />
            );
          return level >= 2 ? (
            <div className="xl-col">
              <Small icon={XI.insertCells(16)} label="Insert" sim="excel.rb.insert" drop={(e) => below(e, ins, "excel.insertMenu")} />
              <Small icon={XI.deleteCells(16)} label="Delete" sim="excel.rb.delete" drop={(e) => below(e, del, "excel.deleteMenu")} />
              <Small icon={XI.formatCells(16)} label="Format" sim="excel.rb.format" drop={(e) => below(e, fmtMenu, "excel.formatMenu")} />
            </div>
          ) : (
            <>
              <Big icon={XI.insertCells(32)} label="Insert" sim="excel.rb.insert" onClick={() => xl.insertOrAsk(id, "insert")} drop={(e) => below(e, ins, "excel.insertMenu")} />
              <Big icon={XI.deleteCells(32)} label="Delete" sim="excel.rb.delete" onClick={() => xl.insertOrAsk(id, "delete")} drop={(e) => below(e, del, "excel.deleteMenu")} />
              <Big icon={XI.formatCells(32)} label="Format" sim="excel.rb.format" drop={(e) => below(e, fmtMenu, "excel.formatMenu")} />
            </>
          );
        })()}
      </Group>
      <Group label="Editing" sim="excel.group.editing">
        <div className="xl-col">
          <Small
            icon={XI.autosum(16)}
            label="AutoSum"
            sim="excel.rb.autosum"
            title="AutoSum (Alt+=)"
            onClick={() => xl.autoSum(id, "SUM")}
            drop={(e) =>
              below(
                e,
                [
                  { id: "a.sum", label: "Sum", run: () => xl.autoSum(id, "SUM") },
                  { id: "a.avg", label: "Average", run: () => xl.autoSum(id, "AVERAGE") },
                  { id: "a.count", label: "Count Numbers", run: () => xl.autoSum(id, "COUNT") },
                  { id: "a.max", label: "Max", run: () => xl.autoSum(id, "MAX") },
                  { id: "a.min", label: "Min", run: () => xl.autoSum(id, "MIN") },
                  { id: "s1", sep: true },
                  { id: "a.more", label: "More Functions...", run: () => xl.setTab(id, "formulas") },
                ],
                "excel.autosumMenu",
              )
            }
          />
          <Small
            icon={XI.fillDown(16)}
            label="Fill"
            sim="excel.rb.fill2"
            drop={(e) =>
              below(
                e,
                [
                  { id: "f.down", label: "Down", shortcut: "Ctrl+D", run: () => xl.fillDir(id, "down") },
                  { id: "f.right", label: "Right", shortcut: "Ctrl+R", run: () => xl.fillDir(id, "right") },
                  { id: "f.up", label: "Up", run: () => xl.fillDir(id, "up") },
                  { id: "f.left", label: "Left", run: () => xl.fillDir(id, "left") },
                  { id: "s1", sep: true },
                  { id: "f.series", label: "Series...", run: () => note("Series", "Series fills a list that counts on, such as dates a week apart. Dragging the fill handle does the same for most lists.") },
                  { id: "f.flash", label: "Flash Fill", run: () => note("Flash Fill", "Flash Fill spots a pattern in what you type (such as first names from full names) and fills in the rest.") },
                ],
                "excel.fillMenu",
              )
            }
          />
          <Small
            icon={XI.eraser(16)}
            label="Clear"
            sim="excel.rb.clear"
            drop={(e) =>
              below(
                e,
                [
                  { id: "c.all", label: "Clear All", run: () => xl.clear(id, "all") },
                  { id: "c.formats", label: "Clear Formats", run: () => xl.clear(id, "formats") },
                  { id: "c.contents", label: "Clear Contents", run: () => xl.clear(id, "contents") },
                  { id: "c.comments", label: "Clear Comments and Notes", run: () => undefined },
                  { id: "c.links", label: "Clear Hyperlinks", run: () => undefined },
                ],
                "excel.clearMenu",
              )
            }
          />
        </div>
        <Big
          icon={XI.sortFilter(32)}
          label={<>Sort &amp;<br />Filter</>}
          sim="excel.rb.sortFilter"
          drop={(e) =>
            below(
              e,
              [
                { id: "s.az", label: "Sort A to Z", run: () => xl.sortQuick(id, "asc") },
                { id: "s.za", label: "Sort Z to A", run: () => xl.sortQuick(id, "desc") },
                { id: "s.custom", label: "Custom Sort...", run: () => xl.openSortDialog(id) },
                { id: "s1", sep: true },
                { id: "s.filter", label: "Filter", shortcut: "Ctrl+Shift+L", checked: !!x.wb.sheets[x.wb.active].filter, run: () => xl.toggleFilter(id) },
                { id: "s.clear", label: "Clear", disabled: !x.wb.sheets[x.wb.active].filter, run: () => xl.clearFilters(id) },
                { id: "s.reapply", label: "Reapply", disabled: !x.wb.sheets[x.wb.active].filter, run: () => undefined },
              ],
              "excel.sortFilter",
            )
          }
        />
        <Big
          icon={XI.findSelect(32)}
          label={<>Find &amp;<br />Select</>}
          sim="excel.rb.findSelect"
          drop={(e) =>
            below(
              e,
              [
                { id: "find", label: "Find...", shortcut: "Ctrl+F", run: () => xl.openFind(id, "find") },
                { id: "replace", label: "Replace...", shortcut: "Ctrl+H", run: () => xl.openFind(id, "replace") },
                { id: "goto", label: "Go To...", shortcut: "Ctrl+G", run: () => xl.setDialog(id, { kind: "goto", ref: "" }) },
                { id: "special", label: "Go To Special...", run: () => note("Go To Special", "Go To Special selects every cell of one kind at once, such as all the blanks or all the formulas.") },
              ],
              "excel.findMenu",
            )
          }
        />
      </Group>
      {level < 4 && (
        <Group label="Analysis" sim="excel.group.analysis">
          <Big icon={XI.analyze(32)} label={<>Analyse<br />Data</>} sim="excel.rb.analyze" onClick={() => note("Analyse Data", "Analyze Data looks at your table and suggests charts and summaries you might want. It works on tidy tables with headings in the first row.")} />
        </Group>
      )}
    </>
  );
}

function autoFitSelection(ctl: Ctl, id: string) {
  // The grid measures text; here a reasonable fit from the longest text.
  const x = ctl.get().apps[id] as ExcelState;
  const sh = x.wb.sheets[x.wb.active];
  const sel = x.sel[sh.id] ?? { ranges: [{ r0: 0, c0: 0, r1: 0, c1: 0 }] };
  const comp = compute(x.wb, ctl.excel.today());
  for (const g of sel.ranges)
    for (let c = g.c0; c <= Math.min(g.c1, g.c0 + 40); c++) {
      let best = 0;
      for (const key of Object.keys(sh.cells)) {
        const m = /^([A-Z]+)(\d+)$/.exec(key);
        if (!m) continue;
        const col = m[1].split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
        if (col !== c) continue;
        const v = valueOf(x.wb, comp, x.wb.active, Number(m[2]) - 1, c);
        const t = formatValue(v, effectiveFmt(x.wb, x.wb.active, Number(m[2]) - 1, c));
        best = Math.max(best, t.length * (sh.cells[key].s?.b ? 7.6 : 7) + 10);
      }
      ctl.excel.resize(id, "col", [c], Math.max(20, Math.round(best || 76)), "autofit");
    }
}

function cfMenu(id: string, ctl: Ctl): MenuItem[] {
  const xl = ctl.excel;
  const note = (t: string, b: string) => xl.message(id, t, b, undefined, "info");
  return [
    {
      id: "cf.highlight",
      label: "Highlight Cells Rules",
      submenu: [
        { id: "cf.gt", label: "Greater Than...", run: () => xl.openCf(id, "gt") },
        { id: "cf.lt", label: "Less Than...", run: () => xl.openCf(id, "lt") },
        { id: "cf.between", label: "Between...", run: () => xl.openCf(id, "between") },
        { id: "cf.eq", label: "Equal To...", run: () => xl.openCf(id, "eq") },
        { id: "cf.text", label: "Text that Contains...", run: () => xl.openCf(id, "text") },
        { id: "cf.dup", label: "Duplicate Values...", run: () => xl.openCf(id, "duplicate") },
      ],
    },
    { id: "cf.top", label: "Top/Bottom Rules", submenu: [{ id: "cf.top10", label: "Top 10 Items...", run: () => note("Top/Bottom Rules", "Top/Bottom Rules colour the biggest or smallest numbers, such as your ten best customers.") }] },
    { id: "cf.bars", label: "Data Bars", submenu: [{ id: "cf.bar", label: "Gradient Fill", run: () => note("Data Bars", "Data Bars draw a bar inside each cell, longer for bigger numbers.") }] },
    { id: "cf.scales", label: "Colour Scales", submenu: [{ id: "cf.gyr", label: "Green - Yellow - Red Colour Scale", run: () => xl.openCf(id, "scale") }] },
    { id: "cf.icons", label: "Icon Sets", submenu: [{ id: "cf.arrows", label: "3 Arrows (Coloured)", run: () => note("Icon Sets", "Icon Sets put a small arrow or traffic light in each cell to show high, middle and low.") }] },
    { id: "s1", sep: true },
    { id: "cf.new", label: "New Rule...", run: () => note("New Rule", "New Rule builds any colour rule you like. The ready-made ones above cover most office work.") },
    {
      id: "cf.clear",
      label: "Clear Rules",
      submenu: [
        { id: "cf.clearSel", label: "Clear Rules from Selected Cells", run: () => xl.clearCf(id, false) },
        { id: "cf.clearAll", label: "Clear Rules from Entire Sheet", run: () => xl.clearCf(id, true) },
      ],
    },
    { id: "cf.manage", label: "Manage Rules...", run: () => note("Manage Rules", "Manage Rules lists every colour rule on the sheet, so you can change or delete one.") },
  ];
}

export { CF_LOOKS };

/* ---------- Insert ---------- */

function InsertTab({ id, ctl, note, below }: TabProps) {
  const xl = ctl.excel;
  const chartMenu = (items: [string, () => void][]) => (e: React.MouseEvent) => below(e, items.map(([label, run], i) => ({ id: `c${i}`, label, run })), "excel.chartMenu");
  return (
    <>
      <Group label="Tables" sim="excel.group.tables">
        <Big icon={XI.pivot(32)} label="PivotTable" sim="excel.rb.pivot" drop={() => note("PivotTable", "A PivotTable sums up a long list in a few clicks, for example total sales per customer. Ask a colleague to show you one on your first big report.")} />
        <Big icon={XI.pivot(32)} label={<>Recommended<br />PivotTables</>} sim="excel.rb.recPivot" onClick={() => note("Recommended PivotTables", "Excel suggests ready-made PivotTables that sum up your list.")} />
        <Big icon={XI.table(32)} label="Table" sim="excel.rb.table" onClick={() => xl.openTableDialog(id)} />
      </Group>
      <Group label="Illustrations" sim="excel.group.illustrations">
        <Big
          icon={XI.picture(32)}
          label="Illustrations"
          sim="excel.rb.illustrations"
          drop={(e) =>
            below(
              e,
              [
                { id: "pictures", label: "Pictures", submenu: [{ id: "pic.device", label: "This Device...", run: () => xl.pictureDialog(id) }, { id: "pic.stock", label: "Stock Images...", run: () => note("Stock Images", "Stock Images are free photos and icons from Microsoft. Use This Device for a photo saved on the computer.") }] },
                ...[["Shapes", "Shapes draws arrows, boxes and circles on top of the sheet."], ["Icons", "Icons adds small simple pictures."], ["SmartArt", "SmartArt draws diagrams such as a process or a team chart."], ["Screenshot", "Screenshot puts a picture of another window on the sheet."]].map(([l, b], i) => ({ id: `il${i}`, label: l, run: () => note(l, b) })),
              ],
              "excel.illustrations",
            )
          }
        />
      </Group>
      <Group label="Charts" launch={() => xl.openChartDialog(id, "all")} sim="excel.group.charts">
        <Big icon={XI.recCharts(32)} label={<>Recommended<br />Charts</>} sim="excel.rb.recCharts" onClick={() => xl.openChartDialog(id, "recommended")} />
        <div className="xl-col xl-col-charts">
          <div className="xl-row">
            <Small icon={XI.colChart(18)} sim="excel.rb.chartColumn" title="Insert Column or Bar Chart" drop={chartMenu([["Clustered Column", () => xl.insertChart(id, "column")], ["Clustered Bar", () => xl.insertChart(id, "bar")]])} />
            <Small icon={XI.lineChart(18)} sim="excel.rb.chartLine" title="Insert Line or Area Chart" drop={chartMenu([["Line", () => xl.insertChart(id, "line")]])} />
            <Small icon={XI.pieChart(18)} sim="excel.rb.chartPie" title="Insert Pie or Doughnut Chart" drop={chartMenu([["Pie", () => xl.insertChart(id, "pie")]])} />
          </div>
          <div className="xl-row">
            <Small icon={XI.barChart(18)} sim="excel.rb.chartBar" title="Insert Bar Chart" drop={chartMenu([["Clustered Bar", () => xl.insertChart(id, "bar")]])} />
            <Small icon={XI.otherChart(18)} sim="excel.rb.chartOther" title="Insert Scatter (X, Y) or Bubble Chart" drop={chartMenu([["Scatter", () => note("Scatter chart", "A scatter chart plots pairs of numbers, such as temperature against sales.")]])} />
            <Small icon={XI.colChart(18)} sim="excel.rb.chartAll" title="See All Charts" onClick={() => xl.openChartDialog(id, "all")} />
          </div>
        </div>
        <Big icon={XI.colChart(32)} label="PivotChart" sim="excel.rb.pivotChart" drop={() => note("PivotChart", "A PivotChart is a chart of a PivotTable's summary.")} />
      </Group>
      <Group label="Sparklines" sim="excel.group.sparklines">
        <div className="xl-col">
          {["Line", "Column", "Win/Loss"].map((l) => (
            <Small key={l} icon={XI.lineChart(16)} label={l} sim={`excel.rb.spark${l}`} onClick={() => note("Sparklines", "Sparklines are tiny charts inside one cell, showing a trend at a glance.")} />
          ))}
        </div>
      </Group>
      <Group label="Filters" sim="excel.group.filters">
        <Big icon={XI.filter(32)} label="Slicer" sim="excel.rb.slicer" onClick={() => note("Slicer", "A Slicer is a set of buttons that filter a table in one click.")} />
        <Big icon={XI.clock(32)} label="Timeline" sim="excel.rb.timeline" onClick={() => note("Timeline", "A Timeline filters a PivotTable by date with a slider.")} />
      </Group>
      <Group label="Links" sim="excel.group.links">
        <Big icon={XI.link(32)} label="Link" sim="excel.rb.link" onClick={() => note("Link", "A link in a cell opens a web page or another file when clicked.")} />
      </Group>
      <Group label="Comments" sim="excel.group.comments">
        <Big icon={XI.comment(32)} label="Comment" sim="excel.rb.comment" onClick={() => note("Comment", "A comment starts a conversation about a cell with a colleague.")} />
      </Group>
      <Group label="Text" sim="excel.group.text">
        <Big icon={XI.textBox(32)} label="Text" sim="excel.rb.text" drop={(e) => below(e, [["Text Box", "A text box floats on top of the sheet, for a note."], ["Header & Footer", "Header & Footer adds text to the top and bottom of every printed page."], ["WordArt", "WordArt makes decorated text."]].map(([l, b], i) => ({ id: `t${i}`, label: l, run: () => note(l, b) })), "excel.textMenu")} />
      </Group>
      <Group label="Symbols" sim="excel.group.symbols">
        <Big icon={XI.symbol(32)} label="Symbols" sim="excel.rb.symbols" drop={(e) => below(e, [{ id: "eq", label: "Equation", run: () => note("Equation", "Equation writes maths with proper symbols.") }, { id: "sym", label: "Symbol", run: () => note("Symbol", "Symbol adds a character that is not on the keyboard, such as € or ©.") }], "excel.symbols")} />
      </Group>
    </>
  );
}

/* ---------- Draw ---------- */

function DrawTab({ note }: TabProps) {
  const ink = () => note("Draw", "Draw lets you write and sketch on the sheet with a pen or your finger, on a touch screen.");
  return (
    <>
      <Group label="Drawing Tools">
        {["Select", "Lasso Select", "Eraser", "Pen", "Pen", "Highlighter"].map((l, i) => (
          <Big key={i} icon={XI.pen(32)} label={l} sim={`excel.rb.draw${i}`} onClick={ink} />
        ))}
      </Group>
      <Group label="Convert">
        <Big icon={XI.shapes(32)} label={<>Ink to<br />Shape</>} sim="excel.rb.inkShape" onClick={ink} />
        <Big icon={XI.math(32)} label={<>Ink to<br />Math</>} sim="excel.rb.inkMath" onClick={ink} />
      </Group>
      <Group label="Replay">
        <Big icon={XI.refresh(32)} label={<>Ink<br />Replay</>} sim="excel.rb.inkReplay" onClick={ink} />
      </Group>
    </>
  );
}

/* ---------- Page Layout ---------- */

function PageLayoutTab({ id, x, ctl, note }: TabProps) {
  const xl = ctl.excel;
  const print = (l: string, b: string) => () => note(l, b);
  return (
    <>
      <Group label="Themes" sim="excel.group.themes">
        <Big icon={XI.theme(32)} label="Themes" sim="excel.rb.themes" onClick={print("Themes", "Themes change the colours and fonts of the whole workbook at once.")} />
      </Group>
      <Group label="Page Setup" launch={print("Page Setup", "Page Setup changes margins, paper size and what prints on each page.")} sim="excel.group.pageSetup">
        <Big icon={XI.margins(32)} label="Margins" sim="excel.rb.margins" onClick={print("Margins", "Margins set the white space round the edge of each printed page.")} />
        <Big icon={XI.orient(32)} label="Orientation" sim="excel.rb.orient" onClick={print("Orientation", "Orientation prints the page upright (Portrait) or sideways (Landscape). Wide sheets fit better on Landscape.")} />
        <Big icon={XI.pageLayoutView(32)} label="Size" sim="excel.rb.size" onClick={print("Size", "Size picks the paper. In the UK it is almost always A4.")} />
        <Big icon={XI.printArea(32)} label={<>Print<br />Area</>} sim="excel.rb.printArea" onClick={print("Print Area", "Print Area prints only the cells you select, not the whole sheet.")} />
        <Big icon={XI.pageBreak(32)} label="Breaks" sim="excel.rb.breaks" onClick={print("Breaks", "Breaks choose where a new printed page starts.")} />
        <Big icon={XI.picture(32)} label="Background" sim="excel.rb.background" onClick={print("Background", "Background puts a picture behind the cells on screen.")} />
        <Big icon={XI.printArea(32)} label={<>Print<br />Titles</>} sim="excel.rb.printTitles" onClick={print("Print Titles", "Print Titles repeats your heading row at the top of every printed page.")} />
      </Group>
      <Group label="Scale to Fit" sim="excel.group.scale">
        <div className="xl-col xl-col-form">
          {["Width:", "Height:", "Scale:"].map((l, i) => (
            <label key={l} className="xl-formrow">
              <span>{l}</span>
              <span className="xl-combo" style={{ width: 92 }}>
                <span>{i < 2 ? "Automatic" : "100%"}</span>
                {XI.chevron(8)}
              </span>
            </label>
          ))}
        </div>
      </Group>
      <Group label="Sheet Options" sim="excel.group.sheetOptions">
        <div className="xl-sheetopts">
          <span />
          <b>Gridlines</b>
          <b>Headings</b>
          <span>View</span>
          <input type="checkbox" aria-label="View gridlines" data-sim="excel.rb.viewGridlines" checked={x.view.gridlines} onChange={noop} onClick={() => xl.toggleView(id, "gridlines")} />
          <input type="checkbox" aria-label="View headings" data-sim="excel.rb.viewHeadings" checked={x.view.headings} onChange={noop} onClick={() => xl.toggleView(id, "headings")} />
          <span>Print</span>
          <input type="checkbox" aria-label="Print gridlines" onChange={noop} onClick={print("Print gridlines", "Print gridlines puts the grey lines on paper too. Most printed lists look tidier with borders instead.")} checked={false} />
          <input type="checkbox" aria-label="Print headings" onChange={noop} onClick={print("Print headings", "Print headings prints the column letters and row numbers.")} checked={false} />
        </div>
      </Group>
      <Group label="Arrange" sim="excel.group.arrange">
        <Big icon={XI.window(32)} label="Arrange" sim="excel.rb.arrange" onClick={print("Arrange", "Arrange orders charts and pictures that sit on top of each other.")} />
      </Group>
    </>
  );
}

/* ---------- Formulas ---------- */

const FN_LISTS: Record<string, string[]> = {
  Financial: ["PMT", "FV", "PV", "RATE"],
  Logical: ["AND", "IF", "IFERROR", "IFNA", "NOT", "OR"],
  Text: ["CONCAT", "CONCATENATE", "LEFT", "LEN", "LOWER", "MID", "PROPER", "RIGHT", "TEXT", "TRIM", "UPPER", "VALUE"],
  "Date & Time": ["DATE", "DAY", "MONTH", "NOW", "TODAY", "WEEKDAY", "YEAR"],
  "Lookup & Reference": ["HLOOKUP", "INDEX", "MATCH", "VLOOKUP", "XLOOKUP"],
  "Math & Trig": ["ABS", "INT", "MOD", "POWER", "PRODUCT", "ROUND", "ROUNDDOWN", "ROUNDUP", "SQRT", "SUM", "SUMIF", "SUMIFS", "SUMPRODUCT"],
  "More Functions": ["AVERAGE", "AVERAGEIF", "COUNT", "COUNTA", "COUNTBLANK", "COUNTIF", "COUNTIFS", "ISBLANK", "ISERROR", "ISNUMBER", "ISTEXT", "MAX", "MIN"],
};

function FormulasTab({ id, x, ctl, note, below }: TabProps) {
  const xl = ctl.excel;
  const list = (name: string) => (e: React.MouseEvent) =>
    below(
      e,
      FN_LISTS[name].map((f) => ({ id: f, label: f, disabled: !FUNCTIONS[f], run: () => (FUNCTIONS[f] ? xl.insertFunction(id, f) : note(f, `${f} is a finance function. This practice copy does not work it out.`)) })),
      `excel.fn.${name}`,
    );
  return (
    <>
      <Group label="Function Library" sim="excel.group.functions">
        <Big icon={XI.fx(32)} label={<>Insert<br />Function</>} sim="excel.rb.insertFunction" onClick={(e) => below(e, Object.keys(FUNCTIONS).sort().map((f) => ({ id: f, label: f, run: () => xl.insertFunction(id, f) })), "excel.fn.all")} />
        <Big icon={XI.autosum(32)} label="AutoSum" sim="excel.rb.fAutosum" onClick={() => xl.autoSum(id)} />
        <Big icon={XI.book(32)} label={<>Recently<br />Used</>} sim="excel.rb.recent" drop={(e) => below(e, ["SUM", "AVERAGE", "IF", "COUNTIF", "SUMIF", "ROUND"].map((f) => ({ id: f, label: f, run: () => xl.insertFunction(id, f) })), "excel.fn.recent")} />
        <Big icon={XI.money(32)} label="Financial" sim="excel.rb.financial" drop={list("Financial")} />
        <Big icon={XI.logic(32)} label="Logical" sim="excel.rb.logical" drop={list("Logical")} />
        <Big icon={XI.textFn(32)} label="Text" sim="excel.rb.textFns" drop={list("Text")} />
        <Big icon={XI.clock(32)} label={<>Date &amp;<br />Time</>} sim="excel.rb.dateFns" drop={list("Date & Time")} />
        <Big icon={XI.lookup(32)} label={<>Lookup &amp;<br />Reference</>} sim="excel.rb.lookupFns" drop={list("Lookup & Reference")} />
        <Big icon={XI.math(32)} label={<>Math &amp;<br />Trig</>} sim="excel.rb.mathFns" drop={list("Math & Trig")} />
        <Big icon={XI.more(32)} label={<>More<br />Functions</>} sim="excel.rb.moreFns" drop={list("More Functions")} />
      </Group>
      <Group label="Defined Names" sim="excel.group.names">
        <Big icon={XI.book(32)} label={<>Name<br />Manager</>} sim="excel.rb.names" onClick={() => note("Name Manager", "Names give a cell or range a word to use in formulas, such as VATRate instead of $B$1.")} />
      </Group>
      <Group label="Formula Auditing" sim="excel.group.auditing">
        <div className="xl-col">
          <Small icon={XI.lookup(16)} label="Trace Precedents" sim="excel.rb.trace" onClick={() => note("Trace Precedents", "Trace Precedents draws arrows from the cells a formula uses. Clicking a formula and looking at the coloured boxes does the same in this practice copy.")} />
          <Small icon={XI.showFormulas(16)} label="Show Formulas" sim="excel.rb.showFormulas" on={x.view.formulas} onClick={() => xl.toggleView(id, "formulas")} />
          <Small icon={XI.validate(16)} label="Error Checking" sim="excel.rb.errorCheck" onClick={() => note("Error Checking", "Error Checking walks through each cell with a green triangle and says what looks wrong, such as a number stored as text.")} />
        </div>
      </Group>
      <Group label="Calculation" sim="excel.group.calc">
        <Big icon={XI.refresh(32)} label={<>Calculation<br />Options</>} sim="excel.rb.calcOptions" drop={() => note("Calculation Options", "Calculation is set to Automatic: every formula works itself out again as soon as a number changes.")} />
      </Group>
    </>
  );
}

/* ---------- Data ---------- */

function DataTab({ id, x, ctl, note }: TabProps) {
  const xl = ctl.excel;
  const sh = x.wb.sheets[x.wb.active];
  const getData = () => note("Get Data", "Get Data brings a list in from another file, a database or a website, and can refresh it later.");
  return (
    <>
      <Group label="Get & Transform Data" sim="excel.group.getData">
        <Big icon={XI.dataGet(32)} label={<>Get<br />Data</>} sim="excel.rb.getData" drop={getData} />
        <div className="xl-col">
          <Small icon={XI.file(16)} label="From Text/CSV" sim="excel.rb.fromCsv" onClick={() => xl.openDialog(id)} />
          <Small icon={XI.link(16)} label="From Web" sim="excel.rb.fromWeb" onClick={getData} />
          <Small icon={XI.table(16)} label="From Table/Range" sim="excel.rb.fromTable" onClick={getData} />
        </div>
      </Group>
      <Group label="Queries & Connections" sim="excel.group.queries">
        <Big icon={XI.refresh(32)} label={<>Refresh<br />All</>} sim="excel.rb.refresh" drop={() => note("Refresh All", "Refresh All fetches the latest data for lists brought in with Get Data. This workbook has none.")} />
      </Group>
      <Group label="Sort & Filter" sim="excel.group.sortFilter">
        <div className="xl-col">
          <Small icon={XI.sortAZ(18)} sim="excel.rb.sortAZ" title="Sort A to Z" onClick={() => xl.sortQuick(id, "asc")} />
          <Small icon={XI.sortZA(18)} sim="excel.rb.sortZA" title="Sort Z to A" onClick={() => xl.sortQuick(id, "desc")} />
        </div>
        <Big icon={XI.sortBig(32)} label="Sort" sim="excel.rb.sort" onClick={() => xl.openSortDialog(id)} />
        <Big icon={XI.filter(32)} label="Filter" sim="excel.rb.filter" on={!!sh.filter} onClick={() => xl.toggleFilter(id)} />
        <div className="xl-col">
          <Small icon={XI.clearFilter(16)} label="Clear" sim="excel.rb.clearFilter" disabled={!sh.filter} onClick={() => xl.clearFilters(id)} />
          <Small icon={XI.refresh(16)} label="Reapply" sim="excel.rb.reapply" disabled={!sh.filter} onClick={() => undefined} />
          <Small icon={XI.filterSmall(16)} label="Advanced" sim="excel.rb.advanced" onClick={() => note("Advanced Filter", "Advanced Filter filters with more complicated rules, or copies the matching rows somewhere else.")} />
        </div>
      </Group>
      <Group label="Data Tools" sim="excel.group.dataTools">
        <Big icon={XI.textToCols(32)} label={<>Text to<br />Columns</>} sim="excel.rb.textToCols" onClick={() => note("Text to Columns", "Text to Columns splits one column into several, for example full names into first and last names.")} />
        <div className="xl-col">
          <Small icon={XI.flash(16)} sim="excel.rb.flashFill" title="Flash Fill" onClick={() => note("Flash Fill", "Flash Fill spots a pattern in what you type and fills in the rest of the column.")} />
          <Small icon={XI.dup(16)} sim="excel.rb.removeDup" title="Remove Duplicates" onClick={() => xl.openRemoveDuplicates(id)} />
          <Small icon={XI.validate(16)} sim="excel.rb.validation" title="Data Validation" onClick={() => xl.openValidation(id)} />
        </div>
        <div className="xl-col">
          <Small icon={XI.consolidate(16)} sim="excel.rb.consolidate" title="Consolidate" onClick={() => note("Consolidate", "Consolidate adds up the same list from several sheets into one.")} />
          <Small icon={XI.link(16)} sim="excel.rb.relationships" title="Relationships" onClick={() => note("Relationships", "Relationships connect tables that share a column, for PivotTables.")} />
          <Small icon={XI.book(16)} sim="excel.rb.dataModel" title="Manage Data Model" onClick={() => note("Data Model", "The Data Model holds large linked tables behind the scenes.")} />
        </div>
      </Group>
      <Group label="Forecast" sim="excel.group.forecast">
        <Big icon={XI.lineChart(32)} label={<>What-If<br />Analysis</>} sim="excel.rb.whatIf" drop={() => note("What-If Analysis", "What-If Analysis tries different numbers in a formula to see what happens.")} />
        <Big icon={XI.lineChart(32)} label={<>Forecast<br />Sheet</>} sim="excel.rb.forecast" onClick={() => note("Forecast Sheet", "Forecast Sheet draws where a trend is heading, from dates and numbers.")} />
      </Group>
      <Group label="Outline" sim="excel.group.outline">
        <Big icon={XI.more(32)} label="Outline" sim="excel.rb.outline" drop={() => note("Outline", "Outline groups rows so they fold away, and adds subtotals.")} />
      </Group>
    </>
  );
}

/* ---------- Review ---------- */

function ReviewTab({ id, x, ctl, note }: TabProps) {
  const xl = ctl.excel;
  const stats = () => {
    const sh = x.wb.sheets[x.wb.active];
    const cells = Object.values(sh.cells).filter((c) => c.v !== undefined || c.f !== undefined);
    xl.message(id, "Workbook Statistics", `Current sheet: ${sh.name}\nEnd of sheet: ${Object.keys(sh.cells).length ? Object.keys(sh.cells).sort().pop() : "A1"}\nCells with data: ${cells.length}\nFormulas: ${cells.filter((c) => c.f).length}\nCharts: ${sh.charts.length}\n\nWorkbook: ${x.wb.sheets.length} sheet${x.wb.sheets.length === 1 ? "" : "s"}`, undefined, "info");
  };
  return (
    <>
      <Group label="Proofing" sim="excel.group.proofing">
        <Big icon={XI.spell(32)} label="Spelling" sim="excel.rb.spelling" onClick={() => note("Spelling", "Spelling checks the words in the sheet. Read your headings yourself too: a checker misses a right word in the wrong place.")} />
        <div className="xl-col">
          <Small icon={XI.book(16)} label="Thesaurus" sim="excel.rb.thesaurus" onClick={() => note("Thesaurus", "Thesaurus suggests other words with the same meaning.")} />
          <Small icon={XI.info(16)} label="Workbook Statistics" sim="excel.rb.stats" onClick={stats} />
        </div>
      </Group>
      <Group label="Accessibility" sim="excel.group.access">
        <Big icon={XI.access(32)} label={<>Check<br />Accessibility</>} sim="excel.rb.access" onClick={() => note("Check Accessibility", "Check Accessibility looks for things that make a workbook hard to use with a screen reader, such as charts without a description.")} />
      </Group>
      <Group label="Language" sim="excel.group.language">
        <Big icon={XI.textFn(32)} label="Translate" sim="excel.rb.translate" onClick={() => note("Translate", "Translate shows the words in a cell in another language.")} />
      </Group>
      <Group label="Comments" sim="excel.group.reviewComments">
        <Big icon={XI.comment(32)} label={<>New<br />Comment</>} sim="excel.rb.newComment" onClick={() => note("New Comment", "A comment starts a conversation about a cell with a colleague. They see it when they open the workbook.")} />
      </Group>
      <Group label="Notes" sim="excel.group.notes">
        <Big icon={XI.comment(32)} label="Notes" sim="excel.rb.notes" drop={() => note("Notes", "A note is a small sticky label on a cell.")} />
      </Group>
      <Group label="Protect" sim="excel.group.protect">
        <Big icon={XI.lock(32)} label={<>Protect<br />Sheet</>} sim="excel.rb.protectSheet" onClick={() => note("Protect Sheet", "Protect Sheet locks a sheet so colleagues can only change the cells you allow.")} />
        <Big icon={XI.lock(32)} label={<>Protect<br />Workbook</>} sim="excel.rb.protectBook" onClick={() => note("Protect Workbook", "Protect Workbook stops sheets being added, moved or deleted.")} />
      </Group>
    </>
  );
}

/* ---------- View ---------- */

function ViewTab({ id, x, ctl, note, below }: TabProps) {
  const xl = ctl.excel;
  const sh = x.wb.sheets[x.wb.active];
  const frozen = !!sh.freeze;
  return (
    <>
      <Group label="Sheet View" sim="excel.group.sheetView">
        <Big icon={XI.gridView(32)} label={<>Sheet<br />View</>} sim="excel.rb.sheetView" onClick={() => note("Sheet View", "Sheet Views let each person sort and filter a shared sheet without changing it for everyone.")} />
      </Group>
      <Group label="Workbook Views" sim="excel.group.views">
        <Big icon={XI.gridView(32)} label="Normal" sim="excel.rb.normal" on />
        <Big icon={XI.pageBreak(32)} label={<>Page Break<br />Preview</>} sim="excel.rb.pageBreak" onClick={() => note("Page Break Preview", "Page Break Preview shows where each printed page will end, as blue lines you can drag.")} />
        <Big icon={XI.pageLayoutView(32)} label={<>Page<br />Layout</>} sim="excel.rb.pageLayout" onClick={() => note("Page Layout", "Page Layout view shows the sheet as printed pages, with margins and headers.")} />
      </Group>
      <Group label="Show" sim="excel.group.show">
        <div className="xl-col xl-checks">
          <label className="xl-check" aria-disabled="true">
            <input type="checkbox" disabled checked={false} readOnly /> Ruler
          </label>
          <label className="xl-check">
            <input type="checkbox" data-sim="excel.rb.gridlines" checked={x.view.gridlines} onChange={noop} onClick={() => xl.toggleView(id, "gridlines")} /> Gridlines
          </label>
        </div>
        <div className="xl-col xl-checks">
          <label className="xl-check">
            <input type="checkbox" data-sim="excel.rb.formulaBarToggle" checked={x.view.formulaBar} onChange={noop} onClick={() => xl.toggleView(id, "formulaBar")} /> Formula Bar
          </label>
          <label className="xl-check">
            <input type="checkbox" data-sim="excel.rb.headings" checked={x.view.headings} onChange={noop} onClick={() => xl.toggleView(id, "headings")} /> Headings
          </label>
        </div>
      </Group>
      <Group label="Zoom" sim="excel.group.zoom">
        <Big icon={XI.zoom(32)} label="Zoom" sim="excel.rb.zoom" drop={(e) => below(e, [200, 150, 125, 100, 75, 50].map((z) => ({ id: `z${z}`, label: `${z}%`, checked: x.zoom === z, run: () => xl.setZoom(id, z) })), "excel.zoomMenu")} />
        <Big icon={XI.zoom100(32)} label="100%" sim="excel.rb.zoom100" onClick={() => xl.setZoom(id, 100)} />
        <Big icon={XI.zoom(32)} label={<>Zoom to<br />Selection</>} sim="excel.rb.zoomSel" onClick={() => xl.setZoom(id, 125)} />
      </Group>
      <Group label="Window" sim="excel.group.window">
        <div className="xl-col">
          <Small icon={XI.window(16)} label="New Window" sim="excel.rb.newWindow" onClick={() => note("New Window", "New Window opens a second view of the same workbook, to look at two places at once.")} />
          <Small icon={XI.window(16)} label="Arrange All" sim="excel.rb.arrangeAll" onClick={() => note("Arrange All", "Arrange All puts every open workbook side by side.")} />
          <Small
            icon={XI.freeze(16)}
            label="Freeze Panes"
            sim="excel.rb.freeze"
            drop={(e) =>
              below(
                e,
                [
                  { id: "fr.panes", label: frozen ? "Unfreeze Panes" : "Freeze Panes", run: () => xl.freeze(id, "panes") },
                  { id: "fr.top", label: "Freeze Top Row", run: () => xl.freeze(id, "topRow") },
                  { id: "fr.col", label: "Freeze First Column", run: () => xl.freeze(id, "firstColumn") },
                ],
                "excel.freezeMenu",
              )
            }
          />
        </div>
        <div className="xl-col">
          <Small icon={XI.gridView(16)} label="Split" sim="excel.rb.split" onClick={() => note("Split", "Split cuts the window into parts that scroll on their own.")} />
          <Small icon={XI.window(16)} label="Hide" sim="excel.rb.hideWin" onClick={() => note("Hide", "Hide tucks this workbook's window out of sight without closing it.")} />
          <Small icon={XI.window(16)} label="Unhide" sim="excel.rb.unhideWin" disabled />
        </div>
        <Big
          icon={XI.window(32)}
          label={<>Switch<br />Windows</>}
          sim="excel.rb.switch"
          drop={(e) => {
            const wins = ctl.get().wm.wins.filter((w) => w.app === "excel");
            below(e, wins.map((w, i) => ({ id: w.id, label: `${i + 1} ${(ctl.get().apps[w.id] as ExcelState).name}`, checked: w.id === id, run: () => ctl.focusWin(w.id) })), "excel.switchWindows");
          }}
        />
      </Group>
      <Group label="Macros" sim="excel.group.macros">
        <Big icon={XI.more(32)} label="Macros" sim="excel.rb.macros" drop={() => note("Macros", "Macros record a set of steps to play back later. Office admin work rarely needs them, and files with macros from strangers can be unsafe.")} />
      </Group>
    </>
  );
}

/* ---------- Help ---------- */

function HelpTab({ note }: TabProps) {
  return (
    <Group label="Help">
      <Big icon={XI.help(32)} label="Help" sim="excel.rb.help" onClick={() => note("Help", "Help opens Microsoft's guides to Excel. You can also press F1, or type a question in the Search box at the top.")} />
      <Big icon={XI.comment(32)} label={<>Contact<br />Support</>} sim="excel.rb.support" onClick={() => note("Contact Support", "At work, your IT helpdesk is the first place to ask.")} />
      <Big icon={XI.comment(32)} label="Feedback" sim="excel.rb.feedback" onClick={() => note("Feedback", "Feedback sends a comment to Microsoft about Excel.")} />
      <Big icon={XI.book(32)} label={<>Show<br />Training</>} sim="excel.rb.training" onClick={() => note("Show Training", "Show Training opens short videos on using Excel.")} />
    </Group>
  );
}

/* ---------- Chart Design and Format ---------- */

function ChartDesignTab({ id, x, ctl, note, below }: TabProps) {
  const xl = ctl.excel;
  const sh = x.wb.sheets[x.wb.active];
  const ch = sh.charts.find((c) => c.id === x.chartSel);
  if (!ch) return null;
  return (
    <>
      <Group label="Chart Layouts" sim="excel.group.chartLayouts">
        <Big
          icon={XI.colChart(32)}
          label={<>Add Chart<br />Element</>}
          sim="excel.rb.addElement"
          drop={(e) =>
            below(
              e,
              [
                { id: "title", label: "Chart Title", submenu: [{ id: "t.none", label: "None", run: () => xl.updateChart(id, ch.id, { title: "" }, "title") }, { id: "t.above", label: "Above Chart", run: () => xl.setDialog(id, { kind: "chartTitle", chartId: ch.id, value: ch.title || "Chart Title" }) }] },
                {
                  id: "legend",
                  label: "Legend",
                  submenu: (["none", "right", "top", "bottom"] as const).map((l) => ({ id: `l.${l}`, label: l === "none" ? "None" : l[0].toUpperCase() + l.slice(1), checked: ch.legend === l, run: () => xl.updateChart(id, ch.id, { legend: l }, "legend") })),
                },
              ],
              "excel.chartElement",
            )
          }
        />
        <Big icon={XI.gridView(32)} label={<>Quick<br />Layout</>} sim="excel.rb.quickLayout" drop={() => note("Quick Layout", "Quick Layout switches the chart's title, legend and labels round in one click.")} />
      </Group>
      <Group label="Chart Styles" sim="excel.group.chartStyles">
        <Big icon={XI.theme(32)} label={<>Change<br />Colours</>} sim="excel.rb.chartColours" drop={() => note("Change Colours", "Change Colours picks another set of colours for the bars, lines or slices.")} />
        <div className="xl-chartstyles">
          {[1, 2, 3, 4].map((n) => (
            <button key={n} className="xl-cstyle-tile" onClick={() => note("Chart Styles", "Chart Styles change the look of the chart: shadows, outlines and background.")} aria-label={`Style ${n}`}>
              <svg width="46" height="34" viewBox="0 0 46 34" aria-hidden="true">
                <rect width="46" height="34" fill={n === 3 ? "#404040" : "#fff"} stroke="#d0d0d0" />
                {[8, 18, 28].map((xx, i) => (
                  <rect key={xx} x={xx} y={[12, 6, 16][i]} width="7" height={[18, 24, 14][i]} fill={n === 4 ? "#7F7F7F" : "#156082"} />
                ))}
              </svg>
            </button>
          ))}
        </div>
      </Group>
      <Group label="Data" sim="excel.group.chartData">
        <Big icon={XI.refresh(32)} label={<>Switch Row/<br />Column</>} sim="excel.rb.switchRowCol" onClick={() => note("Switch Row/Column", "Switch Row/Column swaps what goes along the bottom with what makes the bars.")} />
        <Big icon={XI.table(32)} label={<>Select<br />Data</>} sim="excel.rb.selectData" onClick={() => note("Select Data", "Select Data changes which cells the chart is drawn from. The chart already follows the cells you selected when you made it.")} />
      </Group>
      <Group label="Type" sim="excel.group.chartType">
        <Big
          icon={XI.recCharts(32)}
          label={<>Change<br />Chart Type</>}
          sim="excel.rb.changeType"
          onClick={(e) => below(e, (["column", "bar", "line", "pie"] as const).map((k) => ({ id: k, label: k === "column" ? "Clustered Column" : k === "bar" ? "Clustered Bar" : k === "line" ? "Line" : "Pie", checked: ch.kind === k, run: () => xl.updateChart(id, ch.id, { kind: k }, "kind") })), "excel.chartType")}
        />
      </Group>
      <Group label="Location" sim="excel.group.chartLocation">
        <Big icon={XI.window(32)} label={<>Move<br />Chart</>} sim="excel.rb.moveChart" onClick={() => note("Move Chart", "Move Chart puts the chart on a sheet of its own. You can also drag it anywhere on this sheet.")} />
      </Group>
    </>
  );
}

function FormatTab({ note }: TabProps) {
  const f = () => note("Format", "The Format tab colours the chart's parts: outlines, fills and text effects.");
  return (
    <>
      <Group label="Current Selection">
        <Big icon={XI.colChart(32)} label={<>Format<br />Selection</>} sim="excel.rb.formatSelection" onClick={f} />
      </Group>
      <Group label="Shape Styles">
        <Big icon={XI.shapes(32)} label={<>Shape<br />Fill</>} sim="excel.rb.shapeFill" onClick={f} />
        <Big icon={XI.shapes(32)} label={<>Shape<br />Outline</>} sim="excel.rb.shapeOutline" onClick={f} />
      </Group>
      <Group label="Size">
        <Big icon={XI.gridView(32)} label="Size" sim="excel.rb.chartSize" onClick={() => note("Size", "Drag the round handles on the chart's corners to make it bigger or smaller.")} />
      </Group>
    </>
  );
}

function TableDesignTab({ id, x, ctl, note }: TabProps) {
  const xl = ctl.excel;
  const sh = x.wb.sheets[x.wb.active];
  const a = (x.sel[sh.id] ?? { active: { r: 0, c: 0 } }).active;
  const t = sh.tables.find((q) => a.r >= q.range.r0 && a.r <= q.range.r1 && a.c >= q.range.c0 && a.c <= q.range.c1);
  return (
    <>
      <Group label="Properties" sim="excel.group.tableProps">
        <div className="xl-col xl-col-form">
          <span className="xl-small-label">Table Name:</span>
          <input className="xl-tname" value={t?.name ?? ""} readOnly aria-label="Table Name" />
        </div>
      </Group>
      <Group label="Tools" sim="excel.group.tableTools">
        <div className="xl-col">
          <Small icon={XI.dup(16)} label="Remove Duplicates" sim="excel.rb.tableRemoveDup" onClick={() => xl.openRemoveDuplicates(id)} />
          <Small icon={XI.table(16)} label="Convert to Range" sim="excel.rb.convertRange" onClick={() => note("Convert to Range", "Convert to Range turns the table back into ordinary cells, keeping its colours.")} />
        </div>
      </Group>
      <Group label="Table Style Options" sim="excel.group.tableOptions">
        <div className="xl-col xl-checks">
          <label className="xl-check"><input type="checkbox" checked readOnly /> Header Row</label>
          <label className="xl-check"><input type="checkbox" checked={false} readOnly /> Total Row</label>
          <label className="xl-check"><input type="checkbox" checked readOnly /> Banded Rows</label>
        </div>
        <div className="xl-col xl-checks">
          <label className="xl-check"><input type="checkbox" checked={false} readOnly /> First Column</label>
          <label className="xl-check"><input type="checkbox" checked={false} readOnly /> Last Column</label>
          <label className="xl-check"><input type="checkbox" checked readOnly /> Filter Button</label>
        </div>
      </Group>
      <Group label="Table Styles" sim="excel.group.tableStyles">
        <div className="xl-chartstyles">{t && <span className="xl-small-label">{TABLE_STYLES[t.style]?.label ?? t.style}</span>}</div>
      </Group>
    </>
  );
}

/* ---------- a box with a drop-down list (font, size) ---------- */

export function Combo({ value, width, items, onPick, sim, itemStyle, ctl, toDesign }: { value: string; width: number; items: string[]; onPick: (v: string) => void; sim: string; itemStyle?: (v: string) => React.CSSProperties; ctl: Ctl; toDesign: ToDesign }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <span className="xl-combo" style={{ width }}>
      <input
        data-sim={sim}
        value={text ?? value}
        spellCheck={false}
        onFocus={(e) => {
          setText(value);
          setTimeout(() => e.target.select(), 0);
        }}
        onBlur={() => setText(null)}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            if (text) onPick(text);
            (e.target as HTMLInputElement).blur();
          }
          if (e.key === "Escape") (e.target as HTMLInputElement).blur();
        }}
      />
      <button
        tabIndex={-1}
        aria-label="Open list"
        data-sim={`${sim}.drop`}
        onClick={(e) => {
          const r = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
          const p = toDesign(r.left, r.bottom);
          ctl.openMenu({ name: sim, x: p.x, y: p.y + 2, dropdown: true, items: items.map((v) => ({ id: `${sim}.${v}`, label: v, checked: v === value, run: () => onPick(v) })) });
          void itemStyle;
        }}
      >
        {XI.chevron(8)}
      </button>
    </span>
  );
}
