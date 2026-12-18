import { describe, expect, it } from "vitest";
import type { CheckResult } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { M4_DO, M4_SIM_STEPS, COPY_PATH, RECOUNT_PATH, STOCK_PATH } from "./m4Steps";
import { kit, type Kit } from "./xlTestKit";
import { caseNote, dateReason, near, numberReason, textReason } from "./xlChecks";
import type { CellOut } from "../win11/excel/workbook";

/* Module 4's strict checks, run against the REAL practice Excel (headless):
 * the right way passes, and the careless tester's attempts are refused with
 * a reason that names what went wrong and how to fix it. */

const step = (id: string) => M4_SIM_STEPS.find((s) => s.id === id)!;
/** The seed of the run a step belongs to (the step itself, or the one that began its lesson). */
function seedFor(id: string) {
  for (const d of M4_DO) {
    const i = d.steps.findIndex((s) => s.id === id);
    if (i < 0) continue;
    for (let j = i; j >= 0; j--) {
      const s = d.steps[j] as SimStep;
      if (s.seed) return s.seed;
    }
  }
  throw new Error(id);
}
const start = (id: string) => kit(seedFor(id));
const judge = (id: string, k: Kit): CheckResult => step(id).check(k.ctx());
const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectNot = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, text(r)).not.toBe("pass");
  for (const s of says) expect(text(r)).toMatch(s);
};

/* ── the data ──────────────────────────────────────────────────────── */

