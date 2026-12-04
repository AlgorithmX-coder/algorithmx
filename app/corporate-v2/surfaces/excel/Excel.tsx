"use client";

/* Excel for Windows (Microsoft 365, 2025/2026 look) as a props-driven,
 * read-only surface: the green title bar, the tab row, the Home ribbon, the
 * Name Box and formula bar, the sheet, the sheet tabs and the status bar.
 * Its look is the Desk Ready Excel's (app/desk-ready/v2/win11/excel), whose
 * stylesheet and icons it imports, so the two cannot drift apart.
 *
 * What works for real: switching sheets; right-clicking a sheet tab opens
 * Excel's sheet-tab menu; Unhide... opens Excel's Unhide dialog listing the
 * hidden sheets; OK reports which were chosen through onUnhide. Whether a
 * sheet is hidden is the caller's state. */

import "@/app/desk-ready/v2/win11/excel/excel.css";
import "./excel-x.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { ExcelMark, XI } from "@/app/desk-ready/v2/win11/excel/xlIcons";
import { Fx } from "../outlook/icons";

export type XlCell = string | { v: string; b?: boolean; align?: "left" | "center" | "right"; fill?: string; color?: string };
export type XlSheet = {
  name: string;
  hidden?: boolean;
  /** Column widths in pixels (Excel's default is 64). */
  widths?: number[];
  rows: XlCell[][];
};

export type ExcelSurfaceProps = {
  /** The file name, as in the title bar ("Tate project costs.xlsx"). */
  fileName: string;
  /** The signed-in user's display name, beside the avatar. */
  user: string;
  sheets: XlSheet[];
  active: number;
  onActivate?: (i: number) => void;
  /** OK in the Unhide dialog, with the sheets chosen (indexes). */
  onUnhide?: (indexes: number[]) => void;
  onHide?: (i: number) => void;
  /** After the name: "Saved to this PC", "Saved". */
  status?: string;
  /** The tab menu or the Unhide dialog open from the start (for review). */
  initialUi?: { menuFor?: number; dialog?: boolean };
};

