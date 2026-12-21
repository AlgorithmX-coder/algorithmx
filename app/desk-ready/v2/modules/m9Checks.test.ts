import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { OrderStep, SimStep } from "../shell/types";
import { EDGE_ACTIONS } from "../win11/edge/perform";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { TEAMS_ACTIONS } from "../win11/teams/perform";
import { SHARE_ACTIONS } from "../win11/sharePerform";
import { findByPath } from "../win11/fs";
import { sharingOf } from "../win11/cloud";
import type { OutlookState } from "../win11/types";
import type { CloudAccess } from "../win11/outlook/mail";
import { M9_DO, M9_SIM_STEPS, KENT_NAME, LETTER_NAME, PO_NAME, PRIYA_ASK, RITA_ASK, TOMR_ASK, TOM_ASK } from "./m9Steps";
import { DELIV, DN_FILE, HARLOW_LETTER, HARLOW_PDF, HOURS, LETTERS, LIB_DELIV, LIB_GENERAL, LIB_STOCK, NOTES, OD_DRAFTS, PRICE_LIST, R25A, R25B, R26, R26COPY, REFUND_DOCX, REFUND_PDF, REPORT_1203, ROTA, ROUTE, STOCK_LIVE, STOCK_LOCAL, TO_FILE, WHO, Y2025, Y2026, nameReason } from "./m9Checks";
import { NOW, kit, type Kit } from "./xlTestKit";

/* Module 9's strict checks, run against the REAL practice computer
 * (headless): every careless attempt the brief lists is refused with a
 * kind, specific reason; the right work passes. */

const step = (id: string) => M9_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M9_DO) {
    const i = d.steps.findIndex((s) => s.id === id);
    if (i < 0) continue;
    for (let j = i; j >= 0; j--) {
      const s = d.steps[j] as SimStep;
      if (s.kind === "sim" && s.seed) return s.seed;
    }
  }
  throw new Error(id);
}
const start = (id: string) => kit(seedFor(id));
const ctxOf = (k: Kit): StepCtx => ({ ...k.ctx(), now: NOW });
const judge = (id: string, k: Kit): CheckResult => step(id).check(ctxOf(k));
const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectPending = (r: CheckResult) => expect(r.status, text(r)).toBe("pending");
const add = (k: Kit, e: Record<string, unknown>) => k.log.push({ ...e, t: k.log.length + 1000 } as unknown as SimEvent);

/* File Explorer, as a learner drives it */
const id = (k: Kit, path: string) => {
  const n = findByPath(k.get().fs, path);
  if (!n) throw new Error(`No ${path}`);
  return n.id;
};
const ex = (k: Kit) => {
  let w = k.get().wm.wins.find((x) => x.app === "explorer");
  if (!w) {
    k.ctl.openExplorer();
    w = k.get().wm.wins.find((x) => x.app === "explorer")!;
  }
  return w.id;
};
const folder = (k: Kit, inPath: string, name: string) => k.ctl.newFolder({ win: ex(k) }, id(k, inPath), name);
const drag = (k: Kit, path: string, to: string, copy = false) => k.ctl.dropFiles([id(k, path)], id(k, to), copy);
const cutPaste = (k: Kit, path: string, to: string, mode: "cut" | "copy" = "cut") => {
  k.ctl.copyFiles([id(k, path)], mode, "explorer");
  k.ctl.pasteFiles(id(k, to), "explorer");
};
const rename = (k: Kit, path: string, to: string) => k.ctl.commitRename(id(k, path), to);

