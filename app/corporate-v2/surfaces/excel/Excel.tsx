"use client";

/* Excel for Windows (Microsoft 365, 2025/2026 look) as a props-driven,
 * read-only surface: the green title bar, the tab row, the Home ribbon, the
 * Name Box and formula bar, the sheet, the sheet tabs and the status bar.
 * Its look is the Desk Ready Excel's (app/desk-ready/v2/win11/excel), whose
 * stylesheet and icons it imports, so the two cannot drift apart.
 *
 * What works for real: switching sheets; right-clicking a sheet tab, or
 * pressing and holding it on a touch screen, opens Excel's sheet-tab menu; Unhide... opens Excel's Unhide dialog listing the
 * hidden sheets; OK reports which were chosen through onUnhide. Whether a
 * sheet is hidden is the caller's state.
 *
 * Also (X1): clicking a cell, dragging or Shift+clicking a range (reported
 * through onSelect); the formula bar shows the active cell's formula or
 * the value as Excel keeps it; cells can hold numbers shown as £, % or
 * dd/mm/yyyy (see sheet.ts); the status bar shows Average, Count and Sum
 * for a range. With tool="copilot" and a `copilot` prop, the Copilot
 * button floats in the sheet's corner and opens the Copilot pane on the
 * right (CopilotPane.tsx). Without them the surface is exactly as before. */

import "@/app/desk-ready/v2/win11/excel/excel.css";
import "./excel-x.css";
import "./excel-copilot.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { ExcelMark, XI } from "@/app/desk-ready/v2/win11/excel/xlIcons";
import { Fx } from "../outlook/icons";
import { CopilotButton, CopilotMark, CopilotPane, type XlCopilotProps } from "./CopilotPane";
import { cellAddress, cellText, colName, formulaBarText, isSingle, numericText, parseRange, rangeAddress, rangeOf, statusStats, type XlCell, type XlRange, type XlSelection, type XlSheet } from "./sheet";

export type { XlCell, XlRange, XlSelection, XlSheet };
export type { XlCopilotAction, XlCopilotBlock, XlCopilotMessage, XlCopilotMode, XlCopilotProps } from "./CopilotPane";
export { DATE, GBP, GBP0, NUM0, PCT, PCT1, splitSentences, xlDate } from "./sheet";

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
  /** The title bar's Minimise and Close buttons. Drawn only, unless given. */
  onMinimise?: () => void;
  onClose?: () => void;
  /** After the name: "Saved to this PC", "Saved". */
  status?: string;
  /** The tab menu or the Unhide dialog open from the start (for review). */
  initialUi?: { menuFor?: number; dialog?: boolean };
  /** A click, a drag or a Shift+click in the sheet, once the button is
   * released: the range, its address and the active cell. */
  onSelect?: (s: XlSelection) => void;
  /** The selection on first show and after a sheet change: "B5:C8", "C9". */
  initialSelection?: string;
  /** The learner's AI tool. Only "copilot" brings the Copilot button and
   * pane, and only with the `copilot` prop; any other tool works in its
   * own window, as it really would. */
  tool?: string;
  copilot?: XlCopilotProps;
};

/** How long a press on a sheet tab is held before its menu opens. */
export const LONG_PRESS_MS = 500;

const TABS = ["File", "Home", "Insert", "Draw", "Page Layout", "Formulas", "Data", "Review", "View", "Help"];
const DEFAULT_W = 64;
const ROW_H = 20;
type Sel = { a: { r: number; c: number }; b: { r: number; c: number } };
const startSel = (address?: string): Sel => {
  const g = address ? parseRange(address) : undefined;
  return g ? { a: { r: g.r1, c: g.c1 }, b: { r: g.r2, c: g.c2 } } : { a: { r: 0, c: 0 }, b: { r: 0, c: 0 } };
};

