/* Test kit for the Part 2 checks: the REAL practice computer (the same
 * controller the simulator runs), headless. A test lays out a step's seed,
 * does what a learner would (click, type, F2, sort, save, close) through the
 * controller, and hands the step's check exactly what the Do it frame would:
 * the events since the step began, the files, and the workbooks. */

import { createController, freshState } from "../win11/controller";
import { ensure } from "../win11/ensure";
import { northfieldFs } from "../win11/seed";
import { findByPath } from "../win11/fs";
import { screenOf } from "../win11/screen";
import type { EventInput, SimState } from "../win11/types";
import type { SimEvent, SimSeed, StepCtx } from "../shell/sim";
import type { ExcelState } from "../win11/excel/state";

export const NOW = new Date(2026, 10, 30, 10, 0).getTime();

export function kit(seed?: SimSeed, prepare?: (s: SimState) => SimState) {
  let s: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
  if (seed?.needs) {
    const pc = ensure({ fs: s.fs, mail: s.mail, web: s.web, copilot: s.copilot }, seed.needs, NOW);
    s = { ...s, fs: pc.fs, mail: pc.mail, ...(pc.web ? { web: pc.web } : {}), ...(pc.copilot ? { copilot: pc.copilot } : {}), ...(seed.needs.copilot?.clip ? { clip: { kind: "text" as const, text: seed.needs.copilot.clip } } : {}) };
  }
  if (prepare) s = prepare(s);
  let tick = 0;
  const log: SimEvent[] = [];
  const ctl = createController(
    () => s,
    (fn) => {
      s = fn(s);
    },
    (e: EventInput) => log.push({ ...(e as unknown as Record<string, unknown>), t: ++tick } as SimEvent),
    () => NOW,
  );
  for (const o of seed?.open ?? []) {
    const cut = o.indexOf(":");
    ctl.openApp(cut < 0 ? o : o.slice(0, cut), cut < 0 ? undefined : o.slice(cut + 1));
  }
  const xl = () => s.wm.wins.filter((w) => w.app === "excel").sort((a, b) => b.z - a.z)[0]?.id ?? "";
  const x = () => s.apps[xl()] as ExcelState;
  const sheet = (name: string) => {
    const i = x().wb.sheets.findIndex((q) => q.name === name);
    if (i >= 0 && i !== x().wb.active) ctl.excel.switchSheet(xl(), i);
  };
  const k = {
    ctl,
    get: () => s,
    log,
    ctx: (): StepCtx => ({ events: [], raw: log, fs: s.fs, mail: s.mail, web: s.web, teams: s.teams, copilot: s.copilot, screen: screenOf(s), book: (p?: string) => ctl.excel.workbook(p) }),
    xl,
    /** Click a cell (a click, as a learner's mouse does). */
    click(cell: string, on?: string) {
      if (on) sheet(on);
      const m = /^([A-Z]+)(\d+)$/.exec(cell)!;
      const c = m[1].split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      ctl.excel.select(xl(), { r: Number(m[2]) - 1, c }, "single", "click");
      return k;
    },
    /** Click a cell and type over it, then Enter. */
    type(cell: string, text: string, on?: string) {
      k.click(cell, on);
      ctl.excel.startEdit(xl(), "enter", text);
      ctl.excel.commit(xl(), "down");
      return k;
    },
    /** Click a cell, press F2, change it to `text`, Enter. */
    f2(cell: string, text: string, on?: string) {
      k.click(cell, on);
      ctl.excel.startEdit(xl(), "edit");
      ctl.excel.setEditText(xl(), text, text.length);
      ctl.excel.commit(xl(), "down");
      return k;
    },
    del(cell: string) {
      k.click(cell);
      ctl.excel.clearContents(xl());
      return k;
    },
    undo() {
      ctl.excel.undo(xl());
      return k;
    },
    sheet,
    /** Ctrl+S. */
    save() {
      ctl.excel.save(xl());
      return k;
    },
    /** F12 Save As into a folder with a name (and a type). */
    saveAs(folder: string, name: string, type?: "csv") {
      ctl.excel.saveAsDialog(xl());
      const f = findByPath(s.fs, folder);
      if (f) ctl.fdNavigate(f.id);
      if (type) ctl.fdSetType(type);
      ctl.fdSetName(name);
      ctl.fdCommit(false);
      if (s.fileDialog?.confirm) ctl.fdConfirm(true);
      return k;
    },
    /** Double-click a file in File Explorer. */
    openFile(path: string) {
      const n = findByPath(s.fs, path);
      if (!n) throw new Error(`No ${path}`);
      ctl.openItem(n.id);
      return k;
    },
  };
  return k;
}

export type Kit = ReturnType<typeof kit>;
