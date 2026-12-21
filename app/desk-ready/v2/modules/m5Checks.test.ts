import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { ADDR } from "./m1Checks";
import { CHECK_PATH, LOG_PATH, M5_DO, M5_SIM_STEPS, TODAY_PATH } from "./m5Steps";
import { kit, type Kit } from "./xlTestKit";
import { findByPath } from "../win11/fs";
import type { SendPreview } from "../win11/types";

/* Module 5's strict checks, run against the REAL practice Excel (headless).
 * Includes the tester's exact slips on the delivery sheet: a date and a
 * name typed under the number columns. */

const step = (id: string) => M5_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M5_DO) {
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

/** Type a row across with Tab, as a learner does. */
function row(k: Kit, r: number, values: string[]) {
  values.forEach((v, i) => k.type(`${String.fromCharCode(65 + i)}${r}`, v));
  return k;
}
const KENT = ["30/11/2026", "DN-40971", "Kent Flour Mills", "Plain flour 25kg", "40", "40"];
const HARLOW = ["30/11/2026", "DN-77902", "Harlow Packaging", "Pallet wrap", "12", "10"];
const CUPS = ["30/11/2026", "DN-11705", "Brightwater Cups", "Paper cups 8oz", "30", "30"];
const ASHBY = ["30/11/2026", "DN-30288", "Ashby Foods", "Tinned tomatoes", "24", "24"];

describe("Module 5 step data", () => {
  it("has 4 to 5 real steps per lesson", () => {
    expect(M5_DO.map((d) => d.steps.length)).toEqual([4, 4, 4, 4, 5]);
  });
  it("every Do it for me uses actions the simulator really has", () => {
    for (const s of M5_SIM_STEPS) for (const p of s.perform) expect(EXCEL_ACTIONS.has(p.action) || MAIL_ACTIONS.has(p.action), `${s.id}: ${p.action}`).toBe(true);
  });
  it("copy is plain: no em-dashes; the delivery sheet's headings cannot be misread", () => {
    for (const s of M5_SIM_STEPS) for (const t of [s.say, ...s.hints, s.didIt, s.done, s.keyNote ?? ""]) expect(t, s.id).not.toMatch(/—/);
    const k = start("m5-rows-first");
    const head = Object.values(k.ctl.excel.workbook(TODAY_PATH)!.sheets[0].cells).map((c) => c.value);
    expect(head).toEqual(["Date", "Delivery note", "Supplier", "Item", "Number expected", "Number received"]);
    expect(head).not.toContain("Short by");
  });
  it("the delivery notes are on the desk for every typing step", () => {
    for (const id of ["m5-rows-first", "m5-rows-more", "m5-rows-late", "m5-check-spell", "m5-check-send"]) expect(step(id).paper?.length, id).toBeGreaterThan(0);
  });
});

describe("lesson 1: one row for one thing", () => {
  it("DN-40971 across row 2 passes", () => {
    expectPass(judge("m5-rows-first", row(start("m5-rows-first"), 2, KENT)));
  });
  it("the tester's slips: a date under Number expected, a name under Number received", () => {
    const k = row(start("m5-rows-first"), 2, ["30/11/2026", "DN-40971", "Kent Flour Mills", "Plain flour 25kg", "30/11/2026", "Sarah"]);
    expectFail(judge("m5-rows-first", k), /E2 \(Number expected\) holds a date, 30\/11\/2026, but it wants a number: 40/);
    const k2 = row(start("m5-rows-first"), 2, ["30/11/2026", "DN-40971", "Kent Flour Mills", "Plain flour 25kg", "40", "Sarah"]);
    expectFail(judge("m5-rows-first", k2), /F2 \(Number received\).*"Sarah".*text/);
    // Putting it right: 40 typed over the date keeps the date look (as in real Excel), and says how to clear it.
    k.type("E2", "40").type("F2", "40");
    expectFail(judge("m5-rows-first", k), /has the right number, 40, but Excel shows it as a date.*Clear All/);
    k.click("E2");
    k.ctl.excel.clear(k.xl(), "all");
    k.type("E2", "40");
    expectPass(judge("m5-rows-first", k));
  });
  it("a half-typed row is not called wrong while it is being typed", () => {
    const k = row(start("m5-rows-first"), 2, KENT.slice(0, 3));
    expect(judge("m5-rows-first", k).status).toBe("pending");
  });
  it("the tester's path: Excel closed says open it first; once it is open again that message goes", () => {
    const k = start("m5-rows-first");
    k.ctl.closeWin(k.xl());
    expect(judge("m5-rows-first", k)).toEqual({ status: "pending", nudge: expect.stringMatching(/^Open Deliveries 30-11-2026 first/) });
    k.openFile(TODAY_PATH);
    expect(judge("m5-rows-first", k)).toEqual({ status: "pending", clear: true });
    row(k, 2, KENT.slice(0, 3));
    expect(judge("m5-rows-first", k)).toEqual({ status: "pending", clear: true });
    row(k, 2, KENT);
    expectPass(judge("m5-rows-first", k));
    // still strict: a wrong row is refused
    const bad = row(start("m5-rows-first"), 2, [...KENT.slice(0, 4), "40", "Sarah"]);
    expectFail(judge("m5-rows-first", bad), /F2 \(Number received\)/);
  });
  it("the American date, words in a number, details shifted a column, and two in one row are refused", () => {
    expectFail(judge("m5-rows-first", row(start("m5-rows-first"), 2, ["11/30/2026", ...KENT.slice(1)])), /no month 30/, /American/);
    expectFail(judge("m5-rows-first", row(start("m5-rows-first"), 2, [...KENT.slice(0, 4), "40 bags", "40"])), /words in it/);
    expectFail(judge("m5-rows-first", row(start("m5-rows-first"), 2, ["DN-40971", "30/11/2026", ...KENT.slice(2)])), /DN-40971 is in A2, under Date/);
    let k = row(start("m5-rows-first"), 2, KENT);
    k = row(k, 3, ["30/11/2026", "DN-77902 and DN-11705", "Harlow Packaging and Brightwater Cups", "Pallet wrap, paper cups", "42", "40"]);
    expectFail(judge("m5-rows-more", k), /two deliveries/);
  });
  it("rows 3 and 4 pass in either order; a gap row is refused", () => {
    const k = row(row(row(start("m5-rows-first"), 2, KENT), 3, CUPS), 4, HARLOW);
    expectPass(judge("m5-rows-more", k));
    const g = row(row(row(start("m5-rows-first"), 2, KENT), 3, HARLOW), 4, CUPS);
    expectFail(judge("m5-rows-late", row(g, 6, ASHBY)), /empty row above it/);
  });
  it("typing over row 2 is refused", () => {
    const k = row(row(start("m5-rows-first"), 2, KENT), 2, HARLOW);
    expectFail(judge("m5-rows-more", k), /went over row 2/);
  });
  it("saved: the file on disk has all four, one per row; not saved is not done", () => {
    const k = row(row(row(row(start("m5-rows-first"), 2, KENT), 3, HARLOW), 4, CUPS), 5, ASHBY);
    expect(judge("m5-rows-save", k).status).toBe("pending");
    k.saveAs("Documents", "Deliveries today");
    expectFail(judge("m5-rows-save", k), /made a new file, Deliveries today/);
    k.ctl.closeWin(k.xl(), true);
    const k2 = row(row(row(row(start("m5-rows-first"), 2, KENT), 3, HARLOW), 4, CUPS), 5, ASHBY);
    k2.save();
    expectPass(judge("m5-rows-save", k2));
  });
});

describe("lesson 2: headings", () => {
  it("Number expected, Number received, Number missing; near misses are named", () => {
    let k = start("m5-head-fix");
    k.type("E1", "Number Expected").type("F1", "Number received").type("G1", "Number missing");
    expectFail(judge("m5-head-fix", k), /The E should be a small e/);
    k = start("m5-head-fix");
    k.type("E1", "Nunber expected");
    expectFail(judge("m5-head-fix", k), /spelling/);
    k = start("m5-head-fix");
    k.type("E1", "Number expected ");
    expectFail(judge("m5-head-fix", k), /space at the end/);
    k = start("m5-head-fix");
    k.type("E2", "Number expected");
    expectFail(judge("m5-head-fix", k), /That went in E2/, /belongs in E1/);
    k = start("m5-head-fix");
    k.type("E1", "Number expected").type("F1", "Number received").type("G1", "Number missing");
    expectPass(judge("m5-head-fix", k));
  });
  it("four headings in row 1; one in row 2 over the data is refused", () => {
    let k = start("m5-head-add");
    k.type("A2", "Date");
    expectFail(judge("m5-head-add", k), /That went in A2/);
    k = start("m5-head-add");
    k.type("A1", "Date").type("B1", "Staff name").type("C1", "Shift").type("D1", "Hours worked");
    expectPass(judge("m5-head-add", k));
  });
  it("bold: all four, or say which are not", () => {
    const k = start("m5-head-add");
    k.ctl.excel.nameBox(k.xl(), "A1:B1");
    k.ctl.excel.toggle(k.xl(), "b");
    expectFail(judge("m5-head-bold", k), /C1, D1 are not bold/);
    k.ctl.excel.nameBox(k.xl(), "A1:D1");
    k.ctl.excel.toggle(k.xl(), "b");
    k.ctl.excel.toggle(k.xl(), "b");
    expectPass(judge("m5-head-bold", k));
  });
  it("freeze the top row; the first column or two rows are refused", () => {
    let k = start("m5-head-freeze");
    k.ctl.excel.freeze(k.xl(), "firstColumn");
    expectFail(judge("m5-head-freeze", k), /froze column A/);
    k = start("m5-head-freeze");
    k.click("B3");
    k.ctl.excel.freeze(k.xl(), "panes");
    expectFail(judge("m5-head-freeze", k), /froze 2 rows and 1 column/);
    k = start("m5-head-freeze");
    k.ctl.excel.freeze(k.xl(), "topRow");
    expectPass(judge("m5-head-freeze", k));
  });
});

describe("lesson 3: dates and numbers", () => {
  it("real dates pass; the American way, an apostrophe and 3rd Nov are refused", () => {
    let k = start("m5-dates-fix");
    k.type("A2", "11/03/2026");
    expectFail(judge("m5-dates-fix", k), /A2 reads as 11 March/);
    k = start("m5-dates-fix");
    k.type("A2", "'03/11/2026");
    expectFail(judge("m5-dates-fix", k), /apostrophe/);
    k = start("m5-dates-fix");
    k.type("A3", "4th November 2026");
    expectFail(judge("m5-dates-fix", k), /th after the number/);
    k = start("m5-dates-fix");
    k.type("A2", "03/11/2026").type("A3", "4/11/2026").type("A5", "06/11/26");
    expectPass(judge("m5-dates-fix", k));
  });
  it("just numbers: 12 boxes, twenty, 2 0 and l2 are refused", () => {
    for (const [v, why] of [["12 bxs", /words in it/], ["1 2", /space in the middle/], ["l2", /letter l/]] as const) {
      const k = start("m5-dates-fix");
      k.type("C2", v).type("C4", "20");
      expectFail(judge("m5-nums-fix", k), why);
    }
    const k = start("m5-dates-fix");
    k.type("C2", "12").type("C4", "twenty");
    expectNot(judge("m5-nums-fix", k), /C2 is right/);
    k.type("C4", "20");
    expectPass(judge("m5-nums-fix", k));
  });
  it("the added row the same way as the rest; 11/09/2026 and 9 boxes are refused", () => {
    let k = row(start("m5-dates-fix"), 6, ["11/09/2026", "Labels", "9"]);
    expectFail(judge("m5-dates-add", k), /11 September/);
    k = row(start("m5-dates-fix"), 6, ["09/11/2026", "Labels", "9 boxes"]);
    expectFail(judge("m5-dates-add", k), /words in it/);
    k = row(start("m5-dates-fix"), 6, ["09/11/2026", "Labels", "9"]);
    expectPass(judge("m5-dates-add", k));
  });
  it("##### : widen column A; widening B or retyping the dates is refused", () => {
    let k = start("m5-dates-wide");
    k.ctl.excel.resize(k.xl(), "col", [1], 200, "drag");
    expectFail(judge("m5-dates-wide", k), /changed column B/);
    k = start("m5-dates-wide");
    k.type("A2", "10/11/2026");
    expectFail(judge("m5-dates-wide", k), /no need to type them again/);
    k = start("m5-dates-wide");
    k.ctl.excel.resize(k.xl(), "col", [0], 92, "drag");
    expectPass(judge("m5-dates-wide", k));
    expect(k.ctl.excel.workbook(LOG_PATH)!.sheets[0].colWidths.A).toBe(92);
  });
});

describe("lesson 4: sort and filter", () => {
  it("sort by supplier keeps rows together; sorting the column alone is refused", () => {
    let k = start("m5-sort-supplier");
    k.ctl.excel.selectCols(k.xl(), 1, 1);
    k.ctl.excel.sortQuick(k.xl(), "asc");
    const d = (k.get().apps[k.xl()] as { dialog: { kind: string } | null }).dialog;
    expect(d?.kind).toBe("sortWarn");
    k.ctl.excel.patchDialog(k.xl(), { expand: false });
    k.ctl.excel.sortWarnOk(k.xl());
    expectFail(judge("m5-sort-supplier", k), /Only column B moved/, /Ctrl\+Z/);
    k = start("m5-sort-supplier");
    k.click("A5");
    k.ctl.excel.sortQuick(k.xl(), "asc");
    expectFail(judge("m5-sort-supplier", k), /sorted by Date/);
    k = start("m5-sort-supplier");
    k.click("B5");
    k.ctl.excel.sortQuick(k.xl(), "desc");
    expectFail(judge("m5-sort-supplier", k), /other way round/);
    k = start("m5-sort-supplier");
    k.click("B5");
    k.ctl.excel.sortQuick(k.xl(), "asc");
    expectPass(judge("m5-sort-supplier", k));
  });
  it("largest pallets first", () => {
    const k = start("m5-sort-supplier");
    k.click("D3");
    k.ctl.excel.sortQuick(k.xl(), "desc");
    expectPass(judge("m5-sort-pallets", k));
    expect(k.ctl.excel.workbook()!.sheets[0].cells.D2.value).toBe(14);
  });
  it("filter to Kent Flour Mills; a second supplier, the wrong column, or deleting rows is refused", () => {
    let k = start("m5-sort-supplier");
    k.click("B2");
    k.ctl.excel.toggleFilter(k.xl());
    k.ctl.excel.filterColumn(k.xl(), 1, { kind: "values", values: ["Kent Flour Mills", "Ashby Foods"] });
    expectFail(judge("m5-filter", k), /Kent Flour Mills only/);
    k.ctl.excel.filterColumn(k.xl(), 1, null);
    k.ctl.excel.filterColumn(k.xl(), 5, { kind: "values", values: ["SP"] });
    expectFail(judge("m5-filter", k), /filter is on column F/);
    k = start("m5-sort-supplier");
    k.ctl.excel.selectRows(k.xl(), 1, 2);
    k.ctl.excel.remove(k.xl(), "row");
    expectFail(judge("m5-filter", k), /2 rows deleted/);
    k = start("m5-sort-supplier");
    k.click("B2");
    k.ctl.excel.toggleFilter(k.xl());
    k.ctl.excel.filterColumn(k.xl(), 1, { kind: "values", values: ["Kent Flour Mills"] });
    expectPass(judge("m5-filter", k));
    expect(judge("m5-filter-clear", k).status).toBe("pending");
    k.ctl.excel.clearFilters(k.xl());
    expectPass(judge("m5-filter-clear", k));
  });
});

describe("lesson 5: check it against the paper", () => {
  it("the four fixes, each strict", () => {
    let k = start("m5-check-spell");
    k.f2("B2", "Brightline Supplies ");
    expectFail(judge("m5-check-spell", k), /space at the end/);
    k.f2("B2", "Brightline Supplies");
    expectPass(judge("m5-check-spell", k));
    k = start("m5-check-spell");
    k.type("D2", "4");
    expectFail(judge("m5-check-zero", k), /That went in D2 \(the Pallets for Brightline Suplies\)/, /belongs in D3/);
    k = start("m5-check-spell");
    k.type("D3", "4");
    expectPass(judge("m5-check-zero", k));
    k = start("m5-check-spell");
    k.type("A4", "10th Nov");
    expectFail(judge("m5-check-date", k), /th after the number/);
    k.type("A4", "10/11/2026");
    expectPass(judge("m5-check-date", k));
  });
  it("the duplicate: deleting the row passes; clearing it from the middle leaves a gap; deleting a real one is refused", () => {
    let k = start("m5-check-spell");
    k.ctl.excel.selectRows(k.xl(), 5, 5);
    k.ctl.excel.remove(k.xl(), "row");
    expectPass(judge("m5-check-dup", k));
    k = start("m5-check-spell");
    k.ctl.excel.nameBox(k.xl(), "A5:D5");
    k.ctl.excel.clearContents(k.xl());
    expectFail(judge("m5-check-dup", k), /Row 5 is empty now/);
    k = start("m5-check-spell");
    k.ctl.excel.selectRows(k.xl(), 2, 2);
    k.ctl.excel.remove(k.xl(), "row");
    expectFail(judge("m5-check-dup", k), /4420 has gone/);
  });

  const sent = (k: Kit, attachedBeforeSave = false) => {
    const t = () => k.log.length + 1;
    const add = (e: Record<string, unknown>) => k.log.push({ t: t(), ...e } as SimEvent);
    if (!attachedBeforeSave) k.save();
    add({ type: "attachmentAdded", name: "Deliveries 10 to 11 November.xlsx", path: CHECK_PATH, draftId: "d1", via: "computer" });
    if (attachedBeforeSave) k.save();
    add({ type: "recipientAdded", field: "to", address: ADDR.daniel, name: "Daniel Okafor", via: "suggestion", external: false, draftId: "d1" });
    add({ type: "mailSent", id: "d1", mode: "new", to: [ADDR.daniel], cc: [], bcc: [], subject: "Deliveries checked", body: "", ownBody: "Hi Daniel, the checked sheet is attached.", attachments: ["Deliveries 10 to 11 November.xlsx"] });
  };
  const fixAll = (k: Kit) => {
    k.f2("B2", "Brightline Supplies").type("D3", "4").type("A4", "10/11/2026");
    k.ctl.excel.selectRows(k.xl(), 5, 5);
    k.ctl.excel.remove(k.xl(), "row");
    return k;
  };
  it("send: the saved, checked file passes; unsaved fixes and attaching before saving are refused", () => {
    let k = fixAll(start("m5-check-spell"));
    sent(k);
    expectPass(judge("m5-check-send", k));
    k = fixAll(start("m5-check-spell"));
    const add = (e: Record<string, unknown>) => k.log.push({ t: k.log.length + 1, ...e } as SimEvent);
    add({ type: "mailSent", id: "d1", mode: "new", to: [ADDR.daniel], cc: [], bcc: [], subject: "Deliveries checked", body: "", ownBody: "Attached.", attachments: ["Deliveries 10 to 11 November.xlsx"] });
    expectFail(judge("m5-check-send", k), /your fixes were not saved/, /Ctrl\+S/);
    k = fixAll(start("m5-check-spell"));
    sent(k, true);
    expectFail(judge("m5-check-send", k), /before your last save/);
    k = start("m5-check-spell");
    sent(k);
    expectFail(judge("m5-check-send", k), /still has a mistake/);
  });
});

/* ── Hold-open rollout 21 Dec: a wrong email to Daniel is kept back, not sent ── */

describe("lesson 5: Send keeps a wrong email to Daniel back, draft open", () => {
  const add = (k: Kit, e: Record<string, unknown>) => k.log.push({ t: k.log.length + 1, ...e } as SimEvent);
  const fixAll = (k: Kit) => {
    k.f2("B2", "Brightline Supplies").type("D3", "4").type("A4", "10/11/2026");
    k.ctl.excel.selectRows(k.xl(), 5, 5);
    k.ctl.excel.remove(k.xl(), "row");
    return k;
  };
  const attach = (k: Kit) => add(k, { type: "attachmentAdded", name: "Deliveries 10 to 11 November.xlsx", path: CHECK_PATH, draftId: "d1", via: "computer" });
  const draft = (x: Partial<SendPreview> = {}): SendPreview => ({ id: "d1", mode: "new", to: [ADDR.daniel], cc: [], bcc: [], subject: "Deliveries checked", body: "", ownBody: "Hi Daniel, the checked sheet is attached.", attachments: ["Deliveries 10 to 11 November.xlsx"], ...x });
  const hold = (k: Kit, d = draft()) => step("m5-check-send").holdSend!(k.ctx(), d);

  it("the send step holds", () => {
    expect(step("m5-check-send").holdSend).toBeTypeOf("function");
  });
  it("fixes not saved: kept back, saying to save, then take the file off and attach it again", () => {
    const k = fixAll(start("m5-check-spell"));
    attach(k);
    expect(hold(k)).toBe("Not sent yet. The file attached is the copy on disk, which still has the mistakes: your fixes are not saved. In Excel, press Ctrl+S. Then take the file off this email (the small x on it), attach it again from Documents > Deliveries, and press Send.");
    k.save();
    expect(hold(k)).toBe("Not sent yet. The file went on this email before your last save, so it is the old copy. Now it is saved, take the file off this email (the small x on it), attach it again from Documents > Deliveries, and press Send.");
    add(k, { type: "attachmentRemoved", name: "Deliveries 10 to 11 November.xlsx", draftId: "d1" });
    attach(k);
    expect(hold(k)).toBeNull();
    add(k, { type: "mailSent", ...draft() });
    expectPass(judge("m5-check-send", k));
  });
  it("an obviously wrong email is held too: nothing attached, no subject, the wrong person", () => {
    const k = fixAll(start("m5-check-spell"));
    k.save();
    attach(k);
    expect(hold(k, draft({ attachments: [] }))).toBe("Not sent yet. Nothing is attached yet. Attach Deliveries 10 to 11 November, from Documents > Deliveries, then press Send.");
    expect(hold(k, draft({ subject: "" }))).toMatch(/^Not sent yet\. There is no subject/);
    expect(hold(k, draft({ to: [ADDR.priya] }))).toMatch(/^Not sent yet\./);
  });
  it("the saved, checked sheet goes at once", () => {
    const k = fixAll(start("m5-check-spell"));
    k.save();
    attach(k);
    expect(hold(k)).toBeNull();
  });
  it("while a draft is held the step says why; a wrong email that really went keeps the old wording", () => {
    const k = fixAll(start("m5-check-spell"));
    attach(k);
    const why = hold(k)!;
    add(k, { type: "sendHeld", draftId: "d1", reason: why });
    expectFail(judge("m5-check-send", k), /^Not sent yet\./);
    const j = fixAll(start("m5-check-spell"));
    attach(j);
    add(j, { type: "mailSent", ...draft() });
    expectFail(judge("m5-check-send", j), /^Daniel got the copy on disk/);
  });
});

describe("lesson 5 in the practice Outlook: a wrong email is not sent; Daniel answers the right one once", () => {
  function play() {
    const k = fixAll2(start("m5-check-spell"));
    const s = step("m5-check-send");
    k.ctl.mail.holdSend((d) => s.holdSend!(k.ctx(), d));
    const w = k.ctl.mail.mainId() ?? k.ctl.mail.open();
    k.ctl.mail.compose(w, "new");
    k.ctl.mail.addRecipient(w, "to", k.get().mail.contacts.find((c) => c.address === ADDR.daniel)!, "suggestion");
    k.ctl.mail.updateCompose(w, { subject: "Deliveries checked" });
    k.ctl.mail.typeBody(w, "Hi Daniel, the checked sheet is attached.");
    const compose = () => (k.get().apps[w] as { compose: { id: string; held?: boolean; attachments: { id: string }[] } | null }).compose;
    const attach = () => k.ctl.mail.attachNode(w, findByPath(k.get().fs, CHECK_PATH)!.id);
    const sends = () => k.log.filter((e) => e.type === "mailSent").length;
    const daniel = () => k.get().mail.pending.filter((p) => p.ruleId === "r-m5-daniel-checked").length;
    const drafts = () => k.get().mail.messages.filter((m) => m.folder === "drafts");
    const sent = () => k.get().mail.messages.filter((m) => m.folder === "sent" && m.subject === "Deliveries checked");
    return { k, s, w, compose, attach, sends, daniel, drafts, sent };
  }
  function fixAll2(k: Kit) {
    k.f2("B2", "Brightline Supplies").type("D3", "4").type("A4", "10/11/2026");
    k.ctl.excel.selectRows(k.xl(), 5, 5);
    k.ctl.excel.remove(k.xl(), "row");
    return k;
  }

  it("attached before saving: held, draft open, nothing in Sent Items; saved and attached again, it goes and Daniel answers once", () => {
    const p = play();
    p.attach();
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.sent()).toHaveLength(0);
    expect(p.daniel()).toBe(0);
    expect(p.compose()?.held).toBe(true);
    expect(p.drafts()).toHaveLength(1);
    expectFail(p.s.check(p.k.ctx()), /^Not sent yet/);
    p.k.save();
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.k.log.filter((e) => e.type === "sendHeld").pop()?.reason).toMatch(/before your last save/);
    p.k.ctl.mail.removeAttachment(p.w, p.compose()!.attachments[0].id);
    p.attach();
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expectPass(p.s.check(p.k.ctx()));
    expect(p.daniel()).toBe(1);
    expect(p.sent()).toHaveLength(1);
    expect(p.drafts()).toHaveLength(0);
  });
  it("saved first, the right email simply goes", () => {
    const p = play();
    p.k.save();
    p.attach();
    p.k.ctl.mail.send(p.w);
    expect(p.k.log.some((e) => e.type === "sendHeld")).toBe(false);
    expect(p.sends()).toBe(1);
    expectPass(p.s.check(p.k.ctx()));
    expect(p.daniel()).toBe(1);
  });
  it("Put back, and Do it for me, clear a held email: no spare copy in Drafts", () => {
    const p = play();
    p.attach();
    p.k.ctl.mail.send(p.w);
    p.k.ctl.mail.dropHeld();
    expect(p.compose()).toBeNull();
    expect(p.drafts()).toHaveLength(0);
    expect(p.sent()).toHaveLength(0);
  });
});
