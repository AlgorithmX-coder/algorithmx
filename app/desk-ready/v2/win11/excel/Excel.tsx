"use client";

/* Excel for Microsoft 365 (Windows, 2025/2026 look): the green title bar
 * with AutoSave, Save, Undo and Redo, the file name and Search; the tab row;
 * the ribbon; the Name Box and formula bar; the sheet; the sheet tabs with
 * the horizontal scroll bar; and the status bar with the quick totals and
 * zoom. Built against Microsoft's published screenshots; drawn here. */

import "./excel.css";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSim } from "../ctx";
import { placeOf } from "../cloud";
import { Frame } from "../Frame";
import type { MenuItem } from "../types";
import { visibleBounds, type Win } from "../wm";
import { MAX_COLS, MAX_ROWS, addr, colName, isSingle, rangeText } from "./addr";
import { Backstage } from "./Backstage";
import { XlDialogs, FilterMenu } from "./Dialogs";
import { ColouredText, Grid, editorKeys } from "./Grid";
import { Ribbon } from "./Ribbon";
import { ExcelMark, XI } from "./xlIcons";
import { compute, displayText, effectiveFmt, formulaBarText, usedSize, valueOf } from "./workbook";
import { formatValue, isErr } from "./values";
import { isDirty, selText } from "./xlController";
import type { ExcelState, XlTab } from "./state";

const TABS: { id: XlTab; label: string }[] = [
  { id: "file", label: "File" },
  { id: "home", label: "Home" },
  { id: "insert", label: "Insert" },
  { id: "draw", label: "Draw" },
  { id: "pageLayout", label: "Page Layout" },
  { id: "formulas", label: "Formulas" },
  { id: "data", label: "Data" },
  { id: "review", label: "Review" },
  { id: "view", label: "View" },
  { id: "help", label: "Help" },
];

