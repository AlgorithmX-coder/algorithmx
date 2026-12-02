"use client";

/* Excel's own boxes: Sort, Remove Duplicates, Find and Replace, the
 * Highlight Cells Rules boxes, Insert Chart, Create Table, Data Validation,
 * Insert / Delete cells, Column Width, Go To, the save box, Excel's message
 * boxes; and the AutoFilter drop-down. Each holds its state in the window's
 * state, so "Do it for me" can fill it in visibly. */

import { useEffect, useRef } from "react";
import { useSim } from "../ctx";
import { colName, parseRange, rangeText } from "./addr";
import { ChartView } from "./ChartView";
import { XI } from "./xlIcons";
import { CF_LOOKS, chartData, compute, displayText, looksLikeHeader, type CfLook, type ChartKind, type FilterCrit } from "./workbook";
import type { ExcelState, XlDialog } from "./state";

/** Tick boxes act on click: inside the scaled simulator a mouse click on a
 * tick box does not always reach React as a change, a click always does. */
const noop = () => undefined;
type Ctl = ReturnType<typeof useSim>["ctl"];

function Box({ title, children, foot, onClose, width = 420, sim }: { title: string; children: React.ReactNode; foot: React.ReactNode; onClose: () => void; width?: number; sim: string }) {
  return (
    <div className="xl-dlg-back" onPointerDown={(e) => e.stopPropagation()}>
      <div className="xl-dlg" role="dialog" aria-label={title} style={{ width }} data-sim={sim}>
        <div className="xl-dlg-title">
          <span>{title}</span>
          <span style={{ flex: 1 }} />
          <button className="xl-dlg-help" aria-label="Help" tabIndex={-1}>
            ?
          </button>
          <button className="xl-dlg-x" aria-label="Close" data-sim={`${sim}.close`} onClick={onClose}>
            {XI.close(11)}
          </button>
        </div>
        <div className="xl-dlg-body">{children}</div>
        <div className="xl-dlg-foot">{foot}</div>
      </div>
    </div>
  );
}

const Btn = ({ label, onClick, primary, sim, disabled }: { label: string; onClick: () => void; primary?: boolean; sim: string; disabled?: boolean }) => (
  <button className="xl-dbtn" data-primary={primary || undefined} data-sim={sim} onClick={onClick} disabled={disabled}>
    {label}
  </button>
);

