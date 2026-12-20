import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { parseRange } from "../win11/excel/addr";
import type { CfLook } from "../win11/excel/workbook";
import { ADDR } from "./m1Checks";
import { BEST_DAY, M7_DO, M7_SIM_STEPS, OVER_250, SALES_PATH, WEEK_TOTAL, WEEK_TOTAL_FIXED } from "./m7Steps";
import { kit, type Kit } from "./xlTestKit";
import { findByPath } from "../win11/fs";
import type { SendPreview } from "../win11/types";

/* Module 7's strict checks, run against the REAL practice Excel (headless):
 * the careless attempts the brief lists are refused with a kind, specific
 * reason; the right work passes. */

const step = (id: string) => M7_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M7_DO) {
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
const cf = (k: Kit, range: string, kind: "gt" | "text" | "lt", a: string | number, look: CfLook = "lightRedDark") => {
  k.ctl.excel.addCf(k.xl(), { kind, a, look }, parseRange(range));
  return k;
};
const chart = (k: Kit, range: string, kind: "column" | "pie" = "column") => {
  k.ctl.excel.nameBox(k.xl(), range);
  k.ctl.excel.insertChart(k.xl(), kind);
  return k;
};
const sheetCharts = (k: Kit) => k.ctl.excel.workbook(SALES_PATH)!.sheets[0].charts;
const title = (k: Kit, t: string) => {
  k.ctl.excel.updateChart(k.xl(), sheetCharts(k)[0].id, { title: t }, "title");
  return k;
};
const move = (k: Kit, x: number, y: number) => {
  k.ctl.excel.updateChart(k.xl(), sheetCharts(k)[0].id, { x, y }, "moved");
  return k;
};

describe("Module 7 step data", () => {
  it("has 4 to 5 real steps per lesson", () => {
    expect(M7_DO.map((d) => d.steps.length)).toEqual([4, 4, 4, 4, 4]);
  });
  it("every Do it for me uses actions the simulator really has", () => {
    for (const s of M7_SIM_STEPS) for (const p of s.perform) expect(EXCEL_ACTIONS.has(p.action) || MAIL_ACTIONS.has(p.action), `${s.id}: ${p.action}`).toBe(true);
  });
  it("copy is plain: no em-dashes", () => {
    for (const s of M7_SIM_STEPS) for (const t of [s.say, ...s.hints, s.didIt, s.done, s.keyNote ?? ""]) expect(t, s.id).not.toMatch(/—/);
  });
  it("the figures are worked out from the orders", () => {
    expect([WEEK_TOTAL, BEST_DAY, OVER_250, WEEK_TOTAL_FIXED]).toEqual([1820.75, 723.68, 2, 1829.75]);
  });
  it("the slipped sheet's total really is wrong, and the order forms are on the desk", () => {
    const k = start("m7-wrong-text");
    expect(k.ctl.excel.workbook(SALES_PATH)!.sheets[0].cells.E15.value).not.toBe(WEEK_TOTAL);
    expect(step("m7-wrong-zero").paper?.length).toBe(3);
  });
});

describe("lesson 1: data that looks wrong", () => {
  it("the text number fixed in its cell passes; typing the total over the formula is refused", () => {
    expectPass(judge("m7-wrong-text", start("m7-wrong-text").type("E8", "168")));
    expectFail(judge("m7-wrong-text", start("m7-wrong-text").type("E15", "1820.75")), /typed over the total in E15/, /fix the number that is wrong/);
    expectFail(judge("m7-wrong-text", start("m7-wrong-text").type("E8", "16 8")), /space in the middle/);
  });
  it("the extra zero and the wrong year, each strict", () => {
    expectFail(judge("m7-wrong-zero", start("m7-wrong-text").type("E3", "10.8")), /a 0 is missing|should be 108/);
    expectPass(judge("m7-wrong-zero", start("m7-wrong-text").type("E3", "108")));
    expectFail(judge("m7-wrong-date", start("m7-wrong-text").type("A6", "11/25/2026")), /American/);
    expectPass(judge("m7-wrong-date", start("m7-wrong-text").type("A6", "25/11/2026")));
  });
  it("save: all three fixes on disk; saving with one left is not done", () => {
    const k = start("m7-wrong-text").type("E8", "168").type("E3", "108").type("A6", "25/11/2026");
    k.log.length = 0;
    k.save();
    expectPass(judge("m7-wrong-save", k));
    const k2 = start("m7-wrong-text").type("E8", "168").type("E3", "108");
    k2.log.length = 0;
    k2.save();
    expect(judge("m7-wrong-save", k2).status).not.toBe("pass");
    expect(text(judge("m7-wrong-save", k2))).toMatch(/A6/);
  });
});

describe("lesson 2: colour", () => {
  it("Late in H2:H13 passes; the whole column with the heading, the wrong word and the wrong rule are refused", () => {
    expectPass(judge("m7-colour-late", cf(start("m7-colour-late"), "H2:H13", "text", "Late")));
    expectFail(judge("m7-colour-late", cf(start("m7-colour-late"), "H1:H13", "text", "Late")), /the heading/);
    expectFail(judge("m7-colour-late", cf(start("m7-colour-late"), "H2:H13", "text", "Lat e")), /looks for "Lat e"/);
    expectFail(judge("m7-colour-late", cf(start("m7-colour-late"), "A1:I13", "text", "Late")), /more than the one column/);
  });
  it("over £500 in yellow; the same red, 50, less than and the Value column with the heading refused", () => {
    const base = () => cf(start("m7-colour-late"), "H2:H13", "text", "Late");
    expectFail(judge("m7-colour-big", cf(base(), "I2:I13", "gt", 500, "lightRedDark")), /same colour as the rule for the late deliveries/, /One colour, one meaning/);
    expectFail(judge("m7-colour-big", cf(base(), "I2:I13", "gt", 50, "yellowDark")), /greater than 50/);
    expectFail(judge("m7-colour-big", cf(base(), "I2:I13", "lt", 500, "yellowDark")), /Less Than/);
    expectFail(judge("m7-colour-big", cf(base(), "E2:E13", "gt", 500, "yellowDark")), /column E/);
    expectPass(judge("m7-colour-big", cf(base(), "I2:I13", "gt", 500, "yellowDark")));
  });
  it("the change turns red by itself; the key must say both meanings", () => {
    const k = cf(cf(start("m7-colour-late"), "H2:H13", "text", "Late"), "I2:I13", "gt", 500, "yellowDark");
    k.log.length = 0;
    expectPass(judge("m7-colour-update", k.type("H9", "Late")));
    k.log.length = 0;
    expectFail(judge("m7-colour-key", k.type("A15", "Key: red means late")), /say that yellow means over £500/);
    expectPass(judge("m7-colour-key", k.type("A15", "Key: red means late, yellow means over £500")));
  });
});

describe("lesson 3: one chart", () => {
  it("a column chart of G1:H6 passes; the whole sheet, the total row, no labels and a pie are refused", () => {
    expectPass(judge("m7-chart-insert", chart(start("m7-chart-insert"), "G1:H6")));
    expectFail(judge("m7-chart-insert", chart(start("m7-chart-insert"), "A1:H15")), /much more than the days/);
    expectFail(judge("m7-chart-insert", chart(start("m7-chart-insert"), "G1:H7")), /Total row/);
    expectFail(judge("m7-chart-insert", chart(start("m7-chart-insert"), "H1:H6")), /no days along the bottom/);
    expectFail(judge("m7-chart-insert", chart(start("m7-chart-insert"), "G1:H6", "pie")), /pie chart/);
  });
  it("the title says what and when: Chart Title, Sales and a title without the week are refused", () => {
    const base = () => chart(start("m7-chart-insert"), "G1:H6");
    expectFail(judge("m7-chart-title", title(base(), "Chart Title")), /does not tell anyone/);
    expectFail(judge("m7-chart-title", title(base(), "Sales")), /does not tell anyone/);
    expectFail(judge("m7-chart-title", title(base(), "Sales by day")), /which week/);
    expectFail(judge("m7-chart-title", title(base(), "Week of 23 November")), /what the bars are/);
    expectPass(judge("m7-chart-title", title(base(), "Sales by day, week of 23 November 2026")));
  });
  it("moved under the table passes; over the numbers is refused; then saved", () => {
    const k = title(chart(start("m7-chart-insert"), "G1:H6"), "Sales by day, week of 23 November 2026");
    expect(judge("m7-chart-move", k).status).toBe("pending");
    expectFail(judge("m7-chart-move", move(k, 100, 40)), /on top of some of the numbers/);
    expectPass(judge("m7-chart-move", move(k, 494, 184)));
    k.log.length = 0;
    k.save();
    expectPass(judge("m7-chart-save", k));
  });
});

describe("lesson 4: answering the question", () => {
  it("the total from this week passes; the week before, a typed answer and the total counted twice are refused", () => {
    expectPass(judge("m7-answer-total", start("m7-answer-total").type("K2", "=SUM(E2:E13)")));
    expectPass(judge("m7-answer-total", start("m7-answer-total").type("K2", "=E15")));
    expectFail(judge("m7-answer-total", start("m7-answer-total").type("K2", "='Week of 16 Nov'!B7")), /the week before/);
    expectFail(judge("m7-answer-total", start("m7-answer-total").type("K2", "1820.75")), /You typed/);
    expectFail(judge("m7-answer-total", start("m7-answer-total").type("K2", "=SUM(E2:E15)")), /counts everything twice/);
  });
  it("typed on the week before's tab: the tab is named", () => {
    const k = start("m7-answer-total");
    k.sheet("Week of 16 Nov");
    k.type("K2", "=SUM(E2:E13)");
    expectFail(judge("m7-answer-total", k), /on the Week of 16 Nov tab/);
    const k2 = start("m7-answer-total");
    k2.sheet("Week of 16 Nov");
    k2.type("K4", "=1");
    expectFail(judge("m7-answer-total", k2), /on the Week of 16 Nov tab/);
  });
  it("the best day: the biggest order, MIN and the total row are refused", () => {
    const base = () => start("m7-answer-total").type("K2", "=E15");
    expectFail(judge("m7-answer-best", base().type("K3", "=MAX(E2:E13)")), /biggest single order/);
    expectFail(judge("m7-answer-best", base().type("K3", "=MIN(H2:H6)")), /MIN finds the smallest/);
    expectFail(judge("m7-answer-best", base().type("K3", "=MAX(H2:H7)")), /takes in the total/);
    expectPass(judge("m7-answer-best", base().type("K3", "=MAX(H2:H6)")));
  });
  it("orders over £250; counting days instead is refused", () => {
    const base = () => start("m7-answer-total").type("K2", "=E15").type("K3", "=MAX(H2:H6)");
    expectFail(judge("m7-answer-count", base().type("K4", '=COUNTIF(H2:H6,">250")')), /column H \(the day totals\)/);
    expectPass(judge("m7-answer-count", base().type("K4", '=COUNTIF(E2:E13,">250")')));
  });
  it("the one-line answer: the week before, no number and the wrong day are refused", () => {
    const base = () => start("m7-answer-total").type("K2", "=E15").type("K3", "=MAX(H2:H6)").type("K4", '=COUNTIF(E2:E13,">250")');
    expectFail(judge("m7-answer-line", base().type("J7", "We took £1,729.60 last week; Friday was best.")), /the week before/);
    expectFail(judge("m7-answer-line", base().type("J7", "We took quite a lot, Friday was busy.")), /give last week's total/);
    expectFail(judge("m7-answer-line", base().type("J7", "We took £1,820.75 and Thursday was the best day.")), /Check the day/);
    expectPass(judge("m7-answer-line", base().type("J7", "Last week we took £1,820.75, and Friday was the best day with £723.68.")));
  });
  it("a figure next to Friday must be Friday's: the tester's 1820.75 Friday 0 is refused", () => {
    const base = () => start("m7-answer-total").type("K2", "=E15").type("K3", "=MAX(H2:H6)").type("K4", '=COUNTIF(E2:E13,">250")');
    const friday = /Check the figure next to Friday: Friday took £723\.68/;
    expectFail(judge("m7-answer-line", base().type("J7", "1820.75 Friday 0")), friday);
    expectFail(judge("m7-answer-line", base().type("J7", "We took £1,820.75 and Friday was the best day with £512.")), friday);
    expectFail(judge("m7-answer-line", base().type("J7", "We took £1,820.75; £612.35 on Friday was the best.")), friday);
    // right, said other ways, and with no figure for Friday at all
    expectPass(judge("m7-answer-line", base().type("J7", "1820.75 Friday 723.68")));
    expectPass(judge("m7-answer-line", base().type("J7", "Last week we took £1,820.75; Friday was the best day.")));
    expectPass(judge("m7-answer-line", base().type("J7", "We took £1,820.75, with £723.68 on Friday, the best day.")));
    expectPass(judge("m7-answer-line", base().type("J7", "Friday 27 November was the best day at £723.68, and we took £1,820.75 (2 orders over £250).")));
  });
});

describe("lesson 5: sending the answer", () => {
  const add = (k: Kit, e: Record<string, unknown>) => k.log.push({ t: k.log.length + 1, ...e } as SimEvent);
  const fixed = () => {
    const k = start("m7-send-read");
    k.type("E12", "521").type("J7", "Last week we took £1,829.75, and Friday was the best day with £732.68.");
    return k;
  };
  const reply = (k: Kit, body: string, attach = true) => {
    if (attach) add(k, { type: "attachmentAdded", name: "Weekly sales 23-11-2026.xlsx", path: SALES_PATH, draftId: "d1", via: "computer" });
    add(k, { type: "mailSent", id: "d1", mode: "reply", inReplyTo: "m7-daniel-sales", to: [ADDR.daniel], cc: [], bcc: [], subject: "RE: Last week's sales", body, ownBody: body, attachments: attach ? ["Weekly sales 23-11-2026.xlsx"] : [] });
    return k;
  };
  it("opening Daniel's email passes", () => {
    const k = start("m7-send-read");
    add(k, { type: "mailOpened", id: "m7-daniel-sales", subject: "Last week's sales", folder: "inbox" });
    expectPass(judge("m7-send-read", k));
  });
  it("the correction in E12, and the typed line brought up to date", () => {
    const k = start("m7-send-read").type("E12", "521");
    expectPass(judge("m7-send-fix", k));
    expectFail(judge("m7-send-line", k.type("J7", "Last week we took £1,820.75, and Friday was the best day.")), /still has the old total/);
    expectPass(judge("m7-send-line", k.type("J7", "Last week we took £1,829.75, and Friday was the best day with £732.68.")));
  });
  it("a figure next to Friday must be Friday's new one: the old £723.68 or a made-up figure is refused", () => {
    const k = () => start("m7-send-read").type("E12", "521");
    const friday = /Check the figure next to Friday: with order 4511 at £521\.00, Friday took £732\.68/;
    // the tester's case: the total brought up to date, Friday's figure left as it was
    expectFail(judge("m7-send-line", k().type("J7", "Last week we took £1,829.75, and Friday was the best day with £723.68.")), friday);
    expectFail(judge("m7-send-line", k().type("J7", "1829.75 Friday 0")), friday);
    expectFail(judge("m7-send-line", k().type("J7", "We took £1,829.75; £512 on Friday was the best.")), friday);
    // still refused for the old total first
    expectFail(judge("m7-send-line", k().type("J7", "We took £1,820.75, and Friday was the best day with £732.68.")), /still has the old total/);
    // right, said other ways, and with no figure for Friday at all
    expectPass(judge("m7-send-line", k().type("J7", "1829.75 Friday 732.68")));
    expectPass(judge("m7-send-line", k().type("J7", "Last week we took £1,829.75; Friday was the best day.")));
    expectPass(judge("m7-send-line", k().type("J7", "We took £1,829.75, with £732.68 on Friday, the best day.")));
    expectPass(judge("m7-send-line", k().type("J7", "Friday 27 November was the best day at £732.68, and we took £1,829.75.")));
  });
  it("the reply: saved and answered first passes", () => {
    const k = fixed();
    k.save();
    reply(k, "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.\nThe sheet is attached.\nThanks,\nJordan");
    expectPass(judge("m7-send-reply", k));
  });
  it("the reply: a figure next to Friday must be Friday's new one, like the line in J7", () => {
    const friday = /Check the figure next to Friday: with order 4511 at £521\.00, Friday took £732\.68/;
    const sent = (body: string) => {
      const k = fixed();
      k.save();
      return judge("m7-send-reply", reply(k, body));
    };
    // the tester's case: the total right, Friday's figure the old one
    expectFail(sent("Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day with £723.68.\nThe sheet is attached.\nThanks,\nJordan"), friday);
    // an obviously wrong figure, said before the word, on its own line
    expectFail(sent("Hi Daniel,\nLast week we took £1,829.75.\n£512 on Friday was the best day.\nThanks,\nJordan"), friday);
    // right, with Friday's figure, and with none at all
    expectPass(sent("Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day with £732.68.\nThe updated sheet is attached, with order 4511 corrected.\nThanks,\nJordan"));
    expectPass(sent("Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.\nThanks,\nJordan"));
    // the total, the corrected order and its number on Friday's line are not Friday's figure
    expectPass(sent("Hi Daniel,\nLast week we took £1,829.75. Friday was the best day at £732.68, with order 4511 now £521.00\nThe sheet is attached\nJordan"));
    // the old total is still refused first
    expectFail(sent("Hi Daniel,\nLast week we took £1,820.75, and Friday was the best day with £723.68."), /before Kent Bakery's correction/);
  });
  it("the right answer with a stale attachment, unsaved, or attached before the save, is refused", () => {
    const k = fixed();
    reply(k, "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.");
    expectFail(judge("m7-send-reply", k), /your changes were not saved/, /Ctrl\+S/);
    const k2 = fixed();
    add(k2, { type: "attachmentAdded", name: "Weekly sales 23-11-2026.xlsx", path: SALES_PATH, draftId: "d1", via: "computer" });
    k2.save();
    reply(k2, "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.", false);
    k2.log[k2.log.length - 1] = { ...k2.log[k2.log.length - 1], attachments: ["Weekly sales 23-11-2026.xlsx"] } as SimEvent;
    expectFail(judge("m7-send-reply", k2), /before your last save/);
  });
  it("the old figure, the answer buried, no attachment and the last step without the earlier ones are refused", () => {
    const k = fixed();
    k.save();
    expectFail(judge("m7-send-reply", reply(k, "Hi Daniel,\nLast week we took £1,820.75. Friday was best.")), /before Kent Bakery's correction/);
    const k2 = fixed();
    k2.save();
    expectFail(judge("m7-send-reply", reply(k2, "Hi Daniel,\nI've had a look at the sheet as you asked.\nLast week we took £1,829.75, and Friday was the best day.")), /not first/);
    const k3 = fixed();
    k3.save();
    expectFail(judge("m7-send-reply", reply(k3, "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.", false)), /Nothing was attached/);
    const k4 = start("m7-send-read");
    k4.save();
    expectFail(judge("m7-send-reply", reply(k4, "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.")), /not up to date/, /4511/);
  });
});

/* ── UAT 18 Dec: a reply the check refuses is kept back, not sent ── */

describe("lesson 5: Send keeps a wrong reply to Daniel back, draft open", () => {
  const add = (k: Kit, e: Record<string, unknown>) => k.log.push({ t: k.log.length + 1, ...e } as SimEvent);
  const ready = () => {
    const k = start("m7-send-read");
    k.type("E12", "521").type("J7", "Last week we took £1,829.75, and Friday was the best day with £732.68.");
    k.save();
    add(k, { type: "attachmentAdded", name: "Weekly sales 23-11-2026.xlsx", path: SALES_PATH, draftId: "d1", via: "computer" });
    return k;
  };
  const draft = (body: string, attachments = ["Weekly sales 23-11-2026.xlsx"]): SendPreview =>
    ({ id: "d1", mode: "reply", inReplyTo: "m7-daniel-sales", to: [ADDR.daniel], cc: [], bcc: [], subject: "RE: Last week's sales", body, ownBody: body, attachments }) as unknown as SendPreview;
  const hold = (k: Kit, body: string, attachments?: string[]) => step("m7-send-reply").holdSend!(k.ctx(), draft(body, attachments));
  const friday = /Check the figure next to Friday: with order 4511 at £521\.00, Friday took £732\.68/;

  it("the reply step holds", () => {
    expect(step("m7-send-reply").holdSend).toBeTypeOf("function");
  });
  it("the tester's cases: the old week total, or Friday's old £723.68, is not sent, saying what to change", () => {
    const old = hold(ready(), "Hi Daniel,\nLast week we took £1,820.75, and Friday was the best day with £723.68.\nThe sheet is attached.\nThanks,\nJordan");
    expect(old).toMatch(/^Not sent yet\. That gives £1,820\.75, last week's total before Kent Bakery's correction/);
    expect(old).toMatch(/change the figure in your reply, then press Send\.$/);
    expect(old).not.toMatch(/Discard/);
    const fri = hold(ready(), "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day with £723.68.\nThe sheet is attached.\nThanks,\nJordan");
    expect(fri).toMatch(/^Not sent yet\. /);
    expect(fri).toMatch(friday);
    /* the step says the same while the draft waits */
    const k = ready();
    add(k, { type: "sendHeld", draftId: "d1", reason: fri });
    expectFail(judge("m7-send-reply", k), /^Not sent yet\./, friday);
  });
  it("the right reply goes, with Friday's figure or with none", () => {
    expect(hold(ready(), "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day with £732.68.\nThe updated sheet is attached, with order 4511 corrected.\nThanks,\nJordan")).toBeNull();
    expect(hold(ready(), "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.\nThanks,\nJordan")).toBeNull();
  });
  it("an obviously wrong reply is held too: no sheet, the answer buried, the wrong button", () => {
    const body = "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.";
    expect(hold(ready(), body, [])).toBe("Not sent yet. Nothing is attached yet. Attach Weekly sales 23-11-2026, from Documents > Sales, then press Send.");
    expect(hold(ready(), "Hi Daniel,\nI've had a look at the sheet as you asked.\nLast week we took £1,829.75, and Friday was the best day.")).toMatch(/^Not sent yet\. The answer is in there, but not first/);
    const all = { ...draft(body), mode: "replyAll", cc: [ADDR.priya] } as unknown as SendPreview;
    expect(step("m7-send-reply").holdSend!(ready().ctx(), all)).toMatch(/^Not sent yet\..*Press Discard on this one first\.$/);
  });
  it("the sheet attached before the save is held, and passes once attached again", () => {
    const k = start("m7-send-read");
    k.type("E12", "521").type("J7", "Last week we took £1,829.75, and Friday was the best day with £732.68.");
    add(k, { type: "attachmentAdded", name: "Weekly sales 23-11-2026.xlsx", path: SALES_PATH, draftId: "d1", via: "computer" });
    const body = "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.";
    expect(hold(k, body)).toMatch(/^Not sent yet\. Your email is right, but the sheet attached is the copy on disk.*press Ctrl\+S\. Then take the sheet off this email/);
    k.save();
    expect(hold(k, body)).toMatch(/^Not sent yet\. The sheet went on this email before your last save.*take the sheet off this email \(the small x on it\), attach it again/);
    add(k, { type: "attachmentRemoved", name: "Weekly sales 23-11-2026.xlsx", draftId: "d1" });
    add(k, { type: "attachmentAdded", name: "Weekly sales 23-11-2026.xlsx", path: SALES_PATH, draftId: "d1", via: "computer" });
    expect(hold(k, body)).toBeNull();
    add(k, { type: "mailSent", ...(draft(body) as object) });
    expectPass(judge("m7-send-reply", k));
  });
});

describe("lesson 5 in the practice Outlook: a wrong reply is not sent; Daniel answers the right one once", () => {
  function play() {
    const k = start("m7-send-read");
    const s = step("m7-send-reply");
    k.ctl.mail.holdSend((d) => s.holdSend!(k.ctx(), d));
    k.type("E12", "521").type("J7", "Last week we took £1,829.75, and Friday was the best day with £732.68.");
    k.save();
    const w = k.ctl.mail.mainId() ?? k.ctl.mail.open();
    k.ctl.mail.compose(w, "reply", "m7-daniel-sales");
    k.ctl.mail.attachNode(w, findByPath(k.get().fs, SALES_PATH)!.id);
    const compose = () => (k.get().apps[w] as { compose: { id: string; held?: boolean } | null }).compose;
    const write = (body: string) => {
      k.ctl.mail.updateCompose(w, { ownBody: "" });
      k.ctl.mail.typeBody(w, body);
    };
    const sends = () => k.log.filter((e) => e.type === "mailSent").length;
    const daniel = () => k.get().mail.pending.filter((p) => p.ruleId === "r-m7-daniel-sales").length;
    const drafts = () => k.get().mail.messages.filter((m) => m.folder === "drafts");
    const sent = () => k.get().mail.messages.filter((m) => m.folder === "sent" && m.subject === "RE: Last week's sales");
    return { k, s, w, compose, write, sends, daniel, drafts, sent };
  }
  const WRONG = "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day with £723.68.\nThe sheet is attached.\nThanks,\nJordan";
  const RIGHT = "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day with £732.68.\nThe sheet is attached.\nThanks,\nJordan";

  it("the tester's case: Friday's old figure is held, draft open, nothing in Sent Items; put right, it goes and Daniel answers once", () => {
    const p = play();
    p.write(WRONG);
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.sent()).toHaveLength(0);
    expect(p.daniel()).toBe(0);
    expect(p.compose()?.held).toBe(true);
    expect(p.k.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/^Not sent yet\. Check the figure next to Friday/);
    expectFail(p.s.check(p.k.ctx()), /^Not sent yet/);
    p.write(RIGHT);
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expectPass(p.s.check(p.k.ctx()));
    expect(p.daniel()).toBe(1);
    expect(p.sent()).toHaveLength(1);
    expect(p.drafts()).toHaveLength(0);
  });
  it("the old week total is held the same way", () => {
    const p = play();
    p.write("Hi Daniel,\nLast week we took £1,820.75, and Friday was the best day.\nThanks,\nJordan");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.daniel()).toBe(0);
    expect(p.k.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/before Kent Bakery's correction/);
  });
  it("the right reply first time simply goes, with or without Friday's figure", () => {
    for (const body of [RIGHT, "Hi Daniel,\nLast week we took £1,829.75, and Friday was the best day.\nThanks,\nJordan"]) {
      const p = play();
      p.write(body);
      p.k.ctl.mail.send(p.w);
      expect(p.k.log.some((e) => e.type === "sendHeld")).toBe(false);
      expect(p.sends()).toBe(1);
      expectPass(p.s.check(p.k.ctx()));
      expect(p.daniel()).toBe(1);
    }
  });
  it("Put back, and Do it for me, clear a held reply: no spare copy in Drafts", () => {
    /* held, still open in its window */
    const p = play();
    p.write(WRONG);
    p.k.ctl.mail.send(p.w);
    expect(p.drafts()).toHaveLength(1);
    p.k.ctl.mail.dropHeld();
    expect(p.compose()).toBeNull();
    expect(p.drafts()).toHaveLength(0);
    /* held, then parked in Drafts by opening another email */
    const q = play();
    q.write(WRONG);
    q.k.ctl.mail.send(q.w);
    q.k.ctl.mail.compose(q.w, "new");
    expect(q.drafts()).toHaveLength(1);
    q.k.ctl.mail.dropHeld();
    expect(q.drafts()).toHaveLength(0);
    expect(q.sent()).toHaveLength(0);
  });
});