describe("Module 9 steps are well formed", () => {
  it("every step has hints, a Show me target and a Do it for me the practice computer knows", () => {
    const desk = ["newFolder", "move", "delete", "rename", "navigate", "dragItem", "sortBy", "searchFor", "explorerShare"];
    const known = new Set([...EDGE_ACTIONS, ...EXCEL_ACTIONS, ...MAIL_ACTIONS, ...TEAMS_ACTIONS, ...SHARE_ACTIONS, ...desk]);
    for (const s of M9_SIM_STEPS) {
      expect(s.hints.length, s.id).toBeGreaterThanOrEqual(2);
      expect(s.showMe, s.id).toBeTruthy();
      expect(s.perform.length, s.id).toBeGreaterThan(0);
      for (const p of s.perform) expect(known.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("each lesson's first step lays out its own files", () => {
    for (const d of M9_DO) expect((d.steps[0] as SimStep).seed?.needs, d.format).toBeTruthy();
  });
  it("no lesson's copy has an em-dash", () => {
    expect(JSON.stringify(M9_DO)).not.toMatch(/—/);
  });
});

/* ── 1. Folders that make sense ────────────────────────────────────── */

describe("Lesson 1: folders that make sense", () => {
  it("a 2025 folder inside Deliveries passes", () => {
    const k = start("m9-fold-new");
    expectPending(judge("m9-fold-new", k));
    folder(k, DELIV, "2025");
    expectPass(judge("m9-fold-new", k));
  });
  it("a 2025 folder in the wrong place, or a wordy name, is refused", () => {
    const k = start("m9-fold-new");
    folder(k, "Documents", "2025");
    expectFail(judge("m9-fold-new", k), /inside Deliveries/);
    const k2 = start("m9-fold-new");
    folder(k2, DELIV, "Deliveries 2025");
    expectFail(judge("m9-fold-new", k2), /just 2025/);
    const k3 = start("m9-fold-new");
    folder(k3, DELIV, "Old stuff");
    expectFail(judge("m9-fold-new", k3), /call it 2025/);
  });

  const with2025 = () => {
    const k = start("m9-fold-drag");
    folder(k, DELIV, "2025");
    k.log.length = 0;
    return k;
  };
  it("dragging both reports onto 2025 passes; one is not yet enough", () => {
    const k = with2025();
    drag(k, `${DELIV}/${R25A}`, Y2025);
    const r = judge("m9-fold-drag", k);
    expectPending(r);
    expect(text(r)).toMatch(R25B);
    drag(k, `${DELIV}/${R25B}`, Y2025);
    expectPass(judge("m9-fold-drag", k));
  });
  it("a Ctrl-drag copy, this year's report, or cut and paste instead of dragging is refused", () => {
    const k = with2025();
    drag(k, `${DELIV}/${R25A}`, Y2025, true);
    expectFail(judge("m9-fold-drag", k), /copy/, /without Ctrl/);
    const k2 = with2025();
    drag(k2, `${DELIV}/${R26}`, Y2025);
    expectFail(judge("m9-fold-drag", k2), /this year/);
    const k3 = with2025();
    cutPaste(k3, `${DELIV}/${R25A}`, Y2025);
    cutPaste(k3, `${DELIV}/${R25B}`, Y2025);
    expectFail(judge("m9-fold-drag", k3), /practises dragging/);
  });

  it("cutting the letter and pasting it into Letters passes", () => {
    const k = start("m9-fold-cut");
    k.ctl.copyFiles([id(k, `${DELIV}/${HARLOW_LETTER}`)], "cut", "explorer");
    expect(text(judge("m9-fold-cut", k))).toMatch(/Ctrl\+V/);
    k.ctl.pasteFiles(id(k, LETTERS), "explorer");
    expectPass(judge("m9-fold-cut", k));
  });
  it("a copy left behind, a drag, or the wrong folder is refused", () => {
    const k = start("m9-fold-cut");
    cutPaste(k, `${DELIV}/${HARLOW_LETTER}`, LETTERS, "copy");
    expectFail(judge("m9-fold-cut", k), /still in Deliveries/);
    const k2 = start("m9-fold-cut");
    drag(k2, `${DELIV}/${HARLOW_LETTER}`, LETTERS);
    expectFail(judge("m9-fold-cut", k2), /Cut and Paste/);
    const k3 = start("m9-fold-cut");
    cutPaste(k3, `${DELIV}/${HARLOW_LETTER}`, Y2026);
    expectFail(judge("m9-fold-cut", k3), /Deliveries > 2026/, /Letters/);
  });

  it("newest first passes; oldest first is refused; Name is not yet it", () => {
    const k = start("m9-fold-sort");
    const w = ex(k);
    k.ctl.setSort(w, "name");
    expectPending(judge("m9-fold-sort", k));
    k.ctl.setSort(w, "modified");
    expectPass(judge("m9-fold-sort", k));
    k.ctl.setSort(w, "modified");
    expectFail(judge("m9-fold-sort", k), /oldest is at the top/);
  });

  it("searching 77812 and opening the delivery note passes; opening it by browsing is refused", () => {
    const k = start("m9-fold-search");
    const w = ex(k);
    k.ctl.search(w, "77812");
    k.ctl.openItem(id(k, `${Y2026}/${DN_FILE}`), w);
    expectPass(judge("m9-fold-search", k));
    const k2 = start("m9-fold-search");
    k2.ctl.openItem(id(k2, `${Y2026}/${DN_FILE}`), ex(k2));
    expectFail(judge("m9-fold-search", k2), /practises search/);
    const k3 = start("m9-fold-search");
    k3.ctl.search(ex(k3), "778");
    k3.ctl.openItem(id(k3, `${Y2026}/Delivery note DN-77805.pdf`), ex(k3));
    expectFail(judge("m9-fold-search", k3), /DN-77812/);
  });
  it("search does not mind capitals, and says so", () => {
    const k = start("m9-fold-search");
    k.ctl.search(ex(k), "dn-77812");
    k.ctl.openItem(id(k, `${Y2026}/${DN_FILE}`), ex(k));
    const r = judge("m9-fold-search", k);
    expectPass(r);
    expect(text(r)).toMatch(/capitals/);
  });

  it("deleting the (1) copy passes; deleting the original is refused", () => {
    const k = start("m9-fold-dup");
    k.ctl.deleteItems([id(k, `${DELIV}/${R26COPY}`)]);
    expectPass(judge("m9-fold-dup", k));
    const k2 = start("m9-fold-dup");
    k2.ctl.deleteItems([id(k2, `${DELIV}/${R26}`)]);
    expectFail(judge("m9-fold-dup", k2), /deleted the original/);
    const k3 = start("m9-fold-dup");
    rename(k3, `${DELIV}/${R26COPY}`, "2026-11-27 Delivery report spare.xlsx");
    expectFail(judge("m9-fold-dup", k3), /still two/);
  });
});

/* ── 2. File names you can find again ──────────────────────────────── */

describe("Lesson 2: the house name", () => {
  it("names the reason for every slip", () => {
    const n = (s: string) => nameReason(s, PO_NAME) ?? "";
    expect(nameReason(PO_NAME.want, PO_NAME)).toBeNull();
    expect(n("Purchase order PO 3312.pdf")).toMatch(/Start the name with the date/);
    expect(n("12-02-2026 Purchase order PO 3312.pdf")).toMatch(/month first, the American way/);
    expect(n("02-12-2026 Purchase order PO 3312.pdf")).toMatch(/day first/);
    expect(n("2026-02-12 Purchase order PO 3312.pdf")).toMatch(/day before the month/);
    expect(n("2026-12-04 Purchase order PO 3312.pdf")).toMatch(/not the date on the purchase order/);
    expect(n("2026_12_02 Purchase order PO 3312.pdf")).toMatch(/dashes/);
    expect(n("2026-12-2 Purchase order PO 3312.pdf")).toMatch(/Two digits/);
    expect(n("2 December 2026 Purchase order PO 3312.pdf")).toMatch(/in numbers, year first/);
    expect(n("2026-12-02 Purchase order PO 3312 FINAL.pdf")).toMatch(/Leave out "FINAL"/);
    expect(n("2026-12-02 Order.pdf")).toMatch(/leaves out/);
    expect(n("2026-12-02 purchase order PO 3312.pdf")).toMatch(/capital/);
    expect(n("2026-12-02Purchase order PO 3312.pdf")).toMatch(/one space/);
    expect(n("2026-12-02 Purchase order PO 3312.docx")).toMatch(/\.pdf/);
    expect(nameReason("2026-11-30 Kent Bakery order v2.xlsx", KENT_NAME)).toMatch(/v2/);
    expect(nameReason("Letter to Bright Cafe 2026-11-28.docx", LETTER_NAME)).toMatch(/not at the start/);
  });

  it("F2 to the house name passes; the right name without F2 is refused", () => {
    const k = start("m9-name-f2");
    add(k, { type: "keyPressed", key: "F2", combo: "F2", via: "keyboard" });
    rename(k, `${TO_FILE}/scan002.pdf`, PO_NAME.want);
    expectPass(judge("m9-name-f2", k));
    const k2 = start("m9-name-f2");
    rename(k2, `${TO_FILE}/scan002.pdf`, PO_NAME.want);
    expectFail(judge("m9-name-f2", k2), /practises F2/);
  });
  it("a US-order date or a vague name is refused, even by F2", () => {
    const k = start("m9-name-f2");
    add(k, { type: "keyPressed", key: "F2", combo: "F2", via: "keyboard" });
    rename(k, `${TO_FILE}/scan002.pdf`, "12-02-2026 Purchase order PO 3312.pdf");
    expectFail(judge("m9-name-f2", k), /American/);
    const k2 = start("m9-name-f2");
    rename(k2, `${TO_FILE}/scan002.pdf`, "Purchase order.pdf");
    expectFail(judge("m9-name-f2", k2), /Start the name with the date/);
  });
  it("the right-click Rename passes; F2 when the menu was asked for is refused", () => {
    const k = start("m9-name-menu");
    add(k, { type: "menuChosen", menu: "explorer.item", item: "rename" });
    rename(k, `${TO_FILE}/Kent order FINAL v2.xlsx`, KENT_NAME.want);
    expectPass(judge("m9-name-menu", k));
    const k2 = start("m9-name-menu");
    add(k2, { type: "keyPressed", key: "F2", combo: "F2", via: "keyboard" });
    rename(k2, `${TO_FILE}/Kent order FINAL v2.xlsx`, KENT_NAME.want);
    expectFail(judge("m9-name-menu", k2), /right-click menu/);
  });
  it("the letter takes the date it is dated, not today's", () => {
    const k = start("m9-name-any");
    rename(k, `${TO_FILE}/Document1.docx`, "2026-12-04 Letter to Bright Cafe.docx");
    expectFail(judge("m9-name-any", k), /dated 28 November 2026/);
    const k2 = start("m9-name-any");
    rename(k2, `${TO_FILE}/Document1.docx`, LETTER_NAME.want);
    expectPass(judge("m9-name-any", k2));
  });
  it("the A to Z order step", () => {
    const o = M9_DO[1].steps.find((s) => s.id === "m9-name-order") as OrderStep;
    expect(o.check(o.items).status).toBe("pass");
    const wrong = [o.items[1], o.items[0], ...o.items.slice(2)];
    expect(o.check(wrong).status).toBe("fail");
  });
});

/* ── 3. OneDrive, SharePoint and Teams ─────────────────────────────── */

describe("Lesson 3: the right place", () => {
  it("the report into the team's library passes", () => {
    const k = start("m9-place-up");
    cutPaste(k, `${DELIV}/${REPORT_1203}`, LIB_DELIV);
    expectPass(judge("m9-place-up", k));
  });
  it("into OneDrive, a copy left behind, or another folder on this PC is refused", () => {
    const k = start("m9-place-up");
    cutPaste(k, `${DELIV}/${REPORT_1203}`, OD_DRAFTS);
    expectFail(judge("m9-place-up", k), /OneDrive is yours alone/);
    const k2 = start("m9-place-up");
    cutPaste(k2, `${DELIV}/${REPORT_1203}`, LIB_DELIV, "copy");
    expectFail(judge("m9-place-up", k2), /that is a copy/);
    const k3 = start("m9-place-up");
    cutPaste(k3, `${DELIV}/${REPORT_1203}`, "Documents/Stock");
    expectFail(judge("m9-place-up", k3), /only on this PC/);
  });
  it("own notes into OneDrive passes; another team folder is refused", () => {
    const k = start("m9-place-down");
    cutPaste(k, `${LIB_STOCK}/${NOTES}`, OD_DRAFTS);
    expectPass(judge("m9-place-down", k));
    const k2 = start("m9-place-down");
    cutPaste(k2, `${LIB_STOCK}/${NOTES}`, LIB_GENERAL);
    expectFail(judge("m9-place-down", k2), /still on the team site/);
  });

  it("240 typed into the team's live sheet and saved passes", () => {
    const k = start("m9-place-teams");
    k.openFile(STOCK_LIVE).type("C4", "240");
    expect(text(judge("m9-place-teams", k))).toMatch(/Ctrl\+S/);
    k.save();
    expectPass(judge("m9-place-teams", k));
  });
  it("editing the local copy, or the wrong cell, is refused", () => {
    const k = start("m9-place-teams");
    k.openFile(STOCK_LOCAL).type("C4", "240").save();
    expectFail(judge("m9-place-teams", k), /copy of Stock December.xlsx on this PC/);
    const k2 = start("m9-place-teams");
    k2.openFile(STOCK_LIVE).type("D4", "240");
    expectFail(judge("m9-place-teams", k2), /went into D4/);
    const k3 = start("m9-place-teams");
    k3.openFile(STOCK_LIVE).type("C4", "204");
    expectFail(judge("m9-place-teams", k3), /says 204/);
  });

  it("restoring yesterday's price list passes; the November one is refused", () => {
    const k = start("m9-place-version");
    expectPending(judge("m9-place-version", k));
    k.ctl.cloud.openVersions(id(k, PRICE_LIST), "edge");
    expect(text(judge("m9-place-version", k))).toMatch(/16:05/);
    k.ctl.cloud.restoreVersion(2);
    expectPass(judge("m9-place-version", k));
    const k2 = start("m9-place-version");
    k2.ctl.cloud.openVersions(id(k2, PRICE_LIST), "edge");
    k2.ctl.cloud.restoreVersion(1);
    expectFail(judge("m9-place-version", k2), /version 1\.0/, /£13\.90/);
  });
});

/* ── 4. A link or a copy ───────────────────────────────────────────── */

const ol = (k: Kit, w: string) => k.get().apps[w] as OutlookState;
function replyTo(k: Kit, msgId: string) {
  const w = k.ctl.mail.open();
  k.ctl.mail.openMessage(w, msgId);
  k.ctl.mail.compose(w, "reply", msgId);
  return w;
}
const lastAtt = (k: Kit, w: string) => ol(k, w).compose!.attachments.slice(-1)[0].id;
function sendWith(k: Kit, msgId: string, path: string, how: "link" | "copy" | "browse", access?: CloudAccess) {
  const w = replyTo(k, msgId);
  if (how === "browse") k.ctl.mail.attachNode(w, id(k, path));
  else {
    k.ctl.mail.attachCloud(w, id(k, path));
    if (how === "copy") k.ctl.mail.attachAsCopy(w, lastAtt(k, w));
    else if (access) k.ctl.mail.setCloudAccess(w, lastAtt(k, w), access);
  }
  k.ctl.mail.typeBody(w, "Here you are.");
  k.ctl.mail.send(w);
}

describe("Lesson 4: a link or a copy", () => {
  it("Priya: a link she can edit passes", () => {
    const k = start("m9-send-priya");
    sendWith(k, PRIYA_ASK.id, STOCK_LIVE, "link", "recipientsEdit");
    expectPass(judge("m9-send-priya", k));
  });
  it("Priya: a copy, an org-wide edit link, or the stale copy on this PC is refused", () => {
    const k = start("m9-send-priya");
    sendWith(k, PRIYA_ASK.id, STOCK_LIVE, "copy");
    expectFail(judge("m9-send-priya", k), /attached a copy/);
    const k2 = start("m9-send-priya");
    sendWith(k2, PRIYA_ASK.id, STOCK_LIVE, "link");
    expectFail(judge("m9-send-priya", k2), /Anyone in my organisation can edit/);
    const k3 = start("m9-send-priya");
    sendWith(k3, PRIYA_ASK.id, STOCK_LOCAL, "browse");
    expectFail(judge("m9-send-priya", k3), /old copy/);
  });
  it("sending the link for recipients gives Priya, and only Priya, edit on the file", () => {
    const k = start("m9-send-priya");
    sendWith(k, PRIYA_ASK.id, STOCK_LIVE, "link", "recipientsEdit");
    const sh = sharingOf(findByPath(k.get().fs, STOCK_LIVE));
    expect(sh.people.map((g) => [g.address, g.role])).toEqual([[WHO.priya, "edit"]]);
  });
  it("Tom Hale outside: a copy passes; a link he cannot open is refused", () => {
    const k = start("m9-send-tom");
    sendWith(k, TOM_ASK.id, HARLOW_PDF, "copy");
    expectPass(judge("m9-send-tom", k));
    const k2 = start("m9-send-tom");
    sendWith(k2, TOM_ASK.id, HARLOW_PDF, "link", "recipientsView");
    expectFail(judge("m9-send-tom", k2), /outside Northfield/);
    const k3 = start("m9-send-tom");
    sendWith(k3, TOM_ASK.id, STOCK_LIVE, "copy");
    expectFail(judge("m9-send-tom", k3), /every supplier/);
  });
  it("Tom Reid: a view link passes; edit or a copy is refused", () => {
    const k = start("m9-send-tomr");
    sendWith(k, TOMR_ASK.id, ROUTE, "link", "recipientsView");
    expectPass(judge("m9-send-tomr", k));
    const k2 = start("m9-send-tomr");
    sendWith(k2, TOMR_ASK.id, ROUTE, "link", "recipientsEdit");
    expectFail(judge("m9-send-tomr", k2), /only needs to look/);
    const k3 = start("m9-send-tomr");
    sendWith(k3, TOMR_ASK.id, ROUTE, "copy");
    expectFail(judge("m9-send-tomr", k3), /would not change/);
  });
  it("Rita: the PDF as a copy passes; the Word draft is refused", () => {
    const k = start("m9-send-rita");
    sendWith(k, RITA_ASK.id, REFUND_PDF, "browse");
    expectPass(judge("m9-send-rita", k));
    const k2 = start("m9-send-rita");
    sendWith(k2, RITA_ASK.id, REFUND_DOCX, "link");
    expectFail(judge("m9-send-rita", k2), /Word draft/);
  });
});

/* ── 5. Who can see it ─────────────────────────────────────────────── */

const share = (k: Kit, path: string) => k.ctl.cloud.openShare(id(k, path), "explorer");
function shareWith(k: Kit, path: string, who: string[], role: "edit" | "view") {
  share(k, path);
  for (const a of who) k.ctl.cloud.pickPerson(a);
  k.ctl.cloud.setRole(role);
  k.ctl.cloud.send();
}

describe("Lesson 5: who can see it", () => {
  it("the rota: Emma and Tom Reid, Can view, passes", () => {
    const k = start("m9-share-rota");
    shareWith(k, ROTA, [WHO.emma, WHO.tomReid], "view");
    expectPass(judge("m9-share-rota", k));
  });
  it("the rota: the wrong Tom, edit, or a link for the whole company is refused", () => {
    const k = start("m9-share-rota");
    shareWith(k, ROTA, [WHO.emma, WHO.tomHale], "view");
    expectFail(judge("m9-share-rota", k), /Tom Hale at Harlow Packaging/);
    const k2 = start("m9-share-rota");
    shareWith(k2, ROTA, [WHO.emma, WHO.tomReid], "edit");
    expectFail(judge("m9-share-rota", k2), /Can view/);
    const k3 = start("m9-share-rota");
    share(k3, ROTA);
    k3.ctl.cloud.copyLink();
    expectFail(judge("m9-share-rota", k3), /anyone at Northfield/);
  });
  it("the rota: only Emma so far is not wrong, just not finished", () => {
    const k = start("m9-share-rota");
    shareWith(k, ROTA, [WHO.emma], "view");
    const r = judge("m9-share-rota", k);
    expectPending(r);
    expect(text(r)).toMatch(/Tom Reid/);
  });

  const orgLink = (k: Kit) => sharingOf(findByPath(k.get().fs, HOURS)).links.find((l) => l.scope === "org")!.id;
  it("opening hours: the company link deleted and Sarah Patel added passes", () => {
    const k = start("m9-share-link");
    expectPending(judge("m9-share-link", k));
    share(k, HOURS);
    k.ctl.cloud.openAccess();
    k.ctl.cloud.deleteLink(orgLink(k));
    expect(text(judge("m9-share-link", k))).toMatch(/Sarah Patel/);
    k.ctl.cloud.back();
    k.ctl.cloud.pickPerson(WHO.sarahPatel);
    k.ctl.cloud.send();
    expectPass(judge("m9-share-link", k));
  });
  it("opening hours: the wrong Sarah, or the company link left in place, is refused", () => {
    const k = start("m9-share-link");
    share(k, HOURS);
    k.ctl.cloud.openAccess();
    k.ctl.cloud.deleteLink(orgLink(k));
    k.ctl.cloud.back();
    k.ctl.cloud.pickPerson(WHO.sarahPearce);
    k.ctl.cloud.send();
    expectFail(judge("m9-share-link", k), /Sarah Pearce at Pearce Catering/);
    const k2 = start("m9-share-link");
    shareWith(k2, HOURS, [WHO.sarahPatel], "edit");
    expectFail(judge("m9-share-link", k2), /anyone at Northfield change/);
  });

  it("the leaver: Kai removed, the rest kept, passes", () => {
    const k = start("m9-share-leaver");
    share(k, STOCK_LIVE);
    k.ctl.cloud.openAccess();
    k.ctl.cloud.removeAccess(WHO.kai);
    expectPass(judge("m9-share-leaver", k));
  });
  it("the leaver: Stop sharing, removing Priya, or a lower role for Kai is refused or nudged", () => {
    const k = start("m9-share-leaver");
    share(k, STOCK_LIVE);
    k.ctl.cloud.openAccess();
    k.ctl.cloud.stopSharing();
    expectFail(judge("m9-share-leaver", k), /Stop sharing took everyone off/);
    const k2 = start("m9-share-leaver");
    share(k2, STOCK_LIVE);
    k2.ctl.cloud.openAccess();
    k2.ctl.cloud.removeAccess(WHO.priya);
    k2.ctl.cloud.removeAccess(WHO.kai);
    expectFail(judge("m9-share-leaver", k2), /Priya Shah was taken off/);
    const k3 = start("m9-share-leaver");
    share(k3, STOCK_LIVE);
    k3.ctl.cloud.openAccess();
    k3.ctl.cloud.setGrantRole(WHO.kai, "view");
    const r = judge("m9-share-leaver", k3);
    expectPending(r);
    expect(text(r)).toMatch(/Remove access/);
  });
});

void [R25A, R25B, LIB_DELIV];

/* ── Hold-open rollout 21 Dec: a wrong file, or the wrong way, is kept back ── */

describe("Lesson 4: Send keeps a wrong email back, draft open", () => {
  const SENDS = ["m9-send-priya", "m9-send-tom", "m9-send-tomr", "m9-send-rita"];
  /** Answer the step's email with a file, Send held as the lesson holds it. */
  function play(stepId: string, msgId: string) {
    const k = start(stepId);
    const s = step(stepId);
    k.ctl.mail.holdSend((d) => s.holdSend!(ctxOf(k), d));
    const w = replyTo(k, msgId);
    k.ctl.mail.typeBody(w, "Here you are.");
    const compose = () => ol(k, w).compose;
    const attach = (path: string, how: "link" | "copy" | "browse", access?: CloudAccess) => {
      if (how === "browse") k.ctl.mail.attachNode(w, id(k, path));
      else {
        k.ctl.mail.attachCloud(w, id(k, path));
        if (how === "copy") k.ctl.mail.attachAsCopy(w, lastAtt(k, w));
        else if (access) k.ctl.mail.setCloudAccess(w, lastAtt(k, w), access);
      }
    };
    const off = () => k.ctl.mail.removeAttachment(w, compose()!.attachments[0].id);
    const send = () => k.ctl.mail.send(w);
    const sends = () => k.log.filter((e) => e.type === "mailSent").length;
    const reason = () => (k.log.filter((e) => e.type === "sendHeld").pop() as { reason?: string } | undefined)?.reason ?? "";
    const drafts = () => k.get().mail.messages.filter((m) => m.folder === "drafts");
    const sent = () => k.get().mail.messages.filter((m) => m.folder === "sent" && m.inReplyTo === msgId);
    return { k, s, w, compose, attach, off, send, sends, reason, drafts, sent, judge: () => step(stepId).check(ctxOf(k)) };
  }

  it("all four send steps hold", () => {
    for (const s of SENDS) expect(step(s).holdSend, s).toBeTypeOf("function");
  });
  it("Priya: an org-wide edit link is held (and shares nothing); set to Recipients can edit it goes and passes", () => {
    const p = play("m9-send-priya", PRIYA_ASK.id);
    p.attach(STOCK_LIVE, "link");
    p.send();
    expect(p.sends()).toBe(0);
    expect(p.reason()).toBe("Not sent yet. The link says Anyone in my organisation can edit: anyone at Northfield who got it could change the stock sheet. Priya is the one who needs it: open the chip's menu, Manage access, Recipients can edit.");
    expect(p.compose()?.held).toBe(true);
    expect(p.sent()).toHaveLength(0);
    expect(sharingOf(findByPath(p.k.get().fs, STOCK_LIVE)).people).toHaveLength(0);
    expect(sharingOf(findByPath(p.k.get().fs, STOCK_LIVE)).links).toHaveLength(0);
    expectFail(p.judge(), /^Not sent yet\./);
    p.k.ctl.mail.setCloudAccess(p.w, lastAtt(p.k, p.w), "recipientsEdit");
    p.send();
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expectPass(p.judge());
    expect(p.sent()).toHaveLength(1);
    expect(p.drafts()).toHaveLength(0);
    expect(sharingOf(findByPath(p.k.get().fs, STOCK_LIVE)).people.map((g) => [g.address, g.role])).toEqual([[WHO.priya, "edit"]]);
  });
  it("Priya: a copy, or the old copy on this PC, is held saying to take it off", () => {
    const p = play("m9-send-priya", PRIYA_ASK.id);
    p.attach(STOCK_LIVE, "copy");
    p.send();
    expect(p.reason()).toMatch(/^Not sent yet\. This is a copy\. .*Take it off \(the small x on it\), then attach/);
    p.off();
    p.attach(STOCK_LOCAL, "browse");
    p.send();
    expect(p.reason()).toMatch(/^Not sent yet\. That is the old copy .*take it off \(the small x on it\)/);
    p.send();
    expect(p.sends()).toBe(0);
  });
  it("Tom Hale: a link is held; made a copy it goes and passes", () => {
    const p = play("m9-send-tom", TOM_ASK.id);
    p.attach(HARLOW_PDF, "link", "recipientsView");
    p.send();
    expect(p.sends()).toBe(0);
    expect(p.reason()).toMatch(/^Not sent yet\. This is a link\. Tom works at Harlow Packaging/);
    p.k.ctl.mail.attachAsCopy(p.w, lastAtt(p.k, p.w));
    p.send();
    expect(p.sends()).toBe(1);
    expectPass(p.judge());
  });
  it("Tom Reid: an edit link is held; set to view it goes and passes", () => {
    const p = play("m9-send-tomr", TOMR_ASK.id);
    p.attach(ROUTE, "link", "recipientsEdit");
    p.send();
    expect(p.sends()).toBe(0);
    expect(p.reason()).toBe("Not sent yet. Recipients can edit lets Tom change the route, and he only needs to look. Choose Recipients can view.");
    p.k.ctl.mail.setCloudAccess(p.w, lastAtt(p.k, p.w), "recipientsView");
    p.send();
    expect(p.sends()).toBe(1);
    expectPass(p.judge());
  });
  it("Rita: the Word draft is held; swapped for the PDF it goes and passes", () => {
    const p = play("m9-send-rita", RITA_ASK.id);
    p.attach(REFUND_DOCX, "link");
    p.send();
    expect(p.sends()).toBe(0);
    expect(p.reason()).toMatch(/^Not sent yet\. That is the Word draft from your OneDrive\..*take it off \(the small x on it\)/);
    p.off();
    p.attach(REFUND_PDF, "browse");
    p.send();
    expect(p.sends()).toBe(1);
    expectPass(p.judge());
  });
  it("nothing attached, or a second file, is held on every step", () => {
    const asks: Record<string, string> = { "m9-send-priya": PRIYA_ASK.id, "m9-send-tom": TOM_ASK.id, "m9-send-tomr": TOMR_ASK.id, "m9-send-rita": RITA_ASK.id };
    for (const s of SENDS) {
      const p = play(s, asks[s]);
      p.send();
      expect(p.reason(), s).toMatch(/^Not sent yet\. Nothing is attached yet\./);
      expect(p.sends(), s).toBe(0);
    }
    const p = play("m9-send-rita", RITA_ASK.id);
    p.attach(REFUND_PDF, "browse");
    p.attach(REFUND_DOCX, "browse");
    p.send();
    expect(p.reason()).toMatch(/^Not sent yet\. Refund letter to Oak Street Deli\.docx is on it too\./);
  });
  it("the right email first time simply goes", () => {
    const p = play("m9-send-tomr", TOMR_ASK.id);
    p.attach(ROUTE, "link", "recipientsView");
    p.send();
    expect(p.k.log.some((e) => e.type === "sendHeld")).toBe(false);
    expect(p.sends()).toBe(1);
  });
  it("Put back, and Do it for me, clear a held email: no spare copy in Drafts", () => {
    const p = play("m9-send-priya", PRIYA_ASK.id);
    p.attach(STOCK_LIVE, "copy");
    p.send();
    expect(p.drafts()).toHaveLength(1);
    p.k.ctl.mail.dropHeld();
    expect(p.compose()).toBeNull();
    expect(p.drafts()).toHaveLength(0);
    expect(p.sent()).toHaveLength(0);
  });
  it("a wrong email that really went (no hold) keeps the old wording", () => {
    const k = start("m9-send-tom");
    sendWith(k, TOM_ASK.id, HARLOW_PDF, "link", "recipientsView");
    expectFail(judge("m9-send-tom", k), /^That sent a link/);
  });
});