export function XlDialogs({ id, x }: { id: string; x: ExcelState }) {
  const { ctl } = useSim();
  const d = x.dialog;
  if (!d) return null;
  const xl = ctl.excel;
  const close = () => xl.closeDialog(id);
  const set = (p: Partial<XlDialog>) => xl.patchDialog(id, p);
  const sh = x.wb.sheets[x.wb.active];
  const comp = compute(x.wb, xl.today());
  const colLabel = (range: { r0: number }, header: boolean, c: number) => (header ? displayText(x.wb, comp, x.wb.active, range.r0, c) || `Column ${colName(c)}` : `Column ${colName(c)}`);

  switch (d.kind) {
    case "message":
      return (
        <Box
          title={d.title}
          sim="excel.msg"
          width={Math.min(560, Math.max(380, d.body.length * 2.2))}
          onClose={() => xl.closeDialog(id, d.buttons.find((b) => ["cancel", "no", "ok"].includes(b.id))?.id)}
          foot={d.buttons.map((b) => <Btn key={b.id} label={b.label} primary={b.primary} sim={`excel.msg.${b.id}`} onClick={() => xl.closeDialog(id, b.id)} />)}
        >
          <div className="xl-msgbody">
            <span className="xl-msgicon">{d.icon === "error" ? XI.errorIco(32) : d.icon === "info" ? XI.infoIco(32) : XI.warn(32)}</span>
            <p>{d.body}</p>
          </div>
        </Box>
      );
    case "sort": {
      const cols = Array.from({ length: d.range.c1 - d.range.c0 + 1 }, (_, i) => d.range.c0 + i);
      return (
        <Box
          title="Sort"
          sim="excel.sort"
          width={620}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.sort.ok" onClick={() => xl.sortDialogOk(id)} />
              <Btn label="Cancel" sim="excel.sort.cancel" onClick={close} />
            </>
          }
        >
          <div className="xl-sort-tools">
            <button className="xl-dbtn-flat" data-sim="excel.sort.addLevel" onClick={() => set({ levels: [...d.levels, { col: cols.find((c) => !d.levels.some((l) => l.col === c)) ?? cols[0], dir: "asc" }] })}>
              {XI.plus(12)} Add Level
            </button>
            <button className="xl-dbtn-flat" data-sim="excel.sort.deleteLevel" disabled={d.levels.length < 2} onClick={() => set({ levels: d.levels.slice(0, -1) })}>
              {XI.close(9)} Delete Level
            </button>
            <button className="xl-dbtn-flat" disabled>
              Copy Level
            </button>
            <span style={{ flex: 1 }} />
            <label className="xl-chk">
              <input type="checkbox" data-sim="excel.sort.header" checked={d.header} onChange={noop} onClick={() => set({ header: !d.header })} /> My data has headers
            </label>
          </div>
          <div className="xl-sort-grid">
            <b>Column</b>
            <b>Sort On</b>
            <b>Order</b>
            {d.levels.map((l, i) => (
              <Row3 key={i}>
                <label className="xl-sort-cell">
                  <span>{i === 0 ? "Sort by" : "Then by"}</span>
                  <select
                    data-sim={`excel.sort.col${i}`}
                    value={l.col}
                    onChange={(e) => set({ levels: d.levels.map((q, j) => (j === i ? { ...q, col: Number(e.target.value) } : q)) })}
                  >
                    {cols.map((c) => (
                      <option key={c} value={c}>
                        {colLabel(d.range, d.header, c)}
                      </option>
                    ))}
                  </select>
                </label>
                <select disabled value="v">
                  <option value="v">Cell Values</option>
                </select>
                <select data-sim={`excel.sort.dir${i}`} value={l.dir} onChange={(e) => set({ levels: d.levels.map((q, j) => (j === i ? { ...q, dir: e.target.value as "asc" | "desc" } : q)) })}>
                  <option value="asc">{isNumberCol(x, d.range, l.col, d.header) ? "Smallest to Largest" : "A to Z"}</option>
                  <option value="desc">{isNumberCol(x, d.range, l.col, d.header) ? "Largest to Smallest" : "Z to A"}</option>
                </select>
              </Row3>
            ))}
          </div>
        </Box>
      );
    }
    case "sortWarn":
      return (
        <Box
          title="Sort Warning"
          sim="excel.sortWarn"
          width={440}
          onClose={close}
          foot={
            <>
              <Btn label="Sort..." primary sim="excel.sortWarn.ok" onClick={() => xl.sortWarnOk(id)} />
              <Btn label="Cancel" sim="excel.sortWarn.cancel" onClick={close} />
            </>
          }
        >
          <p className="xl-p">Microsoft Excel found data next to your selection. Since you have not selected this data, it will not be sorted.</p>
          <p className="xl-p">What do you want to do?</p>
          <label className="xl-radio">
            <input type="radio" data-sim="excel.sortWarn.expand" checked={d.expand} onChange={noop} onClick={() => set({ expand: true })} /> Expand the selection
          </label>
          <label className="xl-radio">
            <input type="radio" data-sim="excel.sortWarn.current" checked={!d.expand} onChange={noop} onClick={() => set({ expand: false })} /> Continue with the current selection
          </label>
        </Box>
      );
    case "removeDup": {
      const cols = Array.from({ length: d.range.c1 - d.range.c0 + 1 }, (_, i) => d.range.c0 + i);
      return (
        <Box
          title="Remove Duplicates"
          sim="excel.removeDup"
          width={440}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.removeDup.ok" disabled={!d.cols.length} onClick={() => xl.removeDuplicatesOk(id)} />
              <Btn label="Cancel" sim="excel.removeDup.cancel" onClick={close} />
            </>
          }
        >
          <p className="xl-p">To delete duplicate values, select one or more columns that contain duplicates.</p>
          <div className="xl-rd-tools">
            <button className="xl-dbtn-flat" data-sim="excel.removeDup.selectAll" onClick={() => set({ cols })}>
              Select All
            </button>
            <button className="xl-dbtn-flat" data-sim="excel.removeDup.unselectAll" onClick={() => set({ cols: [] })}>
              Unselect All
            </button>
            <span style={{ flex: 1 }} />
            <label className="xl-chk">
              <input type="checkbox" data-sim="excel.removeDup.header" checked={d.header} onChange={noop} onClick={() => set({ header: !d.header })} /> My data has headers
            </label>
          </div>
          <div className="xl-listbox">
            <div className="xl-lb-h">Columns</div>
            {cols.map((c) => (
              <label key={c} className="xl-chk xl-lb-row">
                <input type="checkbox" data-sim={`excel.removeDup.col.${colName(c)}`} checked={d.cols.includes(c)} onChange={noop} onClick={() => set({ cols: d.cols.includes(c) ? d.cols.filter((q) => q !== c) : [...d.cols, c].sort((a, b) => a - b) })} />
                {colLabel(d.range, d.header, c)}
              </label>
            ))}
          </div>
        </Box>
      );
    }
    case "find":
      return (
        <Box
          title="Find and Replace"
          sim="excel.find"
          width={500}
          onClose={close}
          foot={
            <>
              {d.tab === "replace" && <Btn label="Replace All" sim="excel.find.replaceAll" onClick={() => xl.replaceAll(id)} />}
              <Btn label="Find All" sim="excel.find.all" onClick={() => xl.findNext(id)} />
              <Btn label="Find Next" primary sim="excel.find.next" onClick={() => xl.findNext(id)} />
              <Btn label="Close" sim="excel.find.close" onClick={close} />
            </>
          }
        >
          <div className="xl-dtabs">
            <button data-on={d.tab === "find" || undefined} data-sim="excel.find.tabFind" onClick={() => set({ tab: "find" })}>
              Find
            </button>
            <button data-on={d.tab === "replace" || undefined} data-sim="excel.find.tabReplace" onClick={() => set({ tab: "replace" })}>
              Replace
            </button>
          </div>
          <label className="xl-frow">
            <span>Find what:</span>
            <AutoInput sim="excel.find.what" value={d.query} onChange={(v) => set({ query: v })} onEnter={() => xl.findNext(id)} />
          </label>
          {d.tab === "replace" && (
            <label className="xl-frow">
              <span>Replace with:</span>
              <input data-sim="excel.find.with" value={d.repl} onChange={(e) => set({ repl: e.target.value })} onKeyDown={(e) => e.stopPropagation()} />
            </label>
          )}
          <div className="xl-find-opts">
            <label className="xl-chk">
              <input type="checkbox" checked={d.matchCase} onChange={noop} onClick={() => set({ matchCase: !d.matchCase })} /> Match case
            </label>
            <label className="xl-chk">
              <input type="checkbox" checked={d.entire} onChange={noop} onClick={() => set({ entire: !d.entire })} /> Match entire cell contents
            </label>
          </div>
        </Box>
      );
    case "cf": {
      const titles: Record<string, [string, string]> = {
        gt: ["Greater Than", "Format cells that are GREATER THAN:"],
        lt: ["Less Than", "Format cells that are LESS THAN:"],
        between: ["Between", "Format cells that are BETWEEN:"],
        eq: ["Equal To", "Format cells that are EQUAL TO:"],
        text: ["Text That Contains", "Format cells that contain the text:"],
        duplicate: ["Duplicate Values", "Format cells that contain:"],
      };
      const [title, prompt] = titles[d.rule] ?? ["Rule", ""];
      return (
        <Box
          title={title}
          sim="excel.cf"
          width={460}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.cf.ok" onClick={() => xl.cfOk(id)} />
              <Btn label="Cancel" sim="excel.cf.cancel" onClick={close} />
            </>
          }
        >
          <p className="xl-p">{prompt}</p>
          <div className="xl-cf-row">
            {d.rule === "duplicate" ? (
              <select disabled value="dup">
                <option value="dup">Duplicate</option>
              </select>
            ) : (
              <AutoInput sim="excel.cf.value" value={d.a} onChange={(v) => set({ a: v })} onEnter={() => xl.cfOk(id)} />
            )}
            {d.rule === "between" && (
              <>
                <span>and</span>
                <input data-sim="excel.cf.value2" value={d.b} onChange={(e) => set({ b: e.target.value })} onKeyDown={(e) => e.stopPropagation()} />
              </>
            )}
            <span>with</span>
            <select data-sim="excel.cf.look" value={d.look} onChange={(e) => set({ look: e.target.value as CfLook })}>
              {Object.entries(CF_LOOKS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <p className="xl-p xl-muted">Applies to {rangeText(d.range)}</p>
        </Box>
      );
    }
    case "chart": {
      const kinds: [ChartKind, string][] = [
        ["column", "Clustered Column"],
        ["bar", "Clustered Bar"],
        ["line", "Line"],
        ["pie", "Pie"],
      ];
      const data = chartData(x.wb, x.wb.active, d.range, xl.today());
      return (
        <Box
          title="Insert Chart"
          sim="excel.chartDlg"
          width={720}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.chartDlg.ok" onClick={() => xl.chartDialogOk(id)} />
              <Btn label="Cancel" sim="excel.chartDlg.cancel" onClick={close} />
            </>
          }
        >
          <div className="xl-dtabs">
            <button data-on={d.tab === "recommended" || undefined} data-sim="excel.chartDlg.recommended" onClick={() => set({ tab: "recommended" })}>
              Recommended Charts
            </button>
            <button data-on={d.tab === "all" || undefined} data-sim="excel.chartDlg.all" onClick={() => set({ tab: "all" })}>
              All Charts
            </button>
          </div>
          <div className="xl-chartdlg">
            <div className="xl-chartlist">
              {kinds.map(([k, label]) => (
                <button key={k} className="xl-chartpick" data-on={d.pick === k || undefined} data-sim={`excel.chartDlg.${k}`} onClick={() => set({ pick: k })}>
                  {k === "column" ? XI.colChart(30) : k === "bar" ? XI.barChart(30) : k === "line" ? XI.lineChart(30) : XI.pieChart(30)}
                  {d.tab === "all" && <span>{label}</span>}
                </button>
              ))}
            </div>
            <div className="xl-chartprev">
              <b>{kinds.find((k) => k[0] === d.pick)?.[1]}</b>
              <div className="xl-chartprev-box">
                <ChartView kind={d.pick} data={data} title={data.series.length === 1 ? data.series[0].name : "Chart Title"} w={420} h={250} legend={d.pick === "pie" ? "right" : "bottom"} />
              </div>
              <p className="xl-muted">{d.pick === "pie" ? "A pie chart shows how parts make up a whole. Use it for one list of numbers." : d.pick === "line" ? "A line chart shows a trend over time, such as sales each day." : "A column chart compares values across a few categories."}</p>
            </div>
          </div>
        </Box>
      );
    }
    case "table":
      return (
        <Box
          title="Create Table"
          sim="excel.tableDlg"
          width={340}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.tableDlg.ok" onClick={() => xl.tableOk(id)} />
              <Btn label="Cancel" sim="excel.tableDlg.cancel" onClick={close} />
            </>
          }
        >
          <p className="xl-p">Where is the data for your table?</p>
          <AutoInput sim="excel.tableDlg.ref" value={d.ref} onChange={(v) => set({ ref: v })} onEnter={() => xl.tableOk(id)} />
          <label className="xl-chk" style={{ marginTop: 10 }}>
            <input type="checkbox" data-sim="excel.tableDlg.header" checked={d.header} onChange={noop} onClick={() => set({ header: !d.header })} /> My table has headers
          </label>
        </Box>
      );
    case "validation":
      return (
        <Box
          title="Data Validation"
          sim="excel.dv"
          width={440}
          onClose={close}
          foot={
            <>
              <Btn label="Clear All" sim="excel.dv.clear" onClick={() => xl.validationOk(id, true)} />
              <span style={{ flex: 1 }} />
              <Btn label="OK" primary sim="excel.dv.ok" onClick={() => xl.validationOk(id)} />
              <Btn label="Cancel" sim="excel.dv.cancel" onClick={close} />
            </>
          }
        >
          <div className="xl-dtabs">
            <button data-on>Settings</button>
            <button disabled>Input Message</button>
            <button disabled>Error Alert</button>
          </div>
          <p className="xl-p">Validation criteria</p>
          <label className="xl-frow">
            <span>Allow:</span>
            <select value="list" disabled>
              <option value="list">List</option>
            </select>
          </label>
          <label className="xl-frow">
            <span>Source:</span>
            <AutoInput sim="excel.dv.source" value={d.source} onChange={(v) => set({ source: v })} onEnter={() => xl.validationOk(id)} />
          </label>
          <p className="xl-p xl-muted">Type the choices with commas between them, for example: Early, Late, Off</p>
        </Box>
      );
    case "cells":
      return (
        <Box
          title={d.op === "insert" ? "Insert" : "Delete"}
          sim="excel.cellsDlg"
          width={260}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.cellsDlg.ok" onClick={() => xl.cellsDialogOk(id)} />
              <Btn label="Cancel" sim="excel.cellsDlg.cancel" onClick={close} />
            </>
          }
        >
          <p className="xl-p">{d.op === "insert" ? "Insert" : "Delete"}</p>
          {(d.op === "insert"
            ? ([
                ["right", "Shift cells right"],
                ["down", "Shift cells down"],
                ["row", "Entire row"],
                ["col", "Entire column"],
              ] as const)
            : ([
                ["left", "Shift cells left"],
                ["up", "Shift cells up"],
                ["row", "Entire row"],
                ["col", "Entire column"],
              ] as const)
          ).map(([k, l]) => (
            <label key={k} className="xl-radio">
              <input type="radio" data-sim={`excel.cellsDlg.${k}`} checked={d.choice === k} onChange={noop} onClick={() => set({ choice: k })} /> {l}
            </label>
          ))}
        </Box>
      );
    case "size": {
      const ok = () => {
        const n = Number(d.value);
        if (!Number.isFinite(n) || n < 0) return;
        const sel = x.sel[sh.id] ?? { ranges: [{ r0: 0, c0: 0, r1: 0, c1: 0 }] };
        const g = sel.ranges[sel.ranges.length - 1];
        const idx = d.axis === "col" ? Array.from({ length: Math.min(60, g.c1 - g.c0 + 1) }, (_, i) => g.c0 + i) : Array.from({ length: Math.min(500, g.r1 - g.r0 + 1) }, (_, i) => g.r0 + i);
        xl.closeDialog(id);
        xl.resize(id, d.axis, idx, Math.round(n), "dialog");
      };
      return (
        <Box
          title={d.axis === "col" ? "Column Width" : "Row Height"}
          sim="excel.sizeDlg"
          width={260}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.sizeDlg.ok" onClick={ok} />
              <Btn label="Cancel" sim="excel.sizeDlg.cancel" onClick={close} />
            </>
          }
        >
          <label className="xl-frow">
            <span>{d.axis === "col" ? "Column width (pixels):" : "Row height (pixels):"}</span>
            <AutoInput sim="excel.sizeDlg.value" value={d.value} onChange={(v) => set({ value: v })} onEnter={ok} />
          </label>
        </Box>
      );
    }
    case "goto": {
      const ok = () => {
        if (xl.nameBox(id, d.ref)) xl.closeDialog(id);
      };
      return (
        <Box
          title="Go To"
          sim="excel.goto"
          width={320}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.goto.ok" onClick={ok} />
              <Btn label="Cancel" sim="excel.goto.cancel" onClick={close} />
            </>
          }
        >
          <label className="xl-frow xl-frow-col">
            <span>Reference:</span>
            <AutoInput sim="excel.goto.ref" value={d.ref} onChange={(v) => set({ ref: v })} onEnter={ok} />
          </label>
        </Box>
      );
    }
    case "chartTitle": {
      const ok = () => {
        xl.closeDialog(id);
        xl.updateChart(id, d.chartId, { title: d.value }, "title");
      };
      return (
        <Box
          title="Chart Title"
          sim="excel.chartTitle"
          width={340}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.chartTitle.ok" onClick={ok} />
              <Btn label="Cancel" sim="excel.chartTitle.cancel" onClick={close} />
            </>
          }
        >
          <label className="xl-frow xl-frow-col">
            <span>Title:</span>
            <AutoInput sim="excel.chartTitle.value" value={d.value} onChange={(v) => set({ value: v })} onEnter={ok} />
          </label>
        </Box>
      );
    }
    case "customFilter": {
      const ok = () => {
        xl.closeDialog(id);
        let crit: FilterCrit | null = null;
        if (d.mode === "number") {
          const a = Number(d.value.replace(/[£,\s]/g, ""));
          const b = Number(d.value2.replace(/[£,\s]/g, ""));
          if (Number.isFinite(a)) crit = { kind: "number", op: d.op as Extract<FilterCrit, { kind: "number" }>["op"], a, b: d.op === "between" ? b : undefined };
        } else if (d.value) crit = { kind: "text", op: d.op as Extract<FilterCrit, { kind: "text" }>["op"], text: d.value };
        xl.filterColumn(id, d.col, crit);
      };
      const ops = d.mode === "number" ? [["=", "equals"], ["<>", "does not equal"], [">", "is greater than"], [">=", "is greater than or equal to"], ["<", "is less than"], ["<=", "is less than or equal to"], ["between", "is between"]] : [["equals", "equals"], ["contains", "contains"], ["notContains", "does not contain"], ["begins", "begins with"], ["ends", "ends with"]];
      return (
        <Box
          title="Custom AutoFilter"
          sim="excel.customFilter"
          width={460}
          onClose={close}
          foot={
            <>
              <Btn label="OK" primary sim="excel.customFilter.ok" onClick={ok} />
              <Btn label="Cancel" sim="excel.customFilter.cancel" onClick={close} />
            </>
          }
        >
          <p className="xl-p">Show rows where: {colLabel({ r0: sh.filter?.range.r0 ?? 0 }, true, d.col)}</p>
          <div className="xl-cf-row">
            <select data-sim="excel.customFilter.op" value={d.op} onChange={(e) => set({ op: e.target.value })}>
              {ops.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <AutoInput sim="excel.customFilter.value" value={d.value} onChange={(v) => set({ value: v })} onEnter={ok} />
            {d.op === "between" && <input data-sim="excel.customFilter.value2" value={d.value2} onChange={(e) => set({ value2: e.target.value })} onKeyDown={(e) => e.stopPropagation()} />}
          </div>
        </Box>
      );
    }
    case "save":
      return <SaveBox id={id} x={x} d={d} ctl={ctl} />;
  }
}