export function Excel({ win }: { win: Win }) {
  const { ctl, s, toDesign, scale } = useSim();
  const x = s.apps[win.id] as ExcelState | undefined;
  if (!x || x.kind !== "excel") return null;
  const id = win.id;
  const xl = ctl.excel;
  const dirty = isDirty(x);
  const saved = !!x.fileId && !dirty;
  const nameShown = x.start ? "Excel" : x.name;
  const place = x.fileId && s.fs.nodes[x.fileId] ? placeOf(s.fs, x.fileId) : "pc";
  const status = x.start ? "" : !x.fileId ? "" : saved ? (place === "library" ? "Saved to SharePoint" : place === "onedrive" ? "Saved to OneDrive" : "Saved to this PC") : "";
  const sh = x.wb.sheets[x.wb.active];
  const inTable = !x.start && sh.tables.some((t) => {
    const a = (x.sel[sh.id] ?? { active: { r: 0, c: 0 } }).active;
    return a.r >= t.range.r0 && a.r <= t.range.r1 && a.c >= t.range.c0 && a.c <= t.range.c1;
  });
  const tabs = [...TABS, ...(x.chartSel?.startsWith("pic") ? [{ id: "format" as XlTab, label: "Picture Format" }] : x.chartSel ? [{ id: "chartDesign" as XlTab, label: "Chart Design" }, { id: "format" as XlTab, label: "Format" }] : []), ...(inTable && !x.chartSel ? [{ id: "tableDesign" as XlTab, label: "Table Design" }] : [])];
  const tab = (x.tab === "chartDesign" || x.tab === "format") && !x.chartSel ? "home" : x.tab === "tableDesign" && !inTable ? "home" : x.tab;
  const b = visibleBounds(win);

  return (
    <Frame
      win={win}
      className="xl-win"
      blocked={false}
      bar={(drag, caps) => (
        <div className="xl-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <div className="xl-tb-left" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <span className="xl-tb-mark">
              <ExcelMark size={18} />
            </span>
            {!x.start && (
              <>
                <button
                  className="xl-autosave"
                  data-sim="excel.autosave"
                  title="AutoSave is available when the file is saved to OneDrive or SharePoint."
                  onClick={() => xl.message(id, "AutoSave", "AutoSave saves your changes as you go, but only for files kept in OneDrive or SharePoint. This file is on this PC, so AutoSave stays off. Save with Ctrl + S.", undefined, "info")}
                >
                  AutoSave
                  <span className="xl-toggle" data-on="false">
                    <i />
                    Off
                  </span>
                </button>
                <button className="xl-qat" data-sim="excel.qat.save" title="Save (Ctrl+S)" aria-label="Save" onClick={() => xl.save(id)}>
                  {XI.save(17)}
                </button>
                <button className="xl-qat" data-sim="excel.qat.undo" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!x.undo.length} onClick={() => xl.undo(id)}>
                  {XI.undo(17)}
                </button>
                <button className="xl-qat xl-qat-chev" aria-label="Undo list" disabled={!x.undo.length} onClick={(e) => {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  void r;
                  xl.message(id, "Undo", x.undo.length ? `You can undo: ${[...x.undo].reverse().slice(0, 6).map((u) => u.what).join(", ")}.` : "There is nothing to undo.", undefined, "info");
                }}>
                  {XI.chevron(8)}
                </button>
                <button className="xl-qat" data-sim="excel.qat.redo" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!x.redo.length} onClick={() => xl.redo(id)}>
                  {XI.redo(17)}
                </button>
              </>
            )}
          </div>
          <div className="xl-tb-name" data-sim="excel.title">
            <span className="xl-tb-file">{nameShown}</span>
            {!x.start && !x.fileId && !x.protectedView && <span className="xl-tb-status">- Excel</span>}
            {status && <span className="xl-tb-status"> • {status}</span>}
            {x.protectedView && <span className="xl-tb-status"> • Protected View</span>}
          </div>
          <div className="xl-tb-search" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <SearchBox id={id} />
          </div>
          <div className="xl-tb-right" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <span className="xl-tb-user">Jordan Miles</span>
            <span className="xl-avatar" title="Jordan Miles">JM</span>
          </div>
          {caps}
        </div>
      )}
    >
      <div className="xl" data-win-id={id} data-start={x.start || undefined}>
        {x.backstage ? (
          <Backstage id={id} x={x} />
        ) : (
          <>
            <div className="xl-tabsrow">
              <div className="xl-tabs" role="tablist">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    className="xl-tab"
                    data-ctx={t.id === "chartDesign" || t.id === "format" || t.id === "tableDesign" || undefined}
                    data-on={tab === t.id || undefined}
                    data-sim={`excel.tab.${t.id}`}
                    onClick={() => xl.setTab(id, t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span style={{ flex: 1 }} />
              <button className="xl-comments" data-sim="excel.comments" onClick={() => xl.message(id, "Comments", "Comments are notes and conversations about cells, for working on a workbook with colleagues. This workbook has no comments.", undefined, "info")}>
                {XI.comments(15)} Comments
              </button>
              <button className="xl-share" data-sim="excel.share" onClick={() => (x.fileId && placeOf(s.fs, x.fileId) !== "pc" ? ctl.cloud.openShare(x.fileId, "excel") : xl.message(id, "Share", x.fileId ? "This workbook is only on this PC, so nobody else can open it. To share it, save it into your OneDrive or your team's library first, then press Share." : "Save this workbook into your OneDrive or your team's library first, then press Share.", undefined, "info"))}>
                {XI.share(15)} Share
                <span className="xl-share-chev">{XI.chevron(8)}</span>
              </button>
            </div>
            {!x.protectedView && <Ribbon id={id} x={x} tab={tab} ctl={ctl} toDesign={toDesign} />}
            {x.protectedView && (
              <div className="xl-msgbar" data-sim="excel.protectedView">
                <span className="xl-msg-ico">{XI.shield(18)}</span>
                <b>PROTECTED VIEW</b>
                <span>Be careful: files from the internet can contain viruses. Unless you need to edit, it&apos;s safer to stay in Protected View.</span>
                <button className="xl-msg-btn" data-sim="excel.enableEditing" onClick={() => xl.enableEditing(id)}>
                  Enable Editing
                </button>
              </div>
            )}
            {x.toast && (
              <div className="xl-msgbar xl-msgbar-info" data-sim="excel.toast">
                <span>{x.toast.text}</span>
                <span style={{ flex: 1 }} />
                <button className="xl-msg-x" aria-label="Close" onClick={() => xl.patch(id, (y) => ({ ...y, toast: null }))}>
                  {XI.close(10)}
                </button>
              </div>
            )}
            {x.view.formulaBar && <FormulaBar id={id} x={x} />}
            <Grid id={id} x={x} />
            <SheetBar id={id} x={x} ctl={ctl} toDesign={toDesign} scale={scale} />
            <StatusBar id={id} x={x} />
          </>
        )}
        <XlDialogs id={id} x={x} />
        {x.filterMenu && <FilterMenu id={id} x={x} origin={{ x: b.x + (win.maximised ? 0 : 1), y: b.y + 40 + (win.maximised ? 0 : 1) }} />}
      </div>
    </Frame>
  );
}

