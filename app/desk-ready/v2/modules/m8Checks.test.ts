import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { WORD_ACTIONS } from "../win11/word/perform";
import { EDGE_ACTIONS } from "../win11/edge/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { finalText, index, paraOf, paraText } from "../win11/word/doc";
import type { WordState } from "../win11/word/state";
import { findByPath } from "../win11/fs";
import { LETTER_BODY, M8_DO, M8_SIM_STEPS, REVIEW_REPLY } from "./m8Steps";
import { docIssues } from "../win11/word/spell";
import { ARRIVE, AFTER, FORM, FORM_PDF, GOODS, H1S, PRICES, PRICES_PDF, TEMPLATE, WHO_TABLE } from "./m8Checks";
import { HR_HOLIDAY } from "../win11/edge/edgeController";
import { ADDR } from "./m1Checks";
import { NOW, kit, type Kit } from "./xlTestKit";
import type { SendPreview } from "../win11/types";

/* Module 8's strict checks, run against the REAL practice Word (headless):
 * every careless attempt the brief lists is refused with a kind, specific
 * reason; the right work, done more than one way, passes. */

const step = (id: string) => M8_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M8_DO) {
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
const ctxOf = (k: Kit): StepCtx => ({ ...k.ctx(), doc: (p?: string) => k.ctl.word.document(p), now: NOW });
const judge = (id: string, k: Kit): CheckResult => {
  const w = wid(k);
  if (w) k.ctl.word.flush(w);
  return step(id).check(ctxOf(k));
};
const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectPending = (r: CheckResult) => expect(r.status, text(r)).toBe("pending");
const add = (k: Kit, e: Record<string, unknown>) => k.log.push({ ...e, t: k.log.length + 1000 } as unknown as SimEvent);

/* driving the practice Word as a learner would */
const wid = (k: Kit) => k.get().wm.wins.filter((w) => w.app === "word").sort((a, b) => b.z - a.z)[0]?.id ?? "";
const wd = (k: Kit) => k.get().apps[wid(k)] as WordState;
const paraId = (k: Kit, t: string) => {
  const d = wd(k).doc;
  const ids = index(d).order;
  return ids.find((id) => finalText(paraOf(d, id)!) === t) ?? ids.find((id) => finalText(paraOf(d, id)!).includes(t))!;
};
const caretIn = (k: Kit, t: string, at: "start" | "end" = "start") => {
  const p = paraId(k, t);
  const o = at === "start" ? 0 : paraText(paraOf(wd(k).doc, p)!).length;
  k.ctl.word.setSel(wid(k), { a: { p, o }, f: { p, o } });
  return k;
};
const selParas = (k: Kit, from: string, to: string) => {
  const a = paraId(k, from);
  const b = paraId(k, to);
  k.ctl.word.setSel(wid(k), { a: { p: a, o: 0 }, f: { p: b, o: paraText(paraOf(wd(k).doc, b)!).length } });
  return k;
};
const style = (k: Kit, t: string, s: Parameters<Kit["ctl"]["word"]["style"]>[1]) => {
  caretIn(k, t);
  k.ctl.word.style(wid(k), s);
  return k;
};
const typeAt = (k: Kit, t: string) => {
  k.ctl.word.type(wid(k), t);
  k.ctl.word.flush(wid(k));
  return k;
};
const save = (k: Kit) => {
  k.ctl.word.save(wid(k));
  return k;
};

describe("Module 8 steps are well formed", () => {
  it("every step has hints, a Show me target and a Do it for me the practice computer knows", () => {
    const known = new Set([...WORD_ACTIONS, ...EDGE_ACTIONS, ...MAIL_ACTIONS, "openFile", "openExplorer", "navigate", "openApp"]);
    for (const s of M8_SIM_STEPS) {
      expect(s.hints.length, s.id).toBeGreaterThanOrEqual(2);
      expect(s.showMe, s.id).toBeTruthy();
      for (const p of s.perform) expect(known.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("no lesson's copy has an em-dash", () => {
    expect(JSON.stringify(M8_DO)).not.toMatch(/—/);
  });
});

/* ── 1. Headings, lists and a table ────────────────────────────────── */

const titled = (k: Kit) => style(k, "Goods-in procedure", "Title");
const headed = (k: Kit) => {
  for (const h of H1S) style(k, h, "Heading 1");
  return k;
};
const listed = (k: Kit) => {
  selParas(k, ARRIVE[0], ARRIVE[3]);
  k.ctl.word.list(wid(k), "number");
  selParas(k, AFTER[0], AFTER[1]);
  k.ctl.word.list(wid(k), "bullet");
  return k;
};
const tabled = (k: Kit, rows = WHO_TABLE) => {
  // the empty line under Who to ask
  const d = wd(k).doc;
  const order = index(d).order;
  const empty = order[order.indexOf(paraId(k, "Who to ask")) + 1];
  k.ctl.word.setSel(wid(k), { a: { p: empty, o: 0 }, f: { p: empty, o: 0 } });
  k.ctl.word.insertTable(wid(k), rows.length, rows[0].length, "grid");
  const flat = rows.flat();
  flat.forEach((c, i) => {
    if (c) k.ctl.word.type(wid(k), c);
    if (i < flat.length - 1) k.ctl.word.tab(wid(k));
  });
  k.ctl.word.flush(wid(k));
  return k;
};

describe("Lesson 1: headings, lists and a table", () => {
  it("the title: Title passes, Heading 1 is refused", () => {
    expectPending(judge("m8-head-title", start("m8-head-title")));
    expectPass(judge("m8-head-title", titled(start("m8-head-title"))));
    expectFail(judge("m8-head-title", style(start("m8-head-title"), "Goods-in procedure", "Heading 1")), /Title style/);
  });
  it("bold instead of Heading 1 is refused", () => {
    const k = titled(start("m8-head-title"));
    k.ctl.word.selectText(wid(k), "When a delivery arrives");
    k.ctl.word.toggle(wid(k), "b");
    expectFail(judge("m8-head-h1", k), /bold now/, /Heading 1/);
  });
  it("Heading 2 for one section is refused; all three Heading 1s pass", () => {
    const k = titled(start("m8-head-title"));
    style(k, H1S[0], "Heading 1");
    expectPending(judge("m8-head-h1", k));
    style(k, H1S[1], "Heading 2");
    expectFail(judge("m8-head-h1", k), /same level/);
    expectPass(judge("m8-head-h1", headed(k)));
  });
  it("bold AND Heading 1 still passes (the style is what counts)", () => {
    const k = titled(start("m8-head-title"));
    k.ctl.word.selectText(wid(k), "Who to ask");
    k.ctl.word.toggle(wid(k), "b");
    expectPass(judge("m8-head-h1", headed(k)));
  });
  it("a typed 1. is refused", () => {
    const k = headed(titled(start("m8-head-title")));
    caretIn(k, ARRIVE[0]);
    typeAt(k, "1. ");
    expectFail(judge("m8-head-lists", k), /typed by hand/, /Numbering/);
  });
  it("bullets on the steps are refused; numbers and bullets the right way round pass", () => {
    const k = headed(titled(start("m8-head-title")));
    selParas(k, ARRIVE[0], ARRIVE[3]);
    k.ctl.word.list(wid(k), "bullet");
    expectFail(judge("m8-head-lists", k), /happen in order/);
    k.ctl.word.undo(wid(k));
    expectPass(judge("m8-head-lists", listed(k)));
  });
  it("numbering the after-delivery lines too is refused", () => {
    const k = headed(titled(start("m8-head-title")));
    selParas(k, ARRIVE[0], AFTER[1]);
    k.ctl.word.list(wid(k), "number");
    expectFail(judge("m8-head-lists", k), /went into the list|not steps in order/);
  });
  it("the table under Who to ask, saved, passes", () => {
    const k = tabled(listed(headed(titled(start("m8-head-title")))));
    expectPending(judge("m8-head-table", k));
    save(k);
    expectPass(judge("m8-head-table", k));
  });
  it("names typed as lines instead of a table are refused", () => {
    const k = listed(headed(titled(start("m8-head-title"))));
    caretIn(k, "Who to ask", "end");
    k.ctl.word.enter(wid(k));
    typeAt(k, "Sarah Patel    Warehouse Supervisor    01632 960 412");
    expectFail(judge("m8-head-table", k), /not in a table/);
  });
  it("a wrong number in the table is refused once saved", () => {
    const rows = WHO_TABLE.map((r) => r.slice());
    rows[1][2] = "01632 960 415";
    const k = save(tabled(listed(headed(titled(start("m8-head-title")))), rows));
    expectFail(judge("m8-head-table", k), /Row 2, column 3/);
  });
  it("a 4-row table with an empty row is refused", () => {
    const k = save(tabled(listed(headed(titled(start("m8-head-title")))), [...WHO_TABLE, ["", "", ""]]));
    expectFail(judge("m8-head-table", k), /empty/, /Delete Rows/);
  });
  it("saving before the headings are done says so", () => {
    const k = save(tabled(titled(start("m8-head-title"))));
    const r = judge("m8-head-table", k);
    expectPending(r);
    expect(text(r)).toMatch(/not everything is done/);
  });
  it("what was saved is on disk at the same path", () => {
    const k = save(tabled(listed(headed(titled(start("m8-head-title"))))));
    expect(findByPath(k.get().fs, GOODS)).toBeTruthy();
    add(k, { type: "noop" });
  });
});

/* ── 2. A letter from the template ─────────────────────────────────── */

const openPath = (k: Kit, path: string) => {
  const n = findByPath(k.get().fs, path)!;
  k.ctl.openItem(n.id);
  return k;
};
const over = (k: Kit, placeholder: string, text: string) => {
  expect(k.ctl.word.selectText(wid(k), placeholder), placeholder).toBe(true);
  return typeAt(k, text);
};
const TODAY = "30 November 2026"; // the kit's clock: Monday 30 November 2026
const topDone = (k: Kit, date = TODAY) => {
  over(k, "[Date]", date);
  over(k, "[Reference]", "NS/4410");
  over(k, "[Recipient name]", "Mr Imran Ahmed");
  over(k, "[Company]", "Kent Bakery");
  over(k, "[Street address]", "9 Mill Road");
  return over(k, "[Town and postcode]", "Leicester LE2 7QT");
};
const bodyDone = (k: Kit, body = LETTER_BODY) => {
  over(k, "[Name]", "Mr Ahmed");
  over(k, "[Subject of the letter]", "Your Christmas delivery");
  over(k, "[Write your letter here.]", body);
  return over(k, "[Your name]", "Jordan Miles");
};
const saveAs = (k: Kit, folder: string, name: string, type: "docx" | "dotx" = "docx") => {
  k.ctl.word.writeTo(wid(k), findByPath(k.get().fs, folder)!.id, `${name}.${type}`, type, true, "saveAs");
  return k;
};

describe("Lesson 2: a letter from the template", () => {
  it("double-clicking the template makes a new document and passes", () => {
    const k = openPath(start("m8-tpl-new"), TEMPLATE);
    expectPass(judge("m8-tpl-new", k));
    expect(k.ctl.word.document()?.fromTemplate).toBe(TEMPLATE);
  });
  it("opening the template itself is refused", () => {
    const k = start("m8-tpl-new");
    k.ctl.word.openFile(findByPath(k.get().fs, TEMPLATE)!.id, undefined, true);
    expectFail(judge("m8-tpl-new", k), /template file itself/, /Don't Save/);
  });
  it("the top of the letter: right passes; a wrong date, a left placeholder and a wrong reference are refused", () => {
    expectPass(judge("m8-tpl-top", topDone(openPath(start("m8-tpl-new"), TEMPLATE))));
    expectFail(judge("m8-tpl-top", topDone(openPath(start("m8-tpl-new"), TEMPLATE), "30 November 2025")), /today is 30 November 2026/);
    expectPass(judge("m8-tpl-top", topDone(openPath(start("m8-tpl-new"), TEMPLATE), "30/11/2026")));
    const k = openPath(start("m8-tpl-new"), TEMPLATE);
    over(k, "[Date]", TODAY);
    expectFail(judge("m8-tpl-top", k), /\[Reference\] is still there/);
    over(k, "[Reference]", "NS/4401");
    expectFail(judge("m8-tpl-top", k), /NS\/4410/);
  });
  it("the rest: right passes; a lost subject style, a made-up date and a left placeholder are refused", () => {
    expectPass(judge("m8-tpl-body", bodyDone(topDone(openPath(start("m8-tpl-new"), TEMPLATE)))));
    const k = topDone(openPath(start("m8-tpl-new"), TEMPLATE));
    over(k, "[Name]", "Mr Ahmed");
    expectFail(judge("m8-tpl-body", k), /\[Subject of the letter\] is still there/);
    const k2 = bodyDone(topDone(openPath(start("m8-tpl-new"), TEMPLATE)), "Your delivery will arrive on Tuesday 22 December, or Wednesday 23 December if the roads are bad.");
    expectFail(judge("m8-tpl-body", k2), /another date/);
    const k3 = bodyDone(topDone(openPath(start("m8-tpl-new"), TEMPLATE)));
    style(k3, "Your Christmas delivery", "Normal");
    expectFail(judge("m8-tpl-body", k3), /Heading 2/);
  });
  it("saved in Letters with the template untouched passes", () => {
    const k = saveAs(bodyDone(topDone(openPath(start("m8-tpl-new"), TEMPLATE))), "Documents/Letters", "Kent Bakery Christmas deliveries");
    expectPass(judge("m8-tpl-save", k));
  });
  it("saving over the template is refused", () => {
    const k = saveAs(bodyDone(topDone(openPath(start("m8-tpl-new"), TEMPLATE))), "Documents/Templates", "Northfield letterhead", "dotx");
    expectFail(judge("m8-tpl-save", k), /over the template/, /Put this step back/);
  });
  it("Ctrl+S on the template opened itself is refused too", () => {
    const k = start("m8-tpl-new");
    k.ctl.word.openFile(findByPath(k.get().fs, TEMPLATE)!.id, undefined, true);
    bodyDone(topDone(k));
    save(k);
    expectFail(judge("m8-tpl-save", k), /over the template/);
  });
  it("the wrong folder or name is refused", () => {
    expectFail(judge("m8-tpl-save", saveAs(bodyDone(topDone(openPath(start("m8-tpl-new"), TEMPLATE))), "Documents", "Kent Bakery Christmas deliveries")), /Documents > Letters/);
    expectFail(judge("m8-tpl-save", saveAs(bodyDone(topDone(openPath(start("m8-tpl-new"), TEMPLATE))), "Documents/Letters", "Letter")), /named Letter/);
  });
});

/* ── 3. Checking a document, and someone's changes ─────────────────── */

const fixAll = (k: Kit) => {
  for (let g = 0; g < 10; g++) {
    const is = docIssues(wd(k).doc)[0];
    if (!is) break;
    k.ctl.word.fixIssue(wid(k), is, is.suggestions[0], "editor");
  }
  return k;
};
const patel = (k: Kit) => over(k, "Patal", "Patel");
const choose = (k: Kit, t: string, accept: boolean) => {
  expect(k.ctl.word.selectText(wid(k), t), t).toBe(true);
  k.ctl.word.resolve(wid(k), accept);
  return k;
};
const reviewed = (k: Kit) => {
  choose(k, "purchase order", true);
  choose(k, "second ", false);
  choose(k, "Fax a copy", true);
  choose(k, "within 5 days", true);
  return choose(k, "on the same day", true);
};
const tracked415 = (k: Kit) => {
  if (!wd(k).doc.track) k.ctl.word.toggleTrack(wid(k));
  return over(k, "412", "415");
};
const reply = (k: Kit, t = REVIEW_REPLY) => {
  k.ctl.word.startReply(wid(k), "k1");
  k.ctl.word.setDraft(wid(k), t);
  k.ctl.word.postDraft(wid(k));
  return k;
};

describe("Lesson 3: checking a document, and someone's changes", () => {
  it("fixing the three slips passes; fixing by hand passes too", () => {
    const k = start("m8-proof-editor");
    expectPending(judge("m8-proof-editor", k));
    expectPass(judge("m8-proof-editor", fixAll(k)));
    const k2 = start("m8-proof-editor");
    over(k2, "remeber", "remember");
    over(k2, "a extra", "an extra");
    expectPending(judge("m8-proof-editor", k2));
    over(k2, "recieve", "receive");
    expectPass(judge("m8-proof-editor", k2));
  });
  it("Ignore on a real slip is refused", () => {
    const k = start("m8-proof-editor");
    const is = docIssues(wd(k).doc).find((x) => x.word === "remeber")!;
    k.ctl.word.ignoreIssue(wid(k), is, true);
    expectFail(judge("m8-proof-editor", k), /Ignore on "remeber"/, /type "remember"/);
  });
  it("changing more than the slips is refused", () => {
    const k = fixAll(start("m8-proof-editor"));
    over(k, "11:00", "10:00");
    expectFail(judge("m8-proof-editor", k), /Something else in the notice changed/);
  });
  it("Patel, saved, passes; a guessed surname is refused; unsaved waits", () => {
    const k = patel(fixAll(start("m8-proof-editor")));
    expectPending(judge("m8-proof-name", k));
    expectPass(judge("m8-proof-name", save(k)));
    const k2 = over(fixAll(start("m8-proof-editor")), "Patal", "Patil");
    expectFail(judge("m8-proof-name", k2), /Sarah Patil/, /Patel/);
  });
  it("Sarah's changes one at a time, as Daniel agreed, pass", () => {
    const k = start("m8-review-changes");
    expectPending(judge("m8-review-changes", k));
    expectPass(judge("m8-review-changes", reviewed(k)));
  });
  it("Accept All, which takes in the wrong change too, is refused", () => {
    const k = start("m8-review-changes");
    k.ctl.word.resolve(wid(k), true, "all");
    expectFail(judge("m8-review-changes", k), /Accept All took in every change/, /Reject "second"/);
  });
  it("accepting \"second\" by itself, or rejecting an agreed change, is refused", () => {
    expectFail(judge("m8-review-changes", choose(start("m8-review-changes"), "second ", true)), /every second pallet/);
    expectFail(judge("m8-review-changes", choose(start("m8-review-changes"), "Fax a copy", false)), /taking out the fax step/, /Accept it/);
  });
  it("the number changed with Track Changes on passes; with it off is refused", () => {
    const k = tracked415(reviewed(start("m8-review-changes")));
    expectPass(judge("m8-review-track", k));
    const k2 = over(reviewed(start("m8-review-changes")), "412", "415");
    expectFail(judge("m8-review-track", k2), /Track Changes was off/);
    const k3 = tracked415(reviewed(start("m8-review-changes")));
    over(k3, "415", "451");
    expectFail(judge("m8-review-track", k3), /01632 960 415/);
  });
  it("415 typed next to 412, without choosing 412 first, is refused", () => {
    const k = reviewed(start("m8-review-changes"));
    k.ctl.word.toggleTrack(wid(k));
    over(k, "412", "412415");
    expectFail(judge("m8-review-track", k), /412415/, /only the last 2 becomes a 5/);
  });
  it("a reply under Sarah's comment, saved, passes; a new comment instead is refused", () => {
    const k = reply(tracked415(reviewed(start("m8-review-changes"))));
    expectPending(judge("m8-review-reply", k));
    expectPass(judge("m8-review-reply", save(k)));
    const k2 = tracked415(reviewed(start("m8-review-changes")));
    k2.ctl.word.selectText(wid(k2), "Who to ask");
    k2.ctl.word.newComment(wid(k2));
    k2.ctl.word.setDraft(wid(k2), REVIEW_REPLY);
    k2.ctl.word.postDraft(wid(k2));
    expectFail(judge("m8-review-reply", k2), /new comment of your own/, /Reply under Sarah's comment/);
  });
});

/* ── 4. A PDF for a customer ───────────────────────────────────────── */

const priceFixed = (k: Kit) => save(over(k, "Janury", "January"));
const pdfTo = (k: Kit, folder: string, name: string) => {
  expect(k.ctl.word.writePdfFile(wid(k), findByPath(k.get().fs, folder)!.id, `${name}.pdf`, true)).toBe("ok");
  return k;
};
const fileContent = (k: Kit, path: string) => (findByPath(k.get().fs, path) as { content?: string } | null)?.content ?? "";
/** Imran's email as sent, with the files on it read from disk. */
const mailed = (k: Kit, files: string[], subject = "Your prices for 2027", own = "Dear Mr Ahmed, Please find attached your price list for 2027. Kind regards, Jordan Miles") => {
  const names = files.map((p) => p.split("/").pop()!);
  add(k, { type: "mailSent", id: "d9", mode: "new", to: [ADDR.imran], cc: [], bcc: [], subject, body: own, ownBody: own, attachments: names });
  const ctx = ctxOf(k);
  const msgs = [{ id: "d9", attachments: files.map((p, i) => ({ name: names[i], content: fileContent(k, p) })) }];
  return step("m8-pdf-mail").check({ ...ctx, mail: { ...(ctx.mail ?? {}), messages: msgs } } as StepCtx);
};

describe("Lesson 4: a PDF for a customer", () => {
  it("the fix, saved, passes; changing the date is refused", () => {
    const k = start("m8-pdf-fix");
    expectPending(judge("m8-pdf-fix", k));
    over(k, "Janury", "January");
    expectPending(judge("m8-pdf-fix", k));
    expectPass(judge("m8-pdf-fix", save(k)));
    expectFail(judge("m8-pdf-fix", over(start("m8-pdf-fix"), "4 Janury 2027", "5 January 2027")), /Only the month's spelling/);
  });
  it("a fresh PDF in Letters with the letter's name passes; the wrong place or name is refused", () => {
    expectPass(judge("m8-pdf-make", pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Kent Bakery price list 2027")));
    expectFail(judge("m8-pdf-make", pdfTo(priceFixed(start("m8-pdf-fix")), "Documents", "Kent Bakery price list 2027")), /goes in Documents > Letters/);
    expectFail(judge("m8-pdf-make", pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Prices")), /named Prices/);
  });
  it("yesterday's PDF, made before the fix, is not a fresh PDF", () => {
    const k = priceFixed(start("m8-pdf-fix"));
    expectPending(judge("m8-pdf-make", k));
    expect(fileContent(k, PRICES_PDF)).toMatch(/Janury/);
  });
  it("opening the PDF in Edge passes; opening the Word letter waits", () => {
    const k = pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Kent Bakery price list 2027");
    add(k, { type: "fileOpened", path: PRICES, name: "Kent Bakery price list 2027.docx", app: "word" });
    const r = judge("m8-pdf-view", k);
    expectPending(r);
    expect(text(r)).toMatch(/That is the Word letter/);
    add(k, { type: "fileOpened", path: PRICES_PDF, name: "Kent Bakery price list 2027.pdf", app: "edge" });
    expectPass(judge("m8-pdf-view", k));
  });
  it("emailing the fresh PDF passes", () => {
    const k = pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Kent Bakery price list 2027");
    expectPass(mailed(k, [PRICES_PDF]));
  });
  it("emailing the .docx is refused", () => {
    const k = pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Kent Bakery price list 2027");
    expectFail(mailed(k, [PRICES]), /sent the Word file/, /\.pdf/);
  });
  it("emailing the PDF made before the fix is refused", () => {
    const k = priceFixed(start("m8-pdf-fix"));
    expectFail(mailed(k, [PRICES_PDF]), /still says Janury/, /Make the PDF again/);
  });
});

/* ── 5. A form, a PDF, and HR's website ────────────────────────────── */

const field = (k: Kit, id: string, v: string) => {
  k.ctl.word.setControl(wid(k), id, v);
  return k;
};
const detailsDone = (k: Kit) => field(field(field(k, "name", "Jordan Miles"), "job", "Office Administrator"), "team", "Office");
const holidayDone = (k: Kit) => field(field(field(field(field(k, "start", "21/12/2026"), "end", "23/12/2026"), "days", "3"), "approver", "Daniel Okafor"), "agreed", "1");
const upload = (k: Kit, path: string) => {
  const id = k.ctl.edge.open(HR_HOLIDAY);
  const e = k.get().apps[id] as { tabs: { id: string }[]; active: number };
  k.ctl.edge.chooseFile(id);
  k.ctl.edge.fileChosen(id, e.tabs[e.active].id, findByPath(k.get().fs, path)!.id);
  k.ctl.edge.submit(id);
  return k;
};

describe("Lesson 5: a form, a PDF, and HR's website", () => {
  it("your details from Emma's email pass; a wrong team or an empty box is refused", () => {
    const k = start("m8-form-details");
    expectPending(judge("m8-form-details", k));
    expectFail(judge("m8-form-details", field(start("m8-form-details"), "job", "Office Administrator")), /Your name is still empty/);
    expectPass(judge("m8-form-details", detailsDone(k)));
    expectFail(judge("m8-form-details", field(detailsDone(start("m8-form-details")), "team", "Warehouse")), /Team says "Warehouse"/, /Office/);
    expectFail(judge("m8-form-details", field(detailsDone(start("m8-form-details")), "job", "Admin")), /Job title says "Admin"/);
  });
  it("the holiday from Daniel's email passes; a wrong date, a wrong count or no tick is refused", () => {
    expectPass(judge("m8-form-holiday", holidayDone(detailsDone(start("m8-form-details")))));
    expectPass(judge("m8-form-holiday", field(holidayDone(detailsDone(start("m8-form-details"))), "days", "3 days")));
    expectFail(judge("m8-form-holiday", field(holidayDone(detailsDone(start("m8-form-details"))), "end", "24/12/2026")), /Last day off/, /Wednesday 23 December/);
    expectFail(judge("m8-form-holiday", field(holidayDone(detailsDone(start("m8-form-details"))), "days", "4")), /3 working days/);
    expectFail(judge("m8-form-holiday", field(holidayDone(detailsDone(start("m8-form-details"))), "agreed", "0")), /Tick the box/);
  });
  it("the finished form as a PDF in Documents passes; the wrong place, or a PDF of a half-done form, is refused", () => {
    expectPass(judge("m8-form-pdf", pdfTo(holidayDone(detailsDone(start("m8-form-details"))), "Documents", "Holiday request Jordan Miles")));
    expectFail(judge("m8-form-pdf", pdfTo(holidayDone(detailsDone(start("m8-form-details"))), "Downloads", "Holiday request Jordan Miles")), /went to Downloads/);
    expectFail(judge("m8-form-pdf", pdfTo(detailsDone(start("m8-form-details")), "Documents", "Holiday request Jordan Miles")), /made before the form was finished/);
  });
  it("saving a Word copy instead of a PDF waits, and says so", () => {
    const k = saveAs(holidayDone(detailsDone(start("m8-form-details"))), "Documents", "Holiday request Jordan Miles");
    const r = judge("m8-form-pdf", k);
    expectPending(r);
    expect(text(r)).toMatch(/takes a PDF/);
  });
  it("uploading the PDF passes", () => {
    const k = upload(pdfTo(holidayDone(detailsDone(start("m8-form-details"))), "Documents", "Holiday request Jordan Miles"), FORM_PDF);
    expectPass(judge("m8-form-upload", k));
  });
  it("uploading the Word file is refused", () => {
    const k = upload(pdfTo(holidayDone(detailsDone(start("m8-form-details"))), "Documents", "Holiday request Jordan Miles"), FORM);
    expectFail(judge("m8-form-upload", k), /uploaded the Word form/, /Upload another/);
  });
});

/* ── Hold-open rollout 21 Dec: a wrong email to Imran is kept back, not sent ── */

describe("Lesson 4: Send keeps a wrong email to Imran back, draft open", () => {
  const draft = (files: string[], x: Partial<SendPreview> = {}): SendPreview => {
    const own = "Dear Mr Ahmed, Please find attached your price list for 2027. Kind regards, Jordan Miles";
    return { id: "d9", mode: "new", to: [ADDR.imran], cc: [], bcc: [], subject: "Your prices for 2027", body: own, ownBody: own, attachments: files.map((p) => p.split("/").pop()!), files: files.map((p) => ({ name: p.split("/").pop()!, path: p, kind: "copy" as const })), ...x };
  };
  const hold = (k: Kit, d: SendPreview) => step("m8-pdf-mail").holdSend!(ctxOf(k), d);
  const fresh = () => pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Kent Bakery price list 2027");

  it("the email step holds", () => {
    expect(step("m8-pdf-mail").holdSend).toBeTypeOf("function");
  });
  it("the Word file, or the Word file as well, is kept back, saying to take it off", () => {
    expect(hold(fresh(), draft([PRICES]))).toBe("Not sent yet. That is the Word file (.docx). Imran could change it by mistake, and it may look different on his computer: a customer gets the PDF. Take it off (the small x on it), then attach Kent Bakery price list 2027.pdf, from Documents > Letters, and press Send.");
    expect(hold(fresh(), draft([PRICES_PDF, PRICES]))).toBe("Not sent yet. The Word file is on it too. Take the .docx off (the small x on it), so the PDF goes on its own: a customer never needs the .docx. Then press Send.");
  });
  it("the PDF made before the fix is kept back", () => {
    expect(hold(priceFixed(start("m8-pdf-fix")), draft([PRICES_PDF]))).toMatch(/^Not sent yet\. The PDF on this email still says Janury.*attach the new one and press Send\.$/);
  });
  it("an obviously wrong email is held too: nothing attached, no subject, a reply to Daniel", () => {
    expect(hold(fresh(), draft([]))).toBe("Not sent yet. Nothing is attached yet. Attach Kent Bakery price list 2027, from Documents > Letters, then press Send.");
    expect(hold(fresh(), draft([PRICES_PDF], { subject: "" }))).toMatch(/^Not sent yet\. There is no subject/);
    expect(hold(fresh(), draft([PRICES_PDF], { mode: "reply", inReplyTo: "m8-daniel-prices" }))).toMatch(/^Not sent yet\..*Press Discard on this one first\.$/);
  });
  it("the fresh PDF goes at once", () => {
    expect(hold(fresh(), draft([PRICES_PDF]))).toBeNull();
  });
  it("while a draft is held the step says why; a wrong email that really went keeps the old wording", () => {
    const k = fresh();
    const why = hold(k, draft([PRICES]))!;
    add(k, { type: "sendHeld", draftId: "d9", reason: why });
    expectFail(judge("m8-pdf-mail", k), /^Not sent yet\./);
    expectFail(mailed(fresh(), [PRICES]), /^That sent the Word file/);
  });
});

describe("Lesson 4 in the practice Outlook: a wrong email is not sent", () => {
  function play(k: Kit) {
    const s = step("m8-pdf-mail");
    k.ctl.mail.holdSend((d) => s.holdSend!(ctxOf(k), d));
    const w = k.ctl.mail.mainId() ?? k.ctl.mail.open();
    k.ctl.mail.compose(w, "new");
    k.ctl.mail.addRecipient(w, "to", k.get().mail.contacts.find((c) => c.address === ADDR.imran)!, "suggestion");
    k.ctl.mail.updateCompose(w, { subject: "Your prices for 2027" });
    k.ctl.mail.typeBody(w, "Dear Mr Ahmed, Please find attached your price list for 2027. Kind regards, Jordan Miles");
    const compose = () => (k.get().apps[w] as { compose: { id: string; held?: boolean; attachments: { id: string; name: string }[] } | null }).compose;
    const attach = (path: string) => k.ctl.mail.attachNode(w, findByPath(k.get().fs, path)!.id);
    const sends = () => k.log.filter((e) => e.type === "mailSent").length;
    const drafts = () => k.get().mail.messages.filter((m) => m.folder === "drafts");
    const sent = () => k.get().mail.messages.filter((m) => m.folder === "sent" && m.subject === "Your prices for 2027");
    return { k, s, w, compose, attach, sends, drafts, sent };
  }

  it("the Word file is held, draft open, nothing in Sent Items; swapped for the PDF it goes and passes", () => {
    const p = play(pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Kent Bakery price list 2027"));
    p.attach(PRICES);
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.sent()).toHaveLength(0);
    expect(p.compose()?.held).toBe(true);
    expect(p.drafts()).toHaveLength(1);
    p.k.ctl.mail.removeAttachment(p.w, p.compose()!.attachments[0].id);
    p.attach(PRICES_PDF);
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expectPass(judge("m8-pdf-mail", p.k));
    expect(p.sent()).toHaveLength(1);
    expect(p.drafts()).toHaveLength(0);
  });
  it("the old PDF stays held until a fresh one is attached, even once the fresh PDF is made", () => {
    const p = play(priceFixed(start("m8-pdf-fix")));
    p.attach(PRICES_PDF);
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    pdfTo(p.k, "Documents/Letters", "Kent Bakery price list 2027");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.k.log.filter((e) => e.type === "sendHeld").pop()?.reason).toMatch(/still says Janury/);
    p.k.ctl.mail.removeAttachment(p.w, p.compose()!.attachments[0].id);
    p.attach(PRICES_PDF);
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expectPass(judge("m8-pdf-mail", p.k));
  });
  it("Put back, and Do it for me, clear a held email: no spare copy in Drafts", () => {
    const p = play(pdfTo(priceFixed(start("m8-pdf-fix")), "Documents/Letters", "Kent Bakery price list 2027"));
    p.attach(PRICES);
    p.k.ctl.mail.send(p.w);
    p.k.ctl.mail.dropHeld();
    expect(p.compose()).toBeNull();
    expect(p.drafts()).toHaveLength(0);
    expect(p.sent()).toHaveLength(0);
  });
});