describe("Module 4 step data", () => {
  it("has 4 to 5 real Excel steps per lesson", () => {
    expect(M4_DO.map((d) => d.steps.length)).toEqual([4, 4, 5, 4, 4]);
    expect(M4_SIM_STEPS.length).toBe(21);
  });
  it("every lesson's first step lays out its workbook on a clear desk", () => {
    for (const d of M4_DO) {
      const s = d.steps[0] as SimStep;
      expect(s.seed, s.id).toBeDefined();
      expect(s.seed?.closeExcel, s.id).toBe(true);
      expect(s.seed?.fs, s.id).toBeUndefined();
      expect(s.seed?.needs?.files?.length, s.id).toBeGreaterThan(0);
    }
  });
  it("every Do it for me uses actions the simulator really has", () => {
    const desktop = new Set(["navigate", "openFile", "maximise", "pressKey"]);
    for (const s of M4_SIM_STEPS) {
      expect(s.perform.length, s.id).toBeGreaterThan(0);
      for (const p of s.perform) expect(EXCEL_ACTIONS.has(p.action) || desktop.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("copy is plain: no em-dashes, two hints, past-tense Do it for me", () => {
    for (const s of M4_SIM_STEPS) {
      for (const t of [s.say, ...s.hints, s.didIt, s.done, s.keyNote ?? ""]) expect(t, s.id).not.toMatch(/—/);
      expect(s.didIt, s.id).toMatch(/^I /);
    }
  });
});

/* ── the shared judges ─────────────────────────────────────────────── */

const cell = (x: Partial<CellOut>): CellOut => ({ raw: "", formula: null, value: null, error: null, text: "", format: "General", style: {}, ...x });

describe("what a cell holds", () => {
  it("a number must be a real number, and says what made it text", () => {
    expect(numberReason(cell({ raw: "12", value: 12, text: "12" }), 12, "B6")).toBeNull();
    expect(numberReason(cell({ raw: "12 boxes", value: "12 boxes", text: "12 boxes" }), 12, "B6")).toMatch(/text.*words in it/);
    expect(numberReason(cell({ raw: "'12", value: "12", text: "12" }), 12, "B6")).toMatch(/apostrophe/);
    expect(numberReason(cell({ raw: "1 2", value: "1 2", text: "1 2" }), 12, "B6")).toMatch(/space in the middle/);
    expect(numberReason(cell({ raw: "l2", value: "l2", text: "l2" }), 12, "B6")).toMatch(/letter l in place of a 1/);
    expect(numberReason(cell({ raw: "twelve", value: "twelve", text: "twelve" }), 12, "B6")).toMatch(/figures/);
    expect(numberReason(cell({ raw: "40", value: 40, text: "40" }), 4, "D3")).toMatch(/extra 0/);
    expect(numberReason(undefined, 12, "B6")).toMatch(/empty/);
  });
  it("a date must be a real date the UK way", () => {
    const d = (raw: string, value: number | string, format = "dd/mm/yyyy", t = raw) => cell({ raw, value, text: t, format });
    // 3 November 2026 is serial 46329
    expect(dateReason(d("03/11/2026", 46329), [2026, 11, 3], "A2")).toBeNull();
    expect(dateReason(d("11/03/2026", 46092), [2026, 11, 3], "A2")).toMatch(/3 November|American|day goes first/);
    expect(dateReason(d("11/30/2026", "11/30/2026", "General"), [2026, 11, 30], "A2")).toMatch(/no month 30.*American/);
    expect(dateReason(d("'30/11/2026", "30/11/2026", "General"), [2026, 11, 30], "A2")).toMatch(/apostrophe/);
    expect(dateReason(d("3rd Nov", "3rd Nov", "General"), [2026, 11, 3], "A2")).toMatch(/rd after the number/);
    expect(dateReason(d("30", 30, "General"), [2026, 11, 30], "A2")).toMatch(/number 30, not a date/);
  });
  it("words must be exact, and the difference is named", () => {
    expect(textReason(cell({ raw: "Checked", value: "Checked" }), "Checked", "E1")).toBeNull();
    expect(textReason(cell({ raw: "checked", value: "checked" }), "Checked", "E1")).toMatch(/The c should be a capital C/);
    expect(textReason(cell({ raw: "Checked ", value: "Checked " }), "Checked", "E1")).toMatch(/space at the end/);
    expect(textReason(cell({ raw: "Chekced", value: "Chekced" }), "Checked", "E1")).toMatch(/spelling/);
    expect(caseNote("Number Expected", "Number expected")).toBe("The E should be a small e.");
    expect(near("nunber expected", "number expected")).toBe(true);
  });
});

/* ── lesson 1: rows, columns and cells ─────────────────────────────── */

describe("lesson 1: find it in the grid", () => {
  it("opening Stock November from Documents passes; October is refused", () => {
    const k = start("m4-rows-open");
    k.openFile("Documents/Stock/Stock October.xlsx");
    expectFail(judge("m4-rows-open", k), /October's count/, /Stock November/);
    k.openFile(STOCK_PATH);
    expectPass(judge("m4-rows-open", k));
  });
  it("a row is the number on the left; a column or one cell is not", () => {
    const k = start("m4-rows-open");
    k.openFile(STOCK_PATH);
    k.ctl.excel.selectCols(k.xl(), 0, 0);
    expectFail(judge("m4-rows-row", k), /column A.*runs down/);
    k.ctl.excel.selectRows(k.xl(), 4, 4);
    expectFail(judge("m4-rows-row", k), /row 5: Cooking oil/);
    k.click("C4");
    expectNot(judge("m4-rows-row", k), /one cell on the right row/);
    k.ctl.excel.selectRows(k.xl(), 3, 3);
    expectPass(judge("m4-rows-row", k));
  });
  it("a column is the letter at the top", () => {
    const k = start("m4-rows-open");
    k.openFile(STOCK_PATH);
    k.ctl.excel.selectRows(k.xl(), 1, 1);
    expectFail(judge("m4-rows-col", k), /row 2.*runs across/);
    k.ctl.excel.selectCols(k.xl(), 2, 2);
    expectFail(judge("m4-rows-col", k), /column C, Location/);
    k.ctl.excel.selectCols(k.xl(), 1, 1);
    expectPass(judge("m4-rows-col", k));
  });
  it("12 in B6 passes; the neighbouring cell, words and the wrong row are refused", () => {
    let k = start("m4-rows-open");
    k.openFile(STOCK_PATH).type("C6", "12");
    expectFail(judge("m4-rows-cell", k), /That went in C6 \(the Location for Salt 25kg\)/, /belongs in B6/);
    k = start("m4-rows-open");
    k.openFile(STOCK_PATH).type("B6", "12 boxes");
    expectFail(judge("m4-rows-cell", k), /keeps as text/, /Type just 12/);
    k = start("m4-rows-open");
    k.openFile(STOCK_PATH).type("B7", "12");
    expectFail(judge("m4-rows-cell", k), /B7 \(the Boxes for Pasta 5kg\)/);
    k = start("m4-rows-open");
    k.openFile(STOCK_PATH).type("B6", "12");
    expectPass(judge("m4-rows-cell", k));
  });
});

/* ── lesson 2: cell addresses ──────────────────────────────────────── */

describe("lesson 2: go to the cell", () => {
  it("C7 passes; C6 and G3 say which way to go", () => {
    const k = start("m4-addr-click");
    k.click("C6");
    expectNot(judge("m4-addr-click", k), /right column, C, but row 6/);
    k.click("G3");
    expectNot(judge("m4-addr-click", k), /column G, row 3/);
    k.click("C7");
    expectPass(judge("m4-addr-click", k));
  });
  it("the Name Box is the lesson: clicking B9 is refused", () => {
    const k = start("m4-addr-namebox");
    k.click("B9");
    expectFail(judge("m4-addr-namebox", k), /You clicked B9/, /Name Box/);
    k.click("A1");
    k.ctl.excel.nameBox(k.xl(), "B9");
    expectPass(judge("m4-addr-namebox", k));
  });
  it("48 in B10 and Checked in E1; checked in lower case and 48 in C10 are refused", () => {
    let k = start("m4-addr-type");
    k.type("B10", "48").type("E1", "checked");
    expectFail(judge("m4-addr-type", k), /The c should be a capital C/);
    k = start("m4-addr-type");
    k.type("C10", "48");
    expectFail(judge("m4-addr-type", k), /That went in C10/, /belongs in B10/);
    k = start("m4-addr-type");
    k.type("B10", "48");
    expectNot(judge("m4-addr-type", k), /B10 is right/);
    k.type("E1", "Checked");
    expectPass(judge("m4-addr-type", k));
  });
  it("Ctrl+Home passes only by the keys, after leaving A1", () => {
    const k = start("m4-addr-home");
    k.click("C5").click("A1");
    expectNot(judge("m4-addr-home", k), /You clicked A1/);
    k.click("D4");
    k.ctl.excel.onKey(k.xl(), { key: "Home", ctrlKey: true, shiftKey: false, altKey: false, metaKey: false } as never, false);
    expectPass(judge("m4-addr-home", k));
  });
});

/* ── lesson 3: fixing mistakes ─────────────────────────────────────── */

describe("lesson 3: fix the mistake", () => {
  it("retyping B3 passes; l8 with a letter l is refused", () => {
    const k = start("m4-fix-retype");
    k.type("B3", "l8");
    expectFail(judge("m4-fix-retype", k), /letter l in place of a 1/);
    k.type("B3", "18");
    expectPass(judge("m4-fix-retype", k));
  });
  it("F2 is the lesson: retyping the whole name is refused, F2 passes", () => {
    let k = start("m4-fix-f2");
    k.type("A2", "Pallet wrap");
    expectFail(judge("m4-fix-f2", k), /typed the whole name again/, /F2/);
    k = start("m4-fix-f2");
    k.f2("A2", "Pallet Wrap");
    expectFail(judge("m4-fix-f2", k), /The W should be a small w/);
    k.f2("A2", "Pallet wrap");
    expectPass(judge("m4-fix-f2", k));
  });
  it("an earlier fix already made does not count against a later step", () => {
    const k = start("m4-fix-retype");
    k.type("B3", "18").f2("A2", "Pallet wrap").type("C4", "C-03");
    expectPass(judge("m4-fix-code", k));
  });
  it("C-3 to C-03: c-03 and C03 are refused", () => {
    const k = start("m4-fix-code");
    k.type("C4", "c-03");
    expectFail(judge("m4-fix-code", k), /capital C/);
    k.type("C4", "C03");
    expectFail(judge("m4-fix-code", k), /should say C-03/);
    k.type("C4", "C-03");
    expectPass(judge("m4-fix-code", k));
  });
  it("Undo: typing 35 back by hand is refused; type 999 then Ctrl+Z passes", () => {
    let k = start("m4-fix-undo");
    k.type("B5", "999").type("B5", "35");
    expectFail(judge("m4-fix-undo", k), /typed 35 back in by hand/);
    k = start("m4-fix-undo");
    k.type("B5", "999");
    expectNot(judge("m4-fix-undo", k), /Ctrl\+Z/);
    k.undo();
    expectPass(judge("m4-fix-undo", k));
  });
  it("Delete empties D7; a space is refused", () => {
    const k = start("m4-fix-clear");
    k.type("D7", " ");
    expectFail(judge("m4-fix-clear", k), /space in D7/, /Delete/);
    k.del("D7");
    expectPass(judge("m4-fix-clear", k));
  });
});

/* ── lesson 4: sheets and tabs ─────────────────────────────────────── */

describe("lesson 4: round the workbook", () => {
  it("napkins on Aisle C passes; B9 on Aisle A is the wrong aisle", () => {
    const k = start("m4-tabs-switch");
    k.click("B9");
    expectNot(judge("m4-tabs-switch", k), /Aisle A tab/, /Baked beans/);
    k.click("B9", "Aisle C");
    expectPass(judge("m4-tabs-switch", k));
  });
  it("add and rename: aisle D and renaming Aisle C are refused", () => {
    let k = start("m4-tabs-add");
    k.ctl.excel.renameSheet(k.xl(), 2, "Aisle D");
    expectFail(judge("m4-tabs-add", k), /You renamed Aisle C/);
    k = start("m4-tabs-add");
    k.ctl.excel.addSheet(k.xl());
    const at = k.get().apps[k.xl()] as { wb: { active: number } };
    k.ctl.excel.renameSheet(k.xl(), at.wb.active, "aisle D");
    expectFail(judge("m4-tabs-add", k), /The a should be a capital A/);
    k.ctl.excel.renameSheet(k.xl(), at.wb.active, "Aisle D");
    expectPass(judge("m4-tabs-add", k));
  });
  it("26 on Aisle B passes; 26 on Aisle A is on the wrong tab", () => {
    let k = start("m4-tabs-edit");
    k.type("B4", "26");
    expectFail(judge("m4-tabs-edit", k), /on the Aisle A tab, not Aisle B/);
    k = start("m4-tabs-edit");
    k.type("B4", "26", "Aisle B");
    expectPass(judge("m4-tabs-edit", k));
  });
  it("delete Sheet2 passes; deleting Aisle B is refused", () => {
    const k = start("m4-tabs-delete");
    k.ctl.excel.deleteSheet(k.xl(), 1);
    k.ctl.excel.closeDialog(k.xl(), "delete");
    expectFail(judge("m4-tabs-delete", k), /deleted Aisle B/, /Ctrl\+Z/);
    k.undo();
    k.ctl.excel.deleteSheet(k.xl(), 3);
    expectPass(judge("m4-tabs-delete", k));
  });
});

/* ── lesson 5: saving ──────────────────────────────────────────────── */

describe("lesson 5: keep it safe", () => {
  it("44 then Ctrl+S passes; saving first, Save As, and the wrong tab are not enough", () => {
    let k = start("m4-save-ctrl-s");
    k.save().type("B4", "44", "Aisle C");
    expectNot(judge("m4-save-ctrl-s", k), /saved before the change/);
    k = start("m4-save-ctrl-s");
    k.type("B4", "44", "Aisle C").saveAs("Documents", "Stock November copy");
    expectFail(judge("m4-save-ctrl-s", k), /made a new file/, /Ctrl\+S/);
    k = start("m4-save-ctrl-s");
    k.type("B4", "44").save();
    expectFail(judge("m4-save-ctrl-s", k), /B4 on the Aisle A tab/);
    k = start("m4-save-ctrl-s");
    k.type("B4", "44", "Aisle C").save();
    expectPass(judge("m4-save-ctrl-s", k));
  });
  it("Save As with the exact dated name in Documents > Stock; near misses are named", () => {
    const tries: [string, string, RegExp][] = [
      ["Documents/Stock", "Stock Count 30-11-2026", /The C should be a small c/],
      ["Documents/Stock", "Stock count 30-11-26", /date in the name is 30-11-26/],
      ["Documents/Stock", "Stock count 30.11.2026", /date in the name is 30.11.2026/],
      ["Documents", "Stock count 30-11-2026", /went into Documents\. It belongs in Documents > Stock/],
      ["Documents/Stock", "stock count", /should be called Stock count 30-11-2026/],
    ];
    for (const [folder, name, why] of tries) {
      const k = start("m4-save-as");
      k.saveAs(folder, name);
      expectFail(judge("m4-save-as", k), why);
    }
    const k = start("m4-save-as");
    k.saveAs("Documents/Stock", "Stock count 30-11-2026", "csv");
    expectFail(judge("m4-save-as", k), /CSV/);
    // Saved with the wrong capitals, then again over it with the right ones: the name is put right.
    const again = start("m4-save-as");
    again.saveAs("Documents/Stock", "Stock Count 30-11-2026").saveAs("Documents/Stock", "Stock count 30-11-2026");
    expectPass(judge("m4-save-as", again));
    const ok = start("m4-save-as");
    expect(judge("m4-save-as", ok).status).toBe("pending");
    ok.saveAs("Documents/Stock", "Stock count 30-11-2026");
    expectPass(judge("m4-save-as", ok));
  });
  it("finding the copy in File Explorer passes; the team's file is refused", () => {
    const k = start("m4-save-find");
    k.openFile(STOCK_PATH);
    expectFail(judge("m4-save-find", k), /team's own stock list/);
    k.openFile(COPY_PATH);
    expectPass(judge("m4-save-find", k));
  });
  it("closing: Don't Save is refused; Save passes; the file on disk has 33", () => {
    let k = start("m4-save-close");
    k.type("B5", "33", "Aisle C");
    k.ctl.closeWin(k.xl());
    k.ctl.excel.saveDialogOk(k.xl(), "", "", "dontSave");
    expectFail(judge("m4-save-close", k), /Don't Save threw the change away/);
    k = start("m4-save-close");
    k.type("B5", "33", "Aisle C");
    const id = k.xl();
    k.ctl.closeWin(id);
    k.ctl.excel.saveDialogOk(id, "", "", "save");
    expectPass(judge("m4-save-close", k));
    expect(k.ctl.excel.workbook(STOCK_PATH)!.sheets[2].cells.B5.value).toBe(33);
  });
  it("the last step reopens Stock November with the 44 from step 1 still saved", () => {
    const k = start("m4-save-close");
    const wb = k.ctl.excel.workbook(STOCK_PATH)!;
    expect(wb.sheets[2].name).toBe("Aisle C");
    expect(wb.sheets[2].cells.B4.value).toBe(44);
    expect(wb.sheets[2].cells.B5.value).toBe(35);
    expect(wb.sheets[0].cells.B4.value).toBe(start("m4-save-ctrl-s").ctl.excel.workbook(STOCK_PATH)!.sheets[0].cells.B4.value);
    expect(start("m4-save-ctrl-s").ctl.excel.workbook(STOCK_PATH)!.sheets[2].cells.B4.value).toBe(40);
  });
  it("the lessons' workbooks are laid out fresh", () => {
    const k = start("m4-fix-retype");
    expect(k.ctl.excel.workbook(RECOUNT_PATH)!.sheets[0].cells.B3.value).toBe(1888);
  });
});