export function ExcelSurface(p: ExcelSurfaceProps) {
  const root = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; sheet: number } | null>(null);
  const [dialog, setDialog] = useState<number[] | null>(null);
  const [sel, setSel] = useState<Sel>(() => startSel(p.initialSelection));
  const cell = sel.a;
  const range = rangeOf(sel.a, sel.b);
  const hidden = p.sheets.map((s, i) => (s.hidden ? i : -1)).filter((i) => i >= 0);
  const visible = p.sheets.map((s, i) => (s.hidden ? -1 : i)).filter((i) => i >= 0);
  const sh = p.sheets[p.active] ?? p.sheets[visible[0] ?? 0];
  const cp = p.tool === "copilot" ? p.copilot : undefined;
  const stats = statusStats(sh, range);
  const onSel = (next: Sel, done: boolean) => {
    setSel(next);
    if (!done) return;
    const g = rangeOf(next.a, next.b);
    p.onSelect?.({ ...g, address: rangeAddress(g), active: next.a });
  };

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

  const firstSheet = useRef(true);
  useEffect(() => {
    if (firstSheet.current) {
      firstSheet.current = false;
      return;
    }
    setSel(startSel(p.initialSelection));
  }, [p.active]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const menuAt = (x: number, y: number, i: number) => {
    const box = root.current!.getBoundingClientRect();
    if (i !== p.active) p.onActivate?.(i);
    setMenu({ x: x - box.left, y: y - box.top, sheet: i });
  };
  const tabMenu = (e: React.MouseEvent, i: number) => {
    e.preventDefault();
    menuAt(e.clientX, e.clientY, i);
  };
  /* A touch screen has no right button, and iPhone Safari never fires
   * contextmenu: pressing and holding a sheet tab for half a second opens
   * the same menu, as it does in Excel for iPhone. Moving the finger
   * first cancels it. */
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const endPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  const startPress = (e: React.PointerEvent, i: number) => {
    if (e.pointerType === "mouse") return;
    endPress();
    const { clientX: x, clientY: y } = e;
    press.current = { x, y, timer: window.setTimeout(() => {
      press.current = null;
      menuAt(x, y, i);
    }, LONG_PRESS_MS) };
  };
  const movePress = (e: React.PointerEvent) => {
    if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) endPress();
  };
  useEffect(() => {
    const held = press;
    return () => {
      if (held.current) window.clearTimeout(held.current.timer);
    };
  }, []);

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
            <WinCaps onMinimise={p.onMinimise} onClose={p.onClose} />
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
          <HomeRibbon copilot={cp && cp.button === "ribbon" ? () => cp.onOpen?.(!cp.open) : undefined} />
          <div className="xlx-body">
          <div className="xlx-main">
          <div className="xl-fbar">
            <div className="xl-namebox">
              <span className="xlx-nb">{cellAddress(cell.r, cell.c)}</span>
              <span className="xl-nb-drop">{XI.chevron(9)}</span>
            </div>
            <span className="xl-fbar-grip" aria-hidden="true">
              ⋮
            </span>
            <span className="xl-fbtn-x xlx-off">{XI.cross(14)}</span>
            <span className="xl-fbtn-x xlx-off">{XI.tick(14)}</span>
            <span className="xl-fbtn-x">{XI.fxSmall(15)}</span>
            <div className="xl-fbar-input">
              <span className="xlx-fval">{formulaBarText(sh.rows[cell.r]?.[cell.c])}</span>
            </div>
            <span className="xl-fbar-expand">{XI.chevron(9)}</span>
          </div>
          <Grid sheet={sh} sel={sel} onSel={onSel}>
            {cp && !cp.open && cp.button !== "ribbon" && <CopilotButton onOpen={() => cp.onOpen?.(true)} />}
          </Grid>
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
                    onPointerDown={(e) => {
                      if (e.button === 0) p.onActivate?.(i);
                      startPress(e, i);
                    }}
                    onPointerMove={movePress}
                    onPointerUp={endPress}
                    onPointerCancel={endPress}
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
          </div>
          {cp && cp.open && <CopilotPane {...cp} />}
          </div>
          <div className="xl-status">
            <span className="xl-st-mode">Ready</span>
            <span className="xl-st-item xl-st-access">{XI.access(14)} Accessibility: Investigate</span>
            <span style={{ flex: 1 }} />
            {stats && (
              <span className="xlx-st-stats">
                {stats.average !== undefined && <span>Average: {stats.average}</span>}
                <span>Count: {stats.count}</span>
                {stats.sum !== undefined && <span>Sum: {stats.sum}</span>}
              </span>
            )}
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

/* The Home ribbon, drawn with the Desk Ready Excel's classes and icons.
 * `copilot`, when given, is the Copilot button moved to the ribbon. */
function HomeRibbon({ copilot }: { copilot?: () => void }) {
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
        {copilot && (
          <Group label="Copilot">
            <button type="button" className="xl-big xlx-rb-copilot" onClick={copilot} title="Copilot (Alt+C)">
              <CopilotMark s={30} />
              <span className="xl-big-label">Copilot</span>
            </button>
          </Group>
        )}
        <span className="xl-rb-collapse">{XI.chevron(9)}</span>
      </div>
    </div>
  );
}