/* ---------- Search (Alt+Q) ---------- */

function SearchBox({ id }: { id: string }) {
  const { ctl } = useSim();
  const [q, setQ] = useState("");
  return (
    <div className="xl-search">
      {XI.search(15)}
      <input
        data-sim="excel.search"
        placeholder="Search (Alt+Q)"
        aria-label="Search"
        value={q}
        spellCheck={false}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && q.trim()) {
            ctl.excel.message(id, "Search", `Search finds commands and help. For "${q.trim()}", look on the ribbon tabs: Home holds the everyday commands, Insert adds charts and tables, Data sorts and filters.`, undefined, "info");
            setQ("");
          }
          if (e.key === "Escape") setQ("");
        }}
      />
    </div>
  );
}

/* ---------- the Name Box and the formula bar ---------- */

function FormulaBar({ id, x }: { id: string; x: ExcelState }) {
  const { ctl, toDesign } = useSim();
  const xl = ctl.excel;
  const sh = x.wb.sheets[x.wb.active];
  const sel = x.sel[sh.id] ?? { ranges: [{ r0: 0, c0: 0, r1: 0, c1: 0 }], active: { r: 0, c: 0 }, anchor: { r: 0, c: 0 } };
  const ed = x.edit;
  const [nb, setNb] = useState<string | null>(null);
  const bar = useRef<HTMLInputElement>(null);
  const g = sel.ranges[sel.ranges.length - 1];
  // While dragging a range the Name Box shows its size ("3R x 2C").
  const nameText = ed?.point ? rangeText(ed.point.range) : ed ? addr(ed.at.r, ed.at.c) : addr(sel.active.r, sel.active.c);
  const value = ed ? ed.text : formulaBarText(x.wb, x.wb.active, sel.active.r, sel.active.c);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    // Enter in the formula bar puts the keyboard back on the sheet, as in Excel.
    if (!ed && document.activeElement === el) {
      el.closest<HTMLElement>(".w11-fit")?.focus({ preventScroll: true });
      return;
    }
    if (!ed || ed.from !== "bar") return;
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    if (el.value === ed.text && (el.selectionStart !== ed.caret || el.selectionEnd !== ed.caret)) el.setSelectionRange(ed.caret, ed.caret);
  });
  void g;
  return (
    <div className="xl-fbar">
      <div className="xl-namebox">
        <input
          data-sim="excel.nameBox"
          aria-label="Name Box"
          spellCheck={false}
          value={nb ?? nameText}
          onFocus={(e) => {
            setNb(nameText);
            setTimeout(() => e.target.select(), 0);
          }}
          onBlur={() => setNb(null)}
          onChange={(e) => setNb(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              if (xl.nameBox(id, nb ?? "")) {
                setNb(null);
                (e.target as HTMLInputElement).blur();
              }
            }
            if (e.key === "Escape") {
              setNb(null);
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
        <button className="xl-nb-drop" aria-label="Names" tabIndex={-1} onClick={(e) => {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const p = toDesign(r.left - 80, r.bottom);
          const tables = x.wb.sheets.flatMap((s) => s.tables.map((t) => ({ id: t.name, label: t.name, run: () => xl.selectRange(id, t.range, "nameBox") })));
          ctl.openMenu({ name: "excel.names", x: p.x, y: p.y, dropdown: true, items: tables.length ? tables : [{ id: "none", label: "(No names)", disabled: true }] });
        }}>
          {XI.chevron(9)}
        </button>
      </div>
      <span className="xl-fbar-grip" aria-hidden="true">⋮</span>
      <button className="xl-fbtn-x" data-sim="excel.cancel" aria-label="Cancel" title="Cancel" disabled={!ed} onClick={() => xl.cancelEdit(id)}>
        {XI.cross(14)}
      </button>
      <button className="xl-fbtn-x" data-sim="excel.enter" aria-label="Enter" title="Enter" disabled={!ed} onClick={() => xl.commit(id, "none")}>
        {XI.tick(14)}
      </button>
      <button className="xl-fbtn-x" data-sim="excel.fx" aria-label="Insert Function" title="Insert Function" onClick={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const p = toDesign(r.left, r.bottom);
        const fns = ["SUM", "AVERAGE", "COUNT", "MAX", "MIN", "IF", "COUNTIF", "SUMIF", "ROUND", "TODAY", "VLOOKUP", "XLOOKUP"];
        ctl.openMenu({ name: "excel.fx", x: p.x, y: p.y + 2, dropdown: true, items: fns.map((n) => ({ id: n, label: n, run: () => xl.insertFunction(id, n) })) });
      }}>
        {XI.fxSmall(15)}
      </button>
      <div className="xl-fbar-input">
        <div className="xl-fbar-mirror" aria-hidden="true">{ed?.text.startsWith("=") ? <ColouredText text={ed.text} /> : null}</div>
        <input
          ref={bar}
          data-sim="excel.formulaBar"
          aria-label="Formula Bar"
          spellCheck={false}
          value={value}
          readOnly={x.protectedView}
          style={{ color: ed?.text.startsWith("=") ? "transparent" : undefined }}
          onFocus={() => {
            const cur = ctl.get().apps[id] as ExcelState;
            if (!cur.edit && !cur.protectedView) xl.startEdit(id, "edit", undefined, "bar");
            else if (cur.edit && cur.edit.from !== "bar") xl.patch(id, (y) => (y.edit ? { ...y, edit: { ...y.edit, from: "bar", mode: "edit" } } : y));
          }}
          onChange={(e) => xl.setEditText(id, e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onSelect={(e) => {
            const el = e.currentTarget;
            const cur = ctl.get().apps[id] as ExcelState;
            if (cur.edit && el.selectionStart === el.selectionEnd && el.selectionStart !== cur.edit.caret) xl.setCaret(id, el.selectionStart ?? 0);
          }}
          onKeyDown={(e) => editorKeys(ctl, id, e, "bar")}
        />
      </div>
      <button className="xl-fbar-expand" aria-label="Expand Formula Bar" tabIndex={-1} onClick={() => undefined}>
        {XI.chevron(9)}
      </button>
    </div>
  );
}

/* ---------- sheet tabs and the horizontal scroll bar ---------- */

const TAB_COLOURS = ["#C00000", "#FF0000", "#FFC000", "#FFFF00", "#92D050", "#00B050", "#00B0F0", "#0070C0", "#002060", "#7030A0"];

/** Drawn again only when the tabs, the active sheet or the scroll change. */
const sheetBarSig = (x: ExcelState) => {
  const sh = x.wb.sheets[x.wb.active];
  return JSON.stringify([x.wb.sheets.map((s) => [s.name, s.tabColor ?? ""]), x.wb.active, x.scroll[sh.id] ?? null, usedSize(sh).cols]);
};
const SheetBar = memo(SheetBarImpl, (p, q) => p.id === q.id && p.ctl === q.ctl && sheetBarSig(p.x) === sheetBarSig(q.x));

type Sim = ReturnType<typeof useSim>;
function SheetBarImpl({ id, x, ctl, toDesign, scale }: { id: string; x: ExcelState; ctl: Sim["ctl"]; toDesign: Sim["toDesign"]; scale: Sim["scale"] }) {
  const xl = ctl.excel;
  const [renaming, setRenaming] = useState<number | null>(null);
  const [val, setVal] = useState("");
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (renaming !== null) setTimeout(() => ref.current?.select(), 0);
  }, [renaming]);
  const sh = x.wb.sheets[x.wb.active];
  const sc = x.scroll[sh.id] ?? { top: 0, left: 0 };
  const used = usedSize(sh);
  const maxC = Math.max(used.cols + 10, sc.left + 30);

  const finish = (commit: boolean) => {
    if (renaming === null) return;
    const i = renaming;
    setRenaming(null);
    if (commit && val.trim() !== x.wb.sheets[i].name) xl.renameSheet(id, i, val);
  };
  const tabMenu = (e: React.MouseEvent, i: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (i !== x.wb.active) xl.switchSheet(id, i);
    const p = toDesign(e.clientX, e.clientY);
    const items: MenuItem[] = [
      { id: "insert", label: "Insert...", run: () => xl.addSheet(id) },
      { id: "delete", label: "Delete", icon: "delete", run: () => xl.deleteSheet(id, i) },
      {
        id: "rename",
        label: "Rename",
        icon: "rename",
        run: () => {
          setVal(x.wb.sheets[i].name);
          setRenaming(i);
        },
      },
      {
        id: "move",
        label: "Move or Copy...",
        submenu: x.wb.sheets.map((s2, j) => ({ id: `m${j}`, label: j === i ? `(${s2.name})` : `Before ${s2.name}`, disabled: j === i, run: () => xl.moveSheet(id, i, j > i ? j - 1 : j) })).concat([{ id: "mend", label: "(move to end)", disabled: i === x.wb.sheets.length - 1, run: () => xl.moveSheet(id, i, x.wb.sheets.length - 1) }]),
      },
      { id: "code", label: "View Code", run: () => xl.message(id, "View Code", "View Code opens the place where programmers write macros. Office admin work does not need it.", undefined, "info") },
      { id: "protect", label: "Protect Sheet...", run: () => xl.message(id, "Protect Sheet", "Protect Sheet locks a sheet so colleagues can only change the cells you allow. Your manager may use it on shared rotas and timesheets.", undefined, "info") },
      { id: "colour", label: "Tab Colour", submenu: [...TAB_COLOURS.map((c) => ({ id: c, label: c === "#C00000" ? "Dark Red" : c === "#FF0000" ? "Red" : c === "#FFC000" ? "Orange" : c === "#FFFF00" ? "Yellow" : c === "#92D050" ? "Light Green" : c === "#00B050" ? "Green" : c === "#00B0F0" ? "Light Blue" : c === "#0070C0" ? "Blue" : c === "#002060" ? "Dark Blue" : "Purple", run: () => xl.tabColor(id, i, c) })), { id: "s", sep: true }, { id: "none", label: "No Colour", run: () => xl.tabColor(id, i, null) }] as MenuItem[] },
      { id: "s1", sep: true },
      { id: "hide", label: "Hide", disabled: x.wb.sheets.length < 2, run: () => xl.message(id, "Hide", "Hide tucks a sheet out of sight without deleting it. Right-click any tab and choose Unhide to bring it back.", undefined, "info") },
      { id: "unhide", label: "Unhide...", disabled: true },
      { id: "s2", sep: true },
      { id: "all", label: "Select All Sheets", run: () => undefined },
    ];
    ctl.openMenu({ name: "excel.sheetTab", x: p.x, y: p.y - 300, items });
  };

  return (
    <div className="xl-sheetbar">
      <div className="xl-sheetnav">
        <button aria-label="Previous sheet" data-sim="excel.sheetPrev" onClick={() => xl.switchSheet(id, Math.max(0, x.wb.active - 1))}>
          {XI.chevronLeft(10)}
        </button>
        <button aria-label="Next sheet" data-sim="excel.sheetNext" onClick={() => xl.switchSheet(id, Math.min(x.wb.sheets.length - 1, x.wb.active + 1))}>
          {XI.chevronRight(10)}
        </button>
      </div>
      <div className="xl-sheettabs" ref={tabsRef}>
        {x.wb.sheets.map((s2, i) => (
          <div
            key={s2.id}
            className="xl-stab"
            data-on={i === x.wb.active || undefined}
            data-over={drag && drag.over === i && drag.from !== i ? (drag.over < drag.from ? "before" : "after") : undefined}
            data-sim={`excel.sheet.${s2.name}`}
            style={{ ["--tabc" as string]: s2.tabColor ?? "transparent" }}
            onPointerDown={(e) => {
              if (e.button !== 0 || renaming === i) return;
              xl.switchSheet(id, i);
              const x0 = e.clientX;
              let moved = false;
              const mv = (ev: PointerEvent) => {
                if (!moved && Math.abs(ev.clientX - x0) / (scale() || 1) < 6) return;
                moved = true;
                const tabs = Array.from(tabsRef.current?.querySelectorAll<HTMLElement>(".xl-stab") ?? []);
                const over = tabs.findIndex((t) => {
                  const r = t.getBoundingClientRect();
                  return ev.clientX >= r.left && ev.clientX <= r.right;
                });
                setDrag({ from: i, over: over < 0 ? (ev.clientX < x0 ? 0 : tabs.length - 1) : over });
              };
              const up = () => {
                window.removeEventListener("pointermove", mv);
                window.removeEventListener("pointerup", up);
                setDrag((d) => {
                  if (d && moved && d.over !== d.from) setTimeout(() => xl.moveSheet(id, d.from, d.over), 0);
                  return null;
                });
              };
              window.addEventListener("pointermove", mv);
              window.addEventListener("pointerup", up);
            }}
            onDoubleClick={() => {
              setVal(s2.name);
              setRenaming(i);
            }}
            onContextMenu={(e) => tabMenu(e, i)}
          >
            {renaming === i ? (
              <input
                ref={ref}
                className="xl-stab-input"
                data-sim="excel.sheetRename"
                value={val}
                spellCheck={false}
                style={{ width: Math.max(40, val.length * 8 + 12) }}
                onChange={(e) => setVal(e.target.value)}
                onBlur={() => finish(true)}
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") {
                    e.preventDefault();
                    finish(true);
                  }
                  if (e.key === "Escape") finish(false);
                }}
              />
            ) : (
              s2.name
            )}
          </div>
        ))}
        <button className="xl-addsheet" data-sim="excel.addSheet" title="New sheet" aria-label="New sheet" onClick={() => xl.addSheet(id)}>
          {XI.plus(15)}
        </button>
      </div>
      <span className="xl-sheetbar-dots" aria-hidden="true">⋮</span>
      <div className="xl-hscroll">
        <button className="xl-sarrow" aria-label="Scroll left" onPointerDown={() => xl.setScroll(id, sc.top, Math.max(sh.freeze?.cols ?? 0, sc.left - 1))}>
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M6 1L2 4l4 3z" fill="#8a8a8a" /></svg>
        </button>
        <div className="xl-htrack">
          <div className="xl-hthumb" style={{ left: `${(sc.left / maxC) * 100}%`, width: `${Math.max(8, (14 / maxC) * 100)}%` }} />
        </div>
        <button className="xl-sarrow" aria-label="Scroll right" onPointerDown={() => xl.setScroll(id, sc.top, sc.left + 1)}>
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M2 1l4 3-4 3z" fill="#8a8a8a" /></svg>
        </button>
      </div>
    </div>
  );
}