function Row3({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function isNumberCol(x: ExcelState, range: { r0: number; r1: number }, col: number, header: boolean) {
  const comp = compute(x.wb, 0);
  for (let r = header ? range.r0 + 1 : range.r0; r <= Math.min(range.r1, range.r0 + 8); r++) {
    const cell = x.wb.sheets[x.wb.active].cells[`${colName(col)}${r + 1}`];
    if (cell && typeof (cell.f ? comp.values[x.wb.active].get(`${colName(col)}${r + 1}`) : cell.v) === "number") return true;
  }
  return false;
}

/** A text box that takes focus when its box opens. */
function AutoInput({ value, onChange, onEnter, sim }: { value: string; onChange: (v: string) => void; onEnter: () => void; sim: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setTimeout(() => {
      ref.current?.focus();
      ref.current?.select();
    }, 20);
  }, []);
  return (
    <input
      ref={ref}
      data-sim={sim}
      value={value}
      spellCheck={false}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          onEnter();
        }
      }}
    />
  );
}

/* ---------- the save box ("Want to save your changes?") ---------- */

function SaveBox({ id, x, d, ctl }: { id: string; x: ExcelState; d: Extract<XlDialog, { kind: "save" }>; ctl: Ctl }) {
  const xl = ctl.excel;
  const folders = xl.saveFolders();
  const folder = d.folder ?? "Documents";
  const title = d.closing ? "Microsoft Excel" : "Save this file";
  return (
    <div className="xl-dlg-back" onPointerDown={(e) => e.stopPropagation()}>
      <div className="xl-dlg xl-savebox" role="dialog" aria-label={title} data-sim="excel.saveBox">
        <div className="xl-dlg-title">
          <span>{title}</span>
          <span style={{ flex: 1 }} />
          <button className="xl-dlg-x" aria-label="Close" data-sim="excel.saveBox.close" onClick={() => xl.saveDialogOk(id, d.name, "", "cancel")}>
            {XI.close(11)}
          </button>
        </div>
        <div className="xl-dlg-body">
          {d.closing && <h3 className="xl-save-h">{d.isNew ? "Want to save your changes to this file?" : `Want to save your changes to '${x.name}'?`}</h3>}
          {d.isNew ? (
            <>
              <label className="xl-frow xl-frow-col">
                <span>File name</span>
                <AutoInput sim="excel.saveBox.name" value={d.name} onChange={(v) => xl.patchDialog(id, { name: v })} onEnter={() => xl.saveDialogOk(id, d.name, folder, "save")} />
              </label>
              <label className="xl-frow xl-frow-col">
                <span>Choose a location</span>
                <select data-sim="excel.saveBox.folder" value={folder} onChange={(e) => xl.patchDialog(id, { folder: e.target.value })}>
                  {folders.map((f) => (
                    <option key={f} value={f}>
                      {f.split("/").join(" > ")}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="xl-link"
                data-sim="excel.saveBox.more"
                onClick={() => {
                  xl.patch(id, (y) => ({ ...y, dialog: null }));
                  xl.saveAsDialog(id);
                }}
              >
                More save options...
              </button>
            </>
          ) : (
            <p className="xl-p">If you don&apos;t save, your changes will be lost.</p>
          )}
        </div>
        <div className="xl-dlg-foot">
          <Btn label="Save" primary sim="excel.saveBox.save" onClick={() => xl.saveDialogOk(id, d.name, folder, "save")} />
          {d.closing && <Btn label="Don't Save" sim="excel.saveBox.dontSave" onClick={() => xl.saveDialogOk(id, d.name, "", "dontSave")} />}
          <Btn label="Cancel" sim="excel.saveBox.cancel" onClick={() => xl.saveDialogOk(id, d.name, "", "cancel")} />
        </div>
      </div>
    </div>
  );
}

/* ---------- the AutoFilter drop-down ---------- */

export function FilterMenu({ id, x, origin }: { id: string; x: ExcelState; origin: { x: number; y: number } }) {
  const { ctl } = useSim();
  const xl = ctl.excel;
  const fm = x.filterMenu!;
  const sh = x.wb.sheets[x.wb.active];
  const f = sh.filter;
  if (!f) return null;
  const values = xl.filterValues(id, fm.col);
  const crit = f.criteria[fm.col];
  const current = crit?.kind === "values" ? crit.values : values;
  const ticks = fm.ticks ?? current;
  const shown = values.filter((v) => (v || "(Blanks)").toLowerCase().includes(fm.search.toLowerCase()));
  const numeric = (() => {
    const comp = compute(x.wb, xl.today());
    for (let r = f.range.r0 + 1; r <= Math.min(f.range.r1, f.range.r0 + 6); r++) {
      const cell = sh.cells[`${colName(fm.col)}${r + 1}`];
      const v = cell?.f ? comp.values[x.wb.active].get(`${colName(fm.col)}${r + 1}`) : cell?.v;
      if (typeof v === "number") return true;
    }
    return false;
  })();
  const header = looksLikeHeader(x.wb, x.wb.active, f.range, xl.today());
  void header;
  // It opens under the button, from the column’s left, and stays inside the window.
  const left = Math.max(4, fm.x - origin.x - 20);
  const top = fm.y - origin.y + 2;
  const ok = () => {
    const all = values.every((v) => ticks.includes(v));
    xl.filterColumn(id, fm.col, all ? null : { kind: "values", values: ticks });
  };
  const sortCol = (dir: "asc" | "desc") => {
    xl.closeFilterMenu(id);
    xl.sortBy(id, f.range, [{ col: fm.col, dir }], true);
  };
  return (
    <>
      <div className="xl-pop-back" onPointerDown={() => xl.closeFilterMenu(id)} />
      <div
        className="xl-fmenu"
        data-sim="excel.filterMenu"
        ref={(el) => {
          if (!el?.parentElement) return;
          const host = el.parentElement;
          const t = Math.max(4, Math.min(top, host.clientHeight - el.offsetHeight - 6));
          const l = Math.max(4, Math.min(left, host.clientWidth - el.offsetWidth - 6));
          el.style.top = `${t}px`;
          el.style.left = `${l}px`;
        }}
        style={{ left, top }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button className="xl-fm-item" data-sim="excel.filterMenu.sortAZ" onClick={() => sortCol("asc")}>
          {XI.sortAZ(16)} {numeric ? "Sort Smallest to Largest" : "Sort A to Z"}
        </button>
        <button className="xl-fm-item" data-sim="excel.filterMenu.sortZA" onClick={() => sortCol("desc")}>
          {XI.sortZA(16)} {numeric ? "Sort Largest to Smallest" : "Sort Z to A"}
        </button>
        <button className="xl-fm-item" disabled>
          <span style={{ width: 16 }} /> Sort by Colour
        </button>
        <div className="xl-fm-sep" />
        <button className="xl-fm-item" data-sim="excel.filterMenu.clear" disabled={!crit} onClick={() => xl.filterColumn(id, fm.col, null)}>
          {XI.clearFilter(16)} Clear Filter From &quot;{displayText(x.wb, compute(x.wb, xl.today()), x.wb.active, f.range.r0, fm.col)}&quot;
        </button>
        <button className="xl-fm-item" disabled>
          <span style={{ width: 16 }} /> Filter by Colour
        </button>
        <button
          className="xl-fm-item"
          data-sim={`excel.filterMenu.${numeric ? "numberFilters" : "textFilters"}`}
          onClick={() => {
            xl.closeFilterMenu(id);
            xl.setDialog(id, { kind: "customFilter", col: fm.col, mode: numeric ? "number" : "text", op: numeric ? ">" : "contains", value: "", value2: "" });
          }}
        >
          <span style={{ width: 16 }} /> {numeric ? "Number Filters" : "Text Filters"}
          <span style={{ flex: 1 }} />
          {XI.chevronRight(9)}
        </button>
        <div className="xl-fm-search">
          <input data-sim="excel.filterMenu.search" placeholder="Search" value={fm.search} spellCheck={false} onChange={(e) => xl.setFilterMenu(id, { search: e.target.value, ticks: e.target.value ? values.filter((v) => (v || "(Blanks)").toLowerCase().includes(e.target.value.toLowerCase())) : null })} onKeyDown={(e) => e.stopPropagation()} />
          {XI.search(13)}
        </div>
        <div className="xl-fm-list">
          <label className="xl-chk">
            <input
              type="checkbox"
              data-sim="excel.filterMenu.all"
              checked={shown.every((v) => ticks.includes(v))}
              onChange={noop}
              onClick={() => xl.setFilterMenu(id, { ticks: shown.every((v) => ticks.includes(v)) ? ticks.filter((t) => !shown.includes(t)) : [...new Set([...ticks, ...shown])] })}
            />
            {fm.search ? "(Select All Search Results)" : "(Select All)"}
          </label>
          {shown.map((v) => (
            <label key={v} className="xl-chk">
              <input type="checkbox" data-sim={`excel.filterMenu.value.${v || "(Blanks)"}`} checked={ticks.includes(v)} onChange={noop} onClick={() => xl.setFilterMenu(id, { ticks: ticks.includes(v) ? ticks.filter((t) => t !== v) : [...ticks, v] })} />
              {v || "(Blanks)"}
            </label>
          ))}
        </div>
        <div className="xl-fm-foot">
          <button className="xl-dbtn" data-primary data-sim="excel.filterMenu.ok" disabled={!ticks.length} onClick={ok}>
            OK
          </button>
          <button className="xl-dbtn" data-sim="excel.filterMenu.cancel" onClick={() => xl.closeFilterMenu(id)}>
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}

export { parseRange };