/* The sheet: column letters, row numbers and the cells, with the active
 * cell's green border, or a range's tint and border. Fills the space it is
 * given; more columns and rows than fit are simply cut off, as on screen.
 * Press, drag and release selects a range; Shift+click stretches it. */
function Grid({ sheet, sel, onSel, children }: { sheet: XlSheet; sel: Sel; onSel: (s: Sel, done: boolean) => void; children?: ReactNode }) {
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
  const cell = sel.a;
  const g = rangeOf(sel.a, sel.b);
  const multi = !isSingle(g);
  const drag = useRef(false);
  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    let c = lefts.findIndex((l, i) => x >= l && x < l + w(i));
    if (c < 0) c = x < 0 ? 0 : cols - 1;
    return { r: Math.min(rows - 1, Math.max(0, Math.floor(y / ROW_H))), c };
  };

  /* A range: the tint over every cell but the active one, and one border. */
  let range: ReactNode = null;
  if (multi) {
    const x1 = lefts[g.c1];
    const x2 = lefts[g.c2] + w(g.c2);
    const y1 = g.r1 * ROW_H;
    const y2 = (g.r2 + 1) * ROW_H;
    const ax1 = lefts[cell.c];
    const ax2 = ax1 + w(cell.c);
    const ay1 = cell.r * ROW_H;
    const ay2 = ay1 + ROW_H;
    const rects = [
      [x1, y1, x2, ay1],
      [x1, ay2, x2, y2],
      [x1, ay1, ax1, ay2],
      [ax2, ay1, x2, ay2],
    ].filter(([a, b, c, d]) => c > a && d > b);
    range = (
      <>
        {rects.map(([a, b, c, d]) => (
          <span key={`${a}:${b}`} className="xlx-rfill" style={{ left: a, top: b, width: c - a, height: d - b }} aria-hidden="true" />
        ))}
        <span className="xlx-rbox" style={{ left: x1 - 1, top: y1 - 1, width: x2 - x1 + 1, height: y2 - y1 + 1 }} aria-hidden="true">
          <i />
        </span>
      </>
    );
  }

  return (
    <div className="xl-gridbox xlx-grid" style={{ ["--hw" as string]: `${headW}px` }}>
      <div className="xlx-corner" />
      <div className="xlx-colheads">
        {Array.from({ length: cols }, (_, c) => (
          <span key={c} className="xlx-ch" data-sel={(c >= g.c1 && c <= g.c2) || undefined} style={{ left: lefts[c], width: w(c) }}>
            {colName(c)}
          </span>
        ))}
      </div>
      <div className="xlx-rowheads">
        {Array.from({ length: rows }, (_, r) => (
          <span key={r} className="xlx-rh" data-sel={(r >= g.r1 && r <= g.r2) || undefined} style={{ top: r * ROW_H }}>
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
            const t = cellText(v);
            if (!t && (typeof v === "string" || !v?.fill)) return null;
            const o: Exclude<XlCell, string> = typeof v === "string" ? { v } : v;
            const align = o.align ?? (o.n !== undefined || numericText(t) ? "right" : "left");
            /* Left-aligned text runs on over empty cells to its right, as
             * in Excel; otherwise it is cut at the cell's edge. */
            const spill = align === "left" && !cellText(row[c + 1]);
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
        {range}
        {!multi && (
          <span
            className="xlx-active"
            style={{ left: lefts[cell.c] - 1, top: cell.r * ROW_H - 1, width: w(cell.c) + 1, height: ROW_H + 1 }}
            aria-hidden="true"
          >
            <i />
          </span>
        )}
        <div
          className="xlx-hit"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            const p = at(e);
            drag.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            onSel(e.shiftKey ? { a: sel.a, b: p } : { a: p, b: p }, false);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const p = at(e);
            if (p.r !== sel.b.r || p.c !== sel.b.c) onSel({ a: sel.a, b: p }, false);
          }}
          onPointerUp={(e) => {
            if (!drag.current) return;
            drag.current = false;
            onSel({ a: sel.a, b: at(e) }, true);
          }}
          onPointerCancel={() => {
            drag.current = false;
          }}
        />
      </div>
      {children}
    </div>
  );
}