/* ---------- the status bar ---------- */

function StatusBar({ id, x }: { id: string; x: ExcelState }) {
  const { ctl } = useSim();
  const xl = ctl.excel;
  const sh = x.wb.sheets[x.wb.active];
  const si = x.wb.active;
  const sel = x.sel[sh.id] ?? { ranges: [{ r0: 0, c0: 0, r1: 0, c1: 0 }], active: { r: 0, c: 0 }, anchor: { r: 0, c: 0 } };
  const comp = compute(x.wb, xl.today());
  const mode = x.edit ? (x.edit.point ? "Point" : x.edit.mode === "edit" ? "Edit" : "Enter") : x.ants ? (x.ants.cut ? "Select destination and press ENTER or choose Paste" : "Select destination and press ENTER or choose Paste") : "Ready";
  // The quick totals: Average, Count and Sum of what is selected.
  let count = 0;
  let nums = 0;
  let sum = 0;
  let firstFmt: ReturnType<typeof effectiveFmt>;
  const used = usedSize(sh);
  const multi = sel.ranges.length > 1 || !isSingle(sel.ranges[0]);
  if (multi) {
    for (const g of sel.ranges) {
      const r1 = Math.min(g.r1, Math.max(0, used.rows - 1));
      const c1 = Math.min(g.c1, Math.max(0, used.cols - 1));
      for (let r = g.r0; r <= r1; r++) {
        if (sh.hiddenRows.includes(r) || sh.filter?.hidden.includes(r)) continue;
        for (let c = g.c0; c <= c1; c++) {
          const v = valueOf(x.wb, comp, si, r, c);
          if (v === null || v === "") continue;
          count++;
          if (typeof v === "number") {
            nums++;
            sum += v;
            firstFmt ??= effectiveFmt(x.wb, si, r, c);
          }
        }
      }
    }
  }
  const fmtN = (n: number) => formatValue(Math.round(n * 1e9) / 1e9, firstFmt && firstFmt.type !== "percent" ? firstFmt : firstFmt);
  const zoomPos = x.zoom <= 100 ? ((x.zoom - 10) / 90) * 50 : 50 + ((x.zoom - 100) / 300) * 50;
  const circ = comp.circular.length ? `Circular References: ${comp.circular[0].split("!")[1]}` : "";
  return (
    <div className="xl-status">
      <span className="xl-st-mode" data-sim="excel.status.mode">
        {mode}
      </span>
      {circ && <span className="xl-st-item">{circ}</span>}
      <span className="xl-st-item xl-st-access" title="Accessibility: Good to go">
        {XI.access(14)} Accessibility: Good to go
      </span>
      <span style={{ flex: 1 }} />
      {multi && count > 1 && (
        <span className="xl-st-stats" data-sim="excel.status.stats">
          {nums > 0 && <span data-sim="excel.status.average">Average: {fmtN(sum / nums)}</span>}
          <span data-sim="excel.status.count">Count: {count}</span>
          {nums > 0 && <span data-sim="excel.status.sum">Sum: {fmtN(sum)}</span>}
        </span>
      )}
      <button className="xl-st-btn" title="Display Settings" onClick={() => ctl.info("display")}>
        {XI.display(15)} Display Settings
      </button>
      <span className="xl-st-views">
        <button title="Normal" data-on="true" aria-label="Normal" data-sim="excel.view.normal">
          {XI.normalView(15)}
        </button>
        <button title="Page Layout" aria-label="Page Layout" onClick={() => xl.message(id, "Page Layout", "Page Layout view shows the sheet as printed pages, with margins and headers. Switch back with the Normal button.", undefined, "info")}>
          {XI.layoutView(15)}
        </button>
        <button title="Page Break Preview" aria-label="Page Break Preview" onClick={() => xl.message(id, "Page Break Preview", "Page Break Preview shows where each printed page will end, as blue lines you can drag.", undefined, "info")}>
          {XI.breakView(15)}
        </button>
      </span>
      <span className="xl-zoom">
        <button aria-label="Zoom Out" data-sim="excel.zoomOut" onClick={() => xl.setZoom(id, Math.ceil(x.zoom / 10) * 10 - 10)}>
          {XI.minus(10)}
        </button>
        <span
          className="xl-zoom-track"
          data-sim="excel.zoomSlider"
          onPointerDown={(e) => {
            const el = e.currentTarget;
            const set = (cx: number) => {
              const r = el.getBoundingClientRect();
              const t = Math.max(0, Math.min(1, (cx - r.left) / r.width));
              const z = t <= 0.5 ? 10 + (t / 0.5) * 90 : 100 + ((t - 0.5) / 0.5) * 300;
              xl.setZoom(id, Math.abs(z - 100) < 6 ? 100 : z);
            };
            set(e.clientX);
            const mv = (ev: PointerEvent) => set(ev.clientX);
            const up = () => {
              window.removeEventListener("pointermove", mv);
              window.removeEventListener("pointerup", up);
            };
            window.addEventListener("pointermove", mv);
            window.addEventListener("pointerup", up);
          }}
        >
          <i className="xl-zoom-mid" />
          <i className="xl-zoom-thumb" style={{ left: `${zoomPos}%` }} />
        </span>
        <button aria-label="Zoom In" data-sim="excel.zoomIn" onClick={() => xl.setZoom(id, Math.floor(x.zoom / 10) * 10 + 10)}>
          {XI.plus(11)}
        </button>
        <button className="xl-zoom-pct" data-sim="excel.zoomPct" onClick={() => xl.setZoom(id, 100)}>
          {x.zoom}%
        </button>
      </span>
    </div>
  );
}

export { selText, colName, MAX_ROWS, MAX_COLS, displayText, isErr };