const TABS = ["File", "Home", "Insert", "Draw", "Page Layout", "Formulas", "Data", "Review", "View", "Help"];
const DEFAULT_W = 64;
const ROW_H = 20;
const colName = (i: number) => {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
const textOf = (c: XlCell | undefined) => (c === undefined ? "" : typeof c === "string" ? c : c.v);
const numeric = (t: string) => /^[-(]?[£$€]?[0-9,]+([.][0-9]+)?%?[)]?$/.test(t.trim());

export function ExcelSurface(p: ExcelSurfaceProps) {
  const root = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; sheet: number } | null>(null);
  const [dialog, setDialog] = useState<number[] | null>(null);
  const [cell, setCell] = useState({ r: 0, c: 0 });
  const hidden = p.sheets.map((s, i) => (s.hidden ? i : -1)).filter((i) => i >= 0);
  const visible = p.sheets.map((s, i) => (s.hidden ? -1 : i)).filter((i) => i >= 0);
  const sh = p.sheets[p.active] ?? p.sheets[visible[0] ?? 0];

  /* For review: open the menu over a tab, or the dialog, once mounted. */
  useLayoutEffect(() => {
    const ui = p.initialUi;
    if (!ui) return;
    if (ui.dialog) setDialog(hidden.slice(0, 1));
    else if (ui.menuFor !== undefined) {
      const tab = root.current?.querySelector<HTMLElement>(`[data-xlx-tab="${ui.menuFor}"]`);
      const box = root.current?.getBoundingClientRect();
      if (tab && box) {
        const r = tab.getBoundingClientRect();
        setMenu({ x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, sheet: ui.menuFor });
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setCell({ r: 0, c: 0 }), [p.active]);

  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.(".xlx-menu")) setMenu(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const tabMenu = (e: React.MouseEvent, i: number) => {
    e.preventDefault();
    const box = root.current!.getBoundingClientRect();
    if (i !== p.active) p.onActivate?.(i);
    setMenu({ x: e.clientX - box.left, y: e.clientY - box.top, sheet: i });
  };

  const name = p.fileName.replace(/[.]xlsx$/i, "");
  const userInitials = p.user
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="w11 xlx" ref={root}>
      <div className="xl-win xlx-win">
        <div className="xl-titlebar">
          <div className="xl-tb-left">
            <span className="xl-tb-mark">
              <ExcelMark size={18} />
            </span>
            <span className="xl-autosave">
              AutoSave
              <span className="xl-toggle" data-on="false">
                <i />
                Off
              </span>
            </span>
            <span className="xl-qat" title="Save (Ctrl+S)">
              {XI.save(17)}
            </span>
            <span className="xl-qat" title="Undo (Ctrl+Z)">
              {XI.undo(17)}
            </span>
            <span className="xl-qat xl-qat-chev">{XI.chevron(8)}</span>
            <span className="xl-qat" title="Redo (Ctrl+Y)">
              {XI.redo(17)}
            </span>
          </div>
          <div className="xl-tb-name">
            <span className="xl-tb-file">{name}</span>
            {p.status !== "" && <span className="xl-tb-status"> • {p.status ?? "Saved to this PC"}</span>}
          </div>
          <div className="xl-tb-search">
            <div className="xl-search">
              {XI.search(15)}
              <span className="xlx-search-ph">Search (Alt+Q)</span>
            </div>
          </div>
          <div className="xl-tb-right">
            <span className="xl-tb-user">{p.user}</span>
            <span className="xl-avatar" title={p.user}>
              {userInitials}
            </span>
          </div>
          <span className="xlx-caps">
            <WinCaps />
          </span>
        </div>
        <div className="xl">
          <div className="xl-tabsrow">
            <div className="xl-tabs" role="tablist">
              {TABS.map((t) => (
                <span key={t} role="tab" className="xl-tab xlx-tab" data-on={t === "Home" || undefined} aria-selected={t === "Home"}>
                  {t}
                </span>
              ))}
            </div>
            <span style={{ flex: 1 }} />
            <span className="xl-comments">{XI.comments(15)} Comments</span>
            <span className="xl-share">
              {XI.share(15)} Share
              <span className="xl-share-chev">{XI.chevron(8)}</span>
            </span>
          </div>
          <HomeRibbon />
          <div className="xl-fbar">
            <div className="xl-namebox">
              <span className="xlx-nb">{`${colName(cell.c)}${cell.r + 1}`}</span>
              <span className="xl-nb-drop">{XI.chevron(9)}</span>
            </div>
            <span className="xl-fbar-grip" aria-hidden="true">
              ⋮
            </span>
            <span className="xl-fbtn-x xlx-off">{XI.cross(14)}</span>
            <span className="xl-fbtn-x xlx-off">{XI.tick(14)}</span>
            <span className="xl-fbtn-x">{XI.fxSmall(15)}</span>
            <div className="xl-fbar-input">
              <span className="xlx-fval">{textOf(sh.rows[cell.r]?.[cell.c])}</span>
            </div>
            <span className="xl-fbar-expand">{XI.chevron(9)}</span>
          </div>
          <Grid sheet={sh} cell={cell} onCell={setCell} />
          <div className="xl-sheetbar">
            <div className="xl-sheetnav">
              <span className="xlx-nav">{XI.chevronLeft(10)}</span>
              <span className="xlx-nav">{XI.chevronRight(10)}</span>
            </div>
            <div className="xl-sheettabs">
              {p.sheets.map((s, i) =>
                s.hidden ? null : (
                  <div
                    key={s.name}
                    className="xl-stab"
                    role="tab"
                    aria-selected={i === p.active}
                    data-on={i === p.active || undefined}
                    data-xlx-tab={i}
                    style={{ ["--tabc" as string]: "transparent" }}
                    onPointerDown={(e) => e.button === 0 && p.onActivate?.(i)}
                    onContextMenu={(e) => tabMenu(e, i)}
                  >
                    {s.name}
                  </div>
                ),
              )}
              <span className="xl-addsheet" title="New sheet">
                {XI.plus(15)}
              </span>
            </div>
            <span className="xl-sheetbar-dots" aria-hidden="true">
              ⋮
            </span>
            <div className="xl-hscroll">
              <span className="xlx-sarrow">
                <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                  <path d="M6 1L2 4l4 3z" fill="#8a8a8a" />
                </svg>
              </span>
              <div className="xl-htrack">
                <div className="xl-hthumb" style={{ left: "0%", width: "38%" }} />
              </div>
              <span className="xlx-sarrow">
                <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                  <path d="M2 1l4 3-4 3z" fill="#8a8a8a" />
                </svg>
              </span>
            </div>
          </div>
          <div className="xl-status">
            <span className="xl-st-mode">Ready</span>
            <span className="xl-st-item xl-st-access">{XI.access(14)} Accessibility: Investigate</span>
            <span style={{ flex: 1 }} />
            <span className="xl-st-btn">{XI.display(15)} Display Settings</span>
            <span className="xl-st-views">
              <span className="xlx-view" data-on="true">
                {XI.normalView(15)}
              </span>
              <span className="xlx-view">{XI.layoutView(15)}</span>
              <span className="xlx-view">{XI.breakView(15)}</span>
            </span>
            <span className="xl-zoom">
              <span className="xlx-z">{XI.minus(10)}</span>
              <span className="xl-zoom-track">
                <i className="xl-zoom-mid" />
                <i className="xl-zoom-thumb" style={{ left: "50%" }} />
              </span>
              <span className="xlx-z">{XI.plus(11)}</span>
              <span className="xlx-zpct">100%</span>
            </span>
          </div>
        </div>
      </div>

      {menu && (
        <div className="xlx-menu" role="menu" style={{ left: Math.min(menu.x, (root.current?.clientWidth ?? 800) - 236), bottom: Math.max(8, (root.current?.clientHeight ?? 600) - menu.y) }}>
          <MenuItem label="Insert..." />
          <MenuItem label="Delete" icon={<Fx n="delete_20_regular" s={16} />} />
          <MenuItem label="Rename" icon={<Fx n="edit_20_regular" s={16} />} />
          <MenuItem label="Move or Copy..." />
          <MenuItem label="View Code" />
          <MenuItem label="Protect Sheet..." icon={<Fx n="lock_shield_20_regular" s={16} />} />
          <MenuItem label="Tab Colour" sub />
          <i className="xlx-sep" />
          <MenuItem
            label="Hide"
            off={visible.length < 2}
            onClick={() => {
              setMenu(null);
              p.onHide?.(menu.sheet);
            }}
          />
          <MenuItem
            label="Unhide..."
            off={hidden.length === 0}
            onClick={() => {
              setMenu(null);
              setDialog(hidden.slice(0, 1));
            }}
          />
          <i className="xlx-sep" />
          <MenuItem label="Select All Sheets" />
        </div>
      )}

      {dialog && (
        <UnhideDialog
          names={hidden.map((i) => ({ i, name: p.sheets[i].name }))}
          picked={dialog}
          onPick={setDialog}
          onCancel={() => setDialog(null)}
          onOk={(idx) => {
            setDialog(null);
            if (!idx.length) return;
            p.onUnhide?.(idx);
            p.onActivate?.(idx[0]);
          }}
        />
      )}
    </div>
  );
}

function MenuItem({ label, icon, sub, off, onClick }: { label: string; icon?: ReactNode; sub?: boolean; off?: boolean; onClick?: () => void }) {
  return (
    <button type="button" role="menuitem" className="xlx-mi" disabled={off} aria-disabled={off} onClick={onClick ?? undefined}>
      <span className="xlx-mi-ico">{icon}</span>
      <span className="xlx-mi-label">{label}</span>
      {sub && <span className="xlx-mi-sub">{XI.chevronRight(10)}</span>}
    </button>
  );
}

/* Excel's Unhide dialog (Microsoft 365): "Unhide one or more sheets:", a
 * list that takes several (Ctrl or Shift), OK and Cancel, the help and close
 * buttons. Drawn from Microsoft's own support-article capture. */
function UnhideDialog({
  names,
  picked,
  onPick,
  onOk,
  onCancel,
}: {
  names: { i: number; name: string }[];
  picked: number[];
  onPick: (v: number[]) => void;
  onOk: (v: number[]) => void;
  onCancel: () => void;
}) {
  const choose = (e: React.MouseEvent, i: number) => {
    if (e.ctrlKey || e.metaKey) onPick(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i]);
    else if (e.shiftKey && picked.length) {
      const order = names.map((n) => n.i);
      const a = order.indexOf(picked[0]);
      const b = order.indexOf(i);
      onPick(order.slice(Math.min(a, b), Math.max(a, b) + 1));
    } else onPick([i]);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
      if (e.key === "Enter") onOk(picked);
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [picked, onOk, onCancel]);
  return (
    <div className="xlx-modal">
      <div className="xlx-dlg" role="dialog" aria-label="Unhide">
        <div className="xlx-dlg-title">
          <span>Unhide</span>
          <span className="xlx-dlg-help" title="Help">
            ?
          </span>
          <button type="button" className="xlx-dlg-x" aria-label="Close" onClick={onCancel}>
            <Fx n="dismiss_20_regular" s={16} />
          </button>
        </div>
        <div className="xlx-dlg-body">
          <div className="xlx-dlg-label">
            <u>U</u>nhide one or more sheets:
          </div>
          <div className="xlx-list" role="listbox" aria-multiselectable="true" aria-label="Unhide one or more sheets">
            {names.map((n) => (
              <div key={n.i} role="option" aria-selected={picked.includes(n.i)} className="xlx-opt" data-on={picked.includes(n.i)} onClick={(e) => choose(e, n.i)} onDoubleClick={() => onOk([n.i])}>
                {n.name}
              </div>
            ))}
          </div>
        </div>
        <div className="xlx-dlg-foot">
          <button type="button" className="xlx-dbtn" data-default="true" onClick={() => onOk(picked)}>
            OK
          </button>
          <button type="button" className="xlx-dbtn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* The Home ribbon, drawn with the Desk Ready Excel's classes and icons. */
function HomeRibbon() {
  const Group = ({ label, children, launch }: { label: string; children: ReactNode; launch?: boolean }) => (
    <div className="xl-group" data-k={label}>
      <div className="xl-group-body">{children}</div>
      <div className="xl-group-label">
        {label}
        {launch && <span className="xl-launch">{XI.launcher(9)}</span>}
      </div>
    </div>
  );
  const Big = ({ icon, label, drop }: { icon: ReactNode; label: ReactNode; drop?: boolean }) => (
    <span className="xl-big">
      {icon}
      <span className="xl-big-label">
        {label}
        {drop && <span className="xl-big-chev">{XI.chevron(8)}</span>}
      </span>
    </span>
  );
  const Small = ({ icon, label, title, drop }: { icon?: ReactNode; label?: string; title?: string; drop?: boolean }) => (
    <span className="xl-small" title={title ?? label}>
      {icon}
      {label && <span>{label}</span>}
      {drop && <span className="xl-small-chev">{XI.chevron(8)}</span>}
    </span>
  );
  const Combo = ({ v, w }: { v: string; w: number }) => (
    <span className="xl-combo xlx-combo" style={{ width: w }}>
      <span>{v}</span>
      {XI.chevron(8)}
    </span>
  );
  return (
    <div className="xl-ribbon-wrap">
      <div className="xl-ribbon">
        <Group label="Undo">
          <div className="xl-col">
            <Small icon={XI.undo(16)} title="Undo" />
            <Small icon={XI.redo(16)} title="Redo" />
          </div>
        </Group>
        <Group label="Clipboard" launch>
          <Big icon={XI.paste(32)} label="Paste" drop />
          <div className="xl-col">
            <Small icon={XI.cut(16)} title="Cut" />
            <Small icon={XI.copy(16)} title="Copy" drop />
            <Small icon={XI.painter(16)} title="Format Painter" />
          </div>
        </Group>
        <Group label="Font" launch>
          <div className="xl-col xl-col-font">
            <div className="xl-row">
              <Combo v="Aptos Narrow" w={118} />
              <Combo v="11" w={46} />
              <Small icon={XI.growFont(16)} title="Increase Font Size" />
              <Small icon={XI.shrinkFont(16)} title="Decrease Font Size" />
            </div>
            <div className="xl-row">
              <Small icon={XI.bold(16)} title="Bold" />
              <Small icon={XI.italic(16)} title="Italic" />
              <Small icon={XI.underline(16)} title="Underline" drop />
              <span className="xl-vsep" />
              <Small icon={XI.borders(16)} title="Bottom Border" drop />
              <span className="xl-vsep" />
              <Small icon={XI.fillColor(undefined, 16)} title="Fill Colour" drop />
              <Small icon={XI.fontColor(undefined, 16)} title="Font Colour" drop />
            </div>
          </div>
        </Group>
        <Group label="Alignment" launch>
          <div className="xl-col xl-col-align">
            <div className="xl-row">
              <Small icon={XI.alignTop(16)} title="Top Align" />
              <Small icon={XI.alignMiddle(16)} title="Middle Align" />
              <Small icon={XI.alignBottom(16)} title="Bottom Align" />
              <Small icon={XI.orientation(16)} title="Orientation" drop />
              <Small icon={XI.wrap(16)} label="Wrap Text" />
            </div>
            <div className="xl-row">
              <Small icon={XI.alignLeft(16)} title="Align Left" />
              <Small icon={XI.alignCenter(16)} title="Centre" />
              <Small icon={XI.alignRight(16)} title="Align Right" />
              <Small icon={XI.indentDec(16)} title="Decrease Indent" />
              <Small icon={XI.indentInc(16)} title="Increase Indent" />
              <Small icon={XI.merge(16)} label="Merge & Centre" drop />
            </div>
          </div>
        </Group>
        <Group label="Number" launch>
          <div className="xl-col">
            <div className="xl-row">
              <span className="xl-combo xl-combo-nf xlx-combo" style={{ width: 132 }}>
                <span>General</span>
                {XI.chevron(8)}
              </span>
            </div>
            <div className="xl-row">
              <Small icon={XI.accounting(16)} title="Accounting Number Format" drop />
              <Small icon={XI.percent(16)} title="Percent Style" />
              <Small icon={XI.comma(16)} title="Comma Style" />
              <span className="xl-vsep" />
              <Small icon={XI.incDec(16)} title="Increase Decimal" />
              <Small icon={XI.decDec(16)} title="Decrease Decimal" />
            </div>
          </div>
        </Group>
        <Group label="Styles">
          <div className="xl-col xlx-col-tight">
            <Small icon={XI.condFmt(16)} label="Conditional Formatting" drop />
            <Small icon={XI.formatTable(16)} label="Format as Table" drop />
            <Small icon={XI.cellStyles(16)} label="Cell Styles" drop />
          </div>
        </Group>
        <Group label="Cells">
          <div className="xl-col xlx-col-tight">
            <Small icon={XI.insertCells(16)} label="Insert" drop />
            <Small icon={XI.deleteCells(16)} label="Delete" drop />
            <Small icon={XI.formatCells(16)} label="Format" drop />
          </div>
        </Group>
        <Group label="Editing">
          <div className="xl-col xlx-col-tight">
            <Small icon={XI.autosum(16)} label="AutoSum" drop />
            <Small icon={XI.fillDown(16)} label="Fill" drop />
            <Small icon={XI.eraser(16)} label="Clear" drop />
          </div>
          <Big icon={XI.sortFilter(32)} label={<>Sort &amp;<br />Filter</>} drop />
          <Big icon={XI.findSelect(32)} label={<>Find &amp;<br />Select</>} drop />
        </Group>
        <Group label="Analysis">
          <Big icon={XI.analyze(32)} label={<>Analyse<br />Data</>} />
        </Group>
        <span className="xl-rb-collapse">{XI.chevron(9)}</span>
      </div>
    </div>
  );
}

/* The sheet: column letters, row numbers and the cells, with the active
 * cell's green border. Fills the space it is given; more columns and rows
 * than fit are simply cut off, as on screen. */
function Grid({ sheet, cell, onCell }: { sheet: XlSheet; cell: { r: number; c: number }; onCell: (c: { r: number; c: number }) => void }) {
  const cols = 30;
  const rows = 60;
  const w = (c: number) => sheet.widths?.[c] ?? DEFAULT_W;
  const lefts: number[] = [];
  let acc = 0;
  for (let c = 0; c < cols; c++) {
    lefts.push(acc);
    acc += w(c);
  }
  const headW = 34;
  return (
    <div className="xl-gridbox xlx-grid" style={{ ["--hw" as string]: `${headW}px` }}>
      <div className="xlx-corner" />
      <div className="xlx-colheads">
        {Array.from({ length: cols }, (_, c) => (
          <span key={c} className="xlx-ch" data-sel={c === cell.c || undefined} style={{ left: lefts[c], width: w(c) }}>
            {colName(c)}
          </span>
        ))}
      </div>
      <div className="xlx-rowheads">
        {Array.from({ length: rows }, (_, r) => (
          <span key={r} className="xlx-rh" data-sel={r === cell.r || undefined} style={{ top: r * ROW_H }}>
            {r + 1}
          </span>
        ))}
      </div>
      <div className="xlx-cells">
        <svg className="xlx-lines" width={acc} height={rows * ROW_H} aria-hidden="true">
          {lefts.slice(1).map((x) => (
            <line key={`v${x}`} x1={x - 0.5} x2={x - 0.5} y1={0} y2={rows * ROW_H} />
          ))}
          <line x1={acc - 0.5} x2={acc - 0.5} y1={0} y2={rows * ROW_H} />
          {Array.from({ length: rows }, (_, r) => (
            <line key={`h${r}`} x1={0} x2={acc} y1={(r + 1) * ROW_H - 0.5} y2={(r + 1) * ROW_H - 0.5} />
          ))}
        </svg>
        {sheet.rows.map((row, r) =>
          row.map((v, c) => {
            const t = textOf(v);
            if (!t && (typeof v === "string" || !v?.fill)) return null;
            const o: Exclude<XlCell, string> = typeof v === "string" ? { v } : v;
            const align = o.align ?? (numeric(t) ? "right" : "left");
            /* Left-aligned text runs on over empty cells to its right, as
             * in Excel; otherwise it is cut at the cell's edge. */
            const spill = align === "left" && !textOf(row[c + 1]);
            return (
              <span
                key={`${r}:${c}`}
                className="xlx-c"
                data-align={align}
                data-clip={!spill || undefined}
                style={{ left: lefts[c], top: r * ROW_H, minWidth: w(c), width: spill ? undefined : w(c), fontWeight: o.b ? 700 : undefined, background: o.fill, color: o.color }}
              >
                {t}
              </span>
            );
          }),
        )}
        <span
          className="xlx-active"
          style={{ left: lefts[cell.c] - 1, top: cell.r * ROW_H - 1, width: w(cell.c) + 1, height: ROW_H + 1 }}
          aria-hidden="true"
        >
          <i />
        </span>
        <div
          className="xlx-hit"
          onPointerDown={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - b.left;
            const y = e.clientY - b.top;
            let c = lefts.findIndex((l, i) => x >= l && x < l + w(i));
            if (c < 0) c = 0;
            onCell({ r: Math.max(0, Math.floor(y / ROW_H)), c });
          }}
        />
      </div>
    </div>
  );
}
