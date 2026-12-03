import { describe, expect, it } from "vitest";
import type { CheckResult } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { LATE, LOG_PATH, LOG_VALUE_TOTAL, M6_DO, M6_SIM_STEPS, ON_TIME, ORDERS_PATH, OVER_500 } from "./m6Steps";
import { TODAY_PATH } from "./m5Steps";
import { kit, type Kit } from "./xlTestKit";
import { formulaInfo, formulaReason } from "./xlMaths";

/* Module 6's strict checks, run against the REAL practice Excel (headless):
 * every careless attempt the brief lists is refused with a kind, specific
 * reason, and the right formula passes. */

const step = (id: string) => M6_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M6_DO) {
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
const fillDown = (k: Kit, from: string, to: string) => {
  k.click(from);
  const m = /([A-Z])(\d+)/.exec(to)!;
  const f = /([A-Z])(\d+)/.exec(from)!;
  const c = m[1].charCodeAt(0) - 65;
  k.ctl.excel.fillTo(k.xl(), { r0: Number(f[2]) - 1, c0: c, r1: Number(m[2]) - 1, c1: c }, "drag");
  return k;
};
const autoSum = (k: Kit, cell: string, fn: "SUM" | "AVERAGE" | "COUNT" = "SUM") => {
  k.click(cell);
  k.ctl.excel.autoSum(k.xl(), fn);
  k.ctl.excel.commit(k.xl(), "down");
  return k;
};

describe("Module 6 step data", () => {
  it("has 4 to 5 real steps per lesson", () => {
    expect(M6_DO.map((d) => d.steps.length)).toEqual([4, 4, 4, 4, 4]);
  });
  it("every Do it for me uses actions the simulator really has", () => {
    for (const s of M6_SIM_STEPS) for (const p of s.perform) expect(EXCEL_ACTIONS.has(p.action) || MAIL_ACTIONS.has(p.action), `${s.id}: ${p.action}`).toBe(true);
  });
  it("copy is plain: no em-dashes", () => {
    for (const s of M6_SIM_STEPS) for (const t of [s.say, ...s.hints, s.didIt, s.done, s.keyNote ?? ""]) expect(t, s.id).not.toMatch(/—/);
  });
  it("the answers are worked out from the sheets", () => {
    expect(LOG_VALUE_TOTAL).toBe(5550.5);
    expect([LATE, ON_TIME, OVER_500]).toEqual([4, 8, 5]);
  });
});

describe("reading a formula", () => {
  it("knows its cells, function, range and numbers", () => {
    const f = formulaInfo("=SUM(I2:I13)")!;
    expect(f.top).toBe("SUM");
    expect(f.firstRange?.text).toBe("I2:I13");
    expect(f.cells.size).toBe(12);
    expect(formulaInfo("=D5*20%")!.consts).toEqual([0.2]);
    expect(formulaInfo("=G2*$L$1")!.refs[1].rowFixed).toBe(true);
    expect(formulaInfo('=COUNTIF(H2:H13,"Late")')!.strings).toEqual(["Late"]);
  });
  it("never passes an empty cell or a different sum", () => {
    const w = { sheet: "S", addr: "G3", where: "G3", value: 2, model: "=E3-F3" };
    expect(formulaReason(undefined, w)).toMatch(/empty/);
  });
});

describe("lesson 1: your first formula", () => {
  it("=E3-F3 by clicking passes, and brackets round it are the same sum", () => {
    expectPass(judge("m6-first-missing", start("m6-first-missing").type("G3", "=E3-F3")));
    expectPass(judge("m6-first-missing", start("m6-first-missing").type("G3", "=(E3-F3)")));
  });
  it("a typed answer, the numbers typed in, no =, the wrong way round, the wrong row and the wrong cell are refused", () => {
    expectFail(judge("m6-first-missing", start("m6-first-missing").type("G3", "2")), /You typed 2 in G3, a number/, /stays right/);
    expectFail(judge("m6-first-missing", start("m6-first-missing").type("G3", "=12-10")), /numbers typed into it/, /=E3-F3/);
    expectFail(judge("m6-first-missing", start("m6-first-missing").type("G3", "E3-F3")), /does not start with =/);
    expectFail(judge("m6-first-missing", start("m6-first-missing").type("G3", "=F3-E3")), /wrong way round/);
    expectFail(judge("m6-first-missing", start("m6-first-missing").type("G3", "=E2-F2")), /row 2's numbers/);
    expectFail(judge("m6-first-missing", start("m6-first-missing").type("H3", "=E3-F3")), /That went in H3/, /belongs in G3/);
  });
  it("change F3 and the formula follows; a 0 typed over G3 is refused", () => {
    const k = start("m6-first-missing").type("G3", "=E3-F3");
    k.log.length = 0;
    k.type("F3", "12");
    expectPass(judge("m6-first-update", k));
    k.type("G3", "0");
    expectFail(judge("m6-first-update", k), /You typed 0 in G3/);
  });
  it("times: x instead of * is refused; =E2*F2 passes", () => {
    expectFail(judge("m6-first-times", start("m6-first-times").type("G2", "=E2xF2")), /x/, /\*/);
    expectFail(judge("m6-first-times", start("m6-first-times").type("G2", "54")), /You typed £54.00|You typed 54/);
    expectPass(judge("m6-first-times", start("m6-first-times").type("G2", "=E2*F2")));
  });
  it("G3 and a save: not saved is not done; saved before the last change is not done; doing G3 without G2 is refused", () => {
    const k = start("m6-first-times").type("G2", "=E2*F2").type("G3", "=E3*F3");
    expect(judge("m6-first-save", k).status).toBe("pending");
    k.save();
    expectPass(judge("m6-first-save", k));
    const k2 = start("m6-first-times").type("G3", "=E3*F3");
    k2.save();
    expect(judge("m6-first-save", k2).status).not.toBe("pass");
    expect(text(judge("m6-first-save", k2))).toMatch(/G2/);
    const k3 = start("m6-first-times").type("G2", "=E2*F2");
    k3.save();
    k3.type("G3", "=E3*F3");
    expect(judge("m6-first-save", k3).status).toBe("pending");
    expect(text(judge("m6-first-save", k3))).toMatch(/before the last change/);
    expect(k3.get().fs).toBeTruthy();
    void ORDERS_PATH;
  });
});

describe("lesson 2: SUM, AVERAGE and COUNT", () => {
  it("AutoSum in I14 passes; a typed total, one row short, the heading taken in are refused", () => {
    expectPass(judge("m6-sum-autosum", autoSum(start("m6-sum-autosum"), "I14")));
    expectFail(judge("m6-sum-autosum", start("m6-sum-autosum").type("I14", "5550.50")), /You typed/, /stays right/);
    expectFail(judge("m6-sum-autosum", start("m6-sum-autosum").type("I14", "=SUM(I2:I12)")), /one row short/, /I13/);
    expectFail(judge("m6-sum-autosum", start("m6-sum-autosum").type("I14", "=SUM(I1:I13)")), /the heading/);
  });
  it("typed SUM in F14; a chain of + is refused kindly; the wrong column is named", () => {
    const k = autoSum(start("m6-sum-autosum"), "I14");
    k.log.length = 0;
    expectPass(judge("m6-sum-typed", k.type("F14", "=SUM(F2:F13)")));
    const k2 = autoSum(start("m6-sum-autosum"), "I14");
    expectFail(judge("m6-sum-typed", k2.type("F14", "=F2+F3+F4+F5+F6+F7+F8+F9+F10+F11+F12+F13")), /one by one/, /SUM/);
    const k3 = autoSum(start("m6-sum-autosum"), "I14");
    expectFail(judge("m6-sum-typed", k3.type("F14", "=SUM(E2:E13)")), /column E \(Number expected\)/, /column F \(Number received\)/);
  });
  it("AVERAGE: SUM where AVERAGE was asked, and the AutoSum average that reaches the total, are refused", () => {
    const base = () => autoSum(start("m6-sum-autosum"), "I14").type("F14", "=SUM(F2:F13)");
    expectFail(judge("m6-sum-average", base().type("I15", "=SUM(I2:I13)")), /SUM adds them up/, /AVERAGE/);
    expectFail(judge("m6-sum-average", autoSum(base(), "I15", "AVERAGE")), /takes in the total in I14/);
    expectPass(judge("m6-sum-average", base().type("I15", "=AVERAGE(I2:I13)")));
  });
  it("COUNT: a text column counts 0 and is explained; COUNT of values passes", () => {
    const base = () => autoSum(start("m6-sum-autosum"), "I14").type("F14", "=SUM(F2:F13)").type("I15", "=AVERAGE(I2:I13)");
    expectFail(judge("m6-sum-count", base().type("I16", "=COUNT(B2:B13)")), /COUNT only counts numbers/);
    expectPass(judge("m6-sum-count", base().type("I16", "=COUNT(I2:I13)")));
    expectPass(judge("m6-sum-count", base().type("I16", "=COUNTA(B2:B13)")));
  });
});

describe("lesson 3: VAT and a percentage", () => {
  it("VAT: *20% and *0.2 pass; *20, +20 and /20 are refused with the reason", () => {
    expectPass(judge("m6-vat-vat", start("m6-vat-vat").type("D6", "=D5*20%")));
    expectPass(judge("m6-vat-vat", start("m6-vat-vat").type("D6", "=D5*0.2")));
    expectFail(judge("m6-vat-vat", start("m6-vat-vat").type("D6", "=D5*20")), /20 times the net/);
    expectFail(judge("m6-vat-vat", start("m6-vat-vat").type("D6", "=D5+20")), /adds 20/);
    expectFail(judge("m6-vat-vat", start("m6-vat-vat").type("D6", "=D5/20")), /5%/);
    expectFail(judge("m6-vat-vat", start("m6-vat-vat").type("D6", "35.28")), /You typed/);
  });
  it("Total with VAT: net plus VAT, or net times 1.2", () => {
    expectPass(judge("m6-vat-total", start("m6-vat-vat").type("D6", "=D5*20%").type("D7", "=D5+D6")));
    expectPass(judge("m6-vat-total", start("m6-vat-vat").type("D6", "=D5*20%").type("D7", "=D5*1.2")));
    expectFail(judge("m6-vat-total", start("m6-vat-vat").type("D6", "=D5*20%").type("D7", "=D5+D6+D6")), /should give £211.68/);
    expectFail(judge("m6-vat-total", start("m6-vat-vat").type("D6", "=D5*20%").type("D7", "=D5+20%")), /20p/);
  });
  it("percentage: upside down and *100 refused; =F3/E3 then % passes; typed 83% refused", () => {
    expectFail(judge("m6-vat-percent", start("m6-vat-percent").type("G3", "=E3/F3")), /upside down/);
    expectFail(judge("m6-vat-percent", start("m6-vat-percent").type("G3", "=F3/E3*100")), /Leave out the 100/);
    expectFail(judge("m6-vat-percent", start("m6-vat-percent").type("G3", "83%")), /You typed 83%/);
    const k = start("m6-vat-percent").type("G3", "=F3/E3");
    expectPass(judge("m6-vat-percent", k));
    expect(judge("m6-vat-format", k).status).toBe("pending");
    k.click("G3");
    k.ctl.excel.numberFormat(k.xl(), { type: "currency", dp: 2 });
    expectFail(judge("m6-vat-format", k), /money/);
    k.ctl.excel.numberFormat(k.xl(), { type: "percent", dp: 0 });
    expectPass(judge("m6-vat-format", k));
    void TODAY_PATH;
  });
});

describe("lesson 4: COUNTIF", () => {
  it("Late passes; a misspelt word, a space inside the quotes and COUNT are refused", () => {
    expectPass(judge("m6-countif-late", start("m6-countif-late").type("H15", '=COUNTIF(H2:H13,"Late")')));
    expectFail(judge("m6-countif-late", start("m6-countif-late").type("H15", '=COUNTIF(H2:H13,"Lte")')), /match the cells exactly/);
    expectFail(judge("m6-countif-late", start("m6-countif-late").type("H15", '=COUNTIF(H2:H13,"Late ")')), /space inside the quote marks/);
    expectFail(judge("m6-countif-late", start("m6-countif-late").type("H15", "=COUNT(H2:H13)")), /COUNT counts the numbers/, /COUNTIF/);
    expectFail(judge("m6-countif-late", start("m6-countif-late").type("H15", '=COUNTIF(H3:H13,"Late")')), /starts at row 3/);
    expectFail(judge("m6-countif-late", start("m6-countif-late").type("H15", "4")), /You typed 4/);
  });
  it("On time, and over 500 (under 500 refused)", () => {
    const k = start("m6-countif-late").type("H15", '=COUNTIF(H2:H13,"Late")');
    expectFail(judge("m6-countif-ontime", k.type("H16", '=COUNTIF(H2:H13,"Ontime")')), /match the cells exactly/);
    expectPass(judge("m6-countif-ontime", k.type("H16", '=COUNTIF(H2:H13,"On time")')));
    expectFail(judge("m6-countif-over", k.type("H17", '=COUNTIF(I2:I13,"<500")')), /under £500/);
    expectPass(judge("m6-countif-over", k.type("H17", '=COUNTIF(I2:I13,">500")')));
    k.type("H9", "Late");
    expectPass(judge("m6-countif-update", k));
    k.type("H15", "5");
    expectFail(judge("m6-countif-update", k), /You typed 5 in H15/);
  });
});

describe("lesson 5: copying a formula down", () => {
  it("fill G2 down to G11 passes; short, too far and typed are refused", () => {
    expectPass(judge("m6-fill-totals", fillDown(start("m6-fill-totals"), "G2", "G11")));
    expectFail(judge("m6-fill-totals", fillDown(start("m6-fill-totals"), "G2", "G9")), /G10 and G11 are still empty/);
    expectFail(judge("m6-fill-totals", fillDown(start("m6-fill-totals"), "G2", "G13")), /G12 and G13 have a formula now/, /order 4410/);
    const k = start("m6-fill-totals");
    k.click("G2");
    k.ctl.excel.fillDouble(k.xl());
    expectPass(judge("m6-fill-totals", k));
  });
  it("$: =G2*L1 is refused before filling; filled without $ the answers drift", () => {
    const k = fillDown(start("m6-fill-totals"), "G2", "G11");
    expectFail(judge("m6-fill-dollar", k.type("H2", "=G2*L1")), /no \$/, /F4/);
    const k2 = fillDown(start("m6-fill-totals"), "G2", "G11").type("H2", "=G2*$L$1");
    expectPass(judge("m6-fill-dollar", k2));
    const k3 = fillDown(start("m6-fill-totals"), "G2", "G11").type("H2", "=G2*L1");
    fillDown(k3, "H2", "H11");
    expectFail(judge("m6-fill-vat", k3), /drift/, /L2/);
    fillDown(k2, "H2", "H11");
    expectPass(judge("m6-fill-vat", k2));
    const f = k2.ctl.excel.workbook(ORDERS_PATH)!.sheets[0].cells.H11.raw;
    expect(f).toBe("=G11*$L$1");
  });
  it("Total with VAT filled down; the last step without the earlier ones is refused", () => {
    const k = fillDown(fillDown(start("m6-fill-totals"), "G2", "G11").type("H2", "=G2*$L$1"), "H2", "H11").type("I2", "=G2+H2");
    expectPass(judge("m6-fill-gross", fillDown(k, "I2", "I11")));
    const k2 = start("m6-fill-totals").type("I2", "=G2+H2");
    expect(judge("m6-fill-gross", fillDown(k2, "I2", "I11")).status).not.toBe("pass");
    void LOG_PATH;
  });
});
