/* Module 8 Do-it checks: documents in the practice Word, a PDF looked at in
 * Edge, sent from Outlook and uploaded to Northfield's HR site. Pure
 * functions of the events since the step began, the document as Word has
 * it now (the open window, or the file on disk), the files and the mailbox.
 * Never the page.
 *
 * A heading must be a real heading (a style), never bold text made to look
 * like one; a list a real list, never typed numbers. A letter starts from
 * the template and leaves the template as it was. Someone's tracked changes
 * are judged one by one against what the source says. A PDF must be made
 * after the last fix, and the PDF (never the Word file) is what goes to a
 * customer or up to HR. */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import { practiceDay } from "../win11/outlook/cal";
import { findByPath, type SimFs } from "../win11/fs";
import { docOut, type DocOut, type ParaOut } from "../win11/word/doc";
import { readPdf } from "../win11/word/file";
import type { DocView } from "../win11/word/state";
import { docFromFile } from "../win11/word/wdController";
import { HR_HOLIDAY } from "../win11/edge/edgeController";
import type { SendPreview } from "../win11/types";
import { ADDR, asSent, composeStep, heldSay, sentReason, type ComposeSpec, type Sent } from "./m1Checks";
import { evs, of } from "./xlChecks";

/* ── small helpers ─────────────────────────────────────────────────── */

export const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();
const digits = (s: string) => s.replace(/\D/g, "");
const nice = (path: string) => path.split("/").slice(0, -1).join(" > ");
const fileName = (path: string) => path.split("/").pop() ?? path;
const quote = (s: string) => `"${s.trim().length > 60 ? `${s.trim().slice(0, 57)}...` : s.trim()}"`;

/** The document saved on disk at a path, read as Word reads it. */
export function diskDoc(fs: unknown, path: string): DocOut | null {
  if (!fs) return null;
  const n = findByPath(fs as SimFs, path);
  if (!n || n.kind !== "file") return null;
  return docOut(docFromFile(n.name, n.content));
}

/** The PDF on disk at a path: its document as it printed. */
export function diskPdf(fs: unknown, path: string): DocOut | null {
  if (!fs) return null;
  const n = findByPath(fs as SimFs, path);
  if (!n || n.kind !== "file") return null;
  const pdf = readPdf(n.content);
  return pdf ? docOut(pdf.doc) : null;
}

/** The document open in Word at a path (or the file on disk). */
const docAt = (ctx: StepCtx, path?: string): DocView | null => ctx.doc?.(path) ?? null;

/** A paragraph by what it says (ignoring case, spacing, and a typed "1." in front). */
const TYPED_MARK = /^\s*(\d+\s*[.)]|[•·*-])\s*/;
export function paraLike(paras: ParaOut[], text: string): ParaOut | undefined {
  const want = norm(text);
  return paras.find((p) => norm(p.text) === want) ?? paras.find((p) => norm(p.text.replace(TYPED_MARK, "")) === want) ?? paras.find((p) => norm(p.text).includes(want));
}

/* ── Lesson 1: headings, lists and a table ─────────────────────────── */

export const GOODS = "Documents/Deliveries/Goods-in procedure.docx";
export const GOODS_TITLE = "Goods-in procedure";
export const H1S = ["When a delivery arrives", "After the delivery", "Who to ask"];
export const ARRIVE = [
  "Check the driver has a delivery note for Northfield Supplies.",
  "Count every pallet against the delivery note.",
  "Write anything short or damaged on the delivery note, and sign it.",
  "Put the goods away in the bay on the delivery note.",
];
export const AFTER = ["Add the delivery to the morning delivery report in Excel.", "Tell Accounts about any shortage on the same day."];
export const WHO_TABLE = [
  ["Name", "Job", "Phone"],
  ["Sarah Patel", "Warehouse Supervisor", "01632 960 412"],
  ["Daniel Okafor", "Office Manager", "01632 960 400"],
];

const looksBold = (p: ParaOut) => p.style === "Normal" && (p.allBold || (p.size ?? 0) >= 13);

/** Why the first line is not a real Title, or null. "" when it is not done yet. */
export function titleReason(d: DocOut): string | null {
  const first = d.body[0];
  if (!first || norm(first.text) !== norm(GOODS_TITLE)) return `The first line should still say ${GOODS_TITLE}. Press Ctrl+Z until it does, then click in it and choose Title in Styles.`;
  if (first.style === "Title") return null;
  if (first.style.startsWith("Heading")) return `${GOODS_TITLE} is now ${first.style}. Headings are for the sections inside; the document's own name at the very top is the Title style. Click in it and choose Title in Styles, on the Home tab.`;
  return "";
}

/** Why the three section headings are not real Heading 1s, or null. "" when not finished. */
export function headingsReason(d: DocOut): string | null {
  let done = 0;
  for (const h of H1S) {
    const p = paraLike(d.body, h);
    if (!p) return `"${h}" is missing from the document. Press Ctrl+Z until it is back.`;
    if (p.style === "Heading 1") {
      done++;
      continue;
    }
    if (looksBold(p)) return `"${h}" is bold now, so it looks like a heading, but Word still sees an ordinary line of Normal text: it will not show in the Navigation pane, and a screen reader will not say it is a heading. Press Ctrl+Z to take the bold off, then click in the line and choose Heading 1 in Styles, on the Home tab.`;
    if (p.style !== "Normal") return `"${h}" is ${p.style}. All three sections are the same level, so all three are Heading 1: click in it and choose Heading 1 in Styles.`;
  }
  const stray = d.body.find((p, i) => i > 0 && p.style.startsWith("Heading") && !H1S.some((h) => norm(h) === norm(p.text)));
  if (stray) return `${quote(stray.text)} is now ${stray.style}, but it is not a section heading. Click in it and choose Normal in Styles.`;
  return done === H1S.length ? null : "";
}

/** Why the steps and the after-delivery lines are not real lists, or null. "" when not finished. */
export function listsReason(d: DocOut): string | null {
  for (const t of [...ARRIVE, ...AFTER]) {
    const p = paraLike(d.body, t);
    if (!p) return `${quote(t)} is missing. Press Ctrl+Z until it is back.`;
    const typed = TYPED_MARK.exec(p.text);
    if (typed) {
      const mark = typed[1].trim();
      return `${quote(p.text)} starts with "${mark}" typed by hand. Typed numbers and bullets are just characters: they do not renumber when a step is added or moved, and do not line up. Delete the "${mark}" you typed, then select the lines and press ${ARRIVE.includes(t) ? "Numbering" : "Bullets"} on the Home tab.`;
    }
  }
  const arrive = ARRIVE.map((t) => paraLike(d.body, t)!);
  const after = AFTER.map((t) => paraLike(d.body, t)!);
  if (arrive.some((p) => p.list === "bullet")) return "The four arrival steps have bullets. They happen in order, one after the other, so they are numbered: select all four and press Numbering on the Home tab.";
  if (after.some((p) => p.list === "number")) return "The two lines after the delivery are numbered, but they are not steps in order. Select them both and press Bullets on the Home tab.";
  for (const h of H1S) {
    const p = paraLike(d.body, h);
    if (p?.list) return `The heading "${h}" went into the list. Click in it and press ${p.list === "number" ? "Numbering" : "Bullets"} again to take it out.`;
  }
  const others = d.body.filter((p) => p.list && !arrive.includes(p) && !after.includes(p) && p.text.trim());
  if (others.length) return `${quote(others[0].text)} is in a list too, but it is not one of the steps. Click in it and press ${others[0].list === "number" ? "Numbering" : "Bullets"} to take it out.`;
  if (arrive.some((p) => p.level > 0) || after.some((p) => p.level > 0)) return "Some of the list is pushed in a level. Click in that line and press Decrease Indent (or Shift+Tab).";
  const ok = arrive.every((p) => p.list === "number") && after.every((p) => p.list === "bullet");
  return ok ? null : "";
}

const cellSame = (got: string, want: string) => (/\d{5}/.test(want) ? digits(got) === digits(want) : norm(got) === norm(want));

/** Why the Who to ask table is not right, or null. "" when there is none yet. */
export function tableReason(d: DocOut): string | null {
  const t = d.tables[d.tables.length - 1];
  if (!t) {
    if (/sarah patel.*(supervisor|412)/i.test(d.text.replace(/\n/g, " "))) return "The names are typed as lines of text, not in a table, so the columns will not line up. Press Ctrl+Z until they are gone, then click under Who to ask and choose Insert, Table, 3 by 3.";
    return "";
  }
  const order = d.paras.map((p) => p.id);
  const head = paraLike(d.body, "Who to ask");
  const firstCell = d.paras.find((p) => p.table === t.id);
  if (head && firstCell && order.indexOf(firstCell.id) < order.indexOf(head.id)) return "The table is above Who to ask. It belongs under that heading: press Ctrl+Z, click in the empty line under Who to ask, and insert it there.";
  const rows = t.rows;
  const used = rows.filter((r) => r.some((c) => c.trim()));
  if (used.length < rows.length) return `The table has ${rows.length} rows, ${rows.length - used.length} of them empty. Click in the empty row, then on Table Layout choose Delete, Delete Rows.`;
  const cols = rows[0]?.length ?? 0;
  if (cols !== 3) return cols > 3 ? `The table has ${cols} columns, one too many. Click in the empty one, then Table Layout, Delete, Delete Columns.` : "The table needs three columns: Name, Job and Phone.";
  if (rows.length < 3) return "The table needs three rows: the headings, Sarah and Daniel. Click in the last box and press Tab to add a row.";
  if (rows.length > 3) return "The table has a row more than it needs: just the headings, Sarah and Daniel.";
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      const got = rows[r][c] ?? "";
      const want = WHO_TABLE[r][c];
      if (!cellSame(got, want)) return got.trim() ? `Row ${r + 1}, column ${c + 1} says "${got.trim()}". It should say ${want}.` : `Row ${r + 1}, column ${c + 1} is empty. It should say ${want}.`;
    }
  return null;
}

/** The first real reason, else "" when something is not done yet, else null. */
const firstReal = (...rs: (string | null)[]) => rs.find((r) => r) ?? (rs.some((r) => r === "") ? "" : null);

/** The whole lesson, as saved: Title, three Heading 1s, two lists and the table. */
export function goodsReason(d: DocOut): string | null {
  return firstReal(titleReason(d), headingsReason(d), listsReason(d), tableReason(d));
}

export function titleStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, GOODS);
    if (!d) return pending("Open Goods-in procedure from Documents > Deliveries.");
    const r = titleReason(d);
    if (r) return fail(r);
    if (r === "") return pending();
    const extra = d.body.find((p, i) => i > 0 && p.style === "Title");
    if (extra) return fail(`${quote(extra.text)} is a Title too. A document has one Title, its name at the top: click in that line and choose Normal.`);
    return pass();
  };
}

export function headingsStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, GOODS);
    if (!d) return pending();
    const r = firstReal(titleReason(d), headingsReason(d));
    if (r) return fail(r);
    if (r === null) return pass();
    const done = H1S.filter((h) => paraLike(d.body, h)?.style === "Heading 1").length;
    return pending(done ? `${done} of the 3 headings done.` : undefined);
  };
}

export function listsStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, GOODS);
    if (!d) return pending();
    const r = firstReal(listsReason(d), headingsReason(d));
    if (r) return fail(r);
    return r === null ? pass() : pending();
  };
}

/** The table, judged once the document is saved (the save says "done"). */
export function tableSaveStep() {
  return (ctx: StepCtx): CheckResult => {
    const open = docAt(ctx, GOODS);
    if (open?.windowId) {
      const t = tableReason(open);
      if (t && /typed as lines/.test(t)) return fail(t);
    }
    const saves = of(ctx, "docSaved");
    if (!saves.length) return pending();
    const last = saves[saves.length - 1];
    if (last.path !== GOODS) return fail(`That saved a copy as ${last.name} in ${last.folder.split("/").join(" > ")}. Daniel's procedure is Goods-in procedure in Documents > Deliveries: go back to it and press Ctrl+S, so the one file has your changes.`);
    const disk = diskDoc(ctx.fs, GOODS);
    if (!disk) return pending();
    const r = goodsReason(disk);
    if (r === "") {
      const t = tableReason(disk);
      return t === "" ? pending("Saved. Now add the table under Who to ask, then save again.") : pending("Saved, but not everything is done yet: check the headings and lists, then save again.");
    }
    if (r) return fail(`Saved, but not right yet. ${r} Then save again.`);
    if (open?.windowId && open.dirty) return pending("There are changes since you saved. Press Ctrl+S again.");
    return pass();
  };
}

/* ── Lesson 2: a letter from the template ──────────────────────────── */

export const TEMPLATE = "Documents/Templates/Northfield letterhead.dotx";
export const LETTER = "Documents/Letters/Kent Bakery Christmas deliveries.docx";
export const LETTER_REF = "NS/4410";
export const ADDRESS = ["Mr Imran Ahmed", "Kent Bakery", "9 Mill Road", "Leicester LE2 7QT"];

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** The date in some text (any of Word's Insert Date formats), as [y, m, d]. */
export function dateIn(text: string): [number, number, number] | null {
  const t = text.toLowerCase();
  const yy = (s: string) => (s.length === 2 ? 2000 + Number(s) : Number(s));
  let m = /\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/.exec(t);
  if (m) return [yy(m[3]), Number(m[2]), Number(m[1])];
  m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(t);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?,?\s+(\d{4}|\d{2})\b/.exec(t);
  if (m) {
    const mi = MONTHS.findIndex((x) => x.startsWith(m![2].slice(0, 3)) && x.startsWith(m![2]));
    if (mi >= 0) return [yy(m[3]), mi + 1, Number(m[1])];
  }
  return null;
}
export const longDate = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The letter being written: the window made from the template (or the saved letter). */
function letterOf(ctx: StepCtx): DocView | null {
  const front = docAt(ctx);
  if (front && (front.fromTemplate === TEMPLATE || front.path === LETTER || front.editingTemplate)) return front;
  return docAt(ctx, LETTER) ?? front;
}

const TEMPLATE_ITSELF =
  "That opened the template file itself, Northfield letterhead.dotx: anything you type would change the template for every letter after this one. Close it without saving (Don't Save), then double-click Northfield letterhead in File Explorer: that makes a new document from it, called Document, and leaves the template alone.";

export function templateNewStep() {
  return (ctx: StepCtx): CheckResult => {
    if (of(ctx, "templateUsed").some((e) => e.template === TEMPLATE)) return pass();
    const opened = of(ctx, "docOpened").find((e) => e.path === TEMPLATE);
    if (opened || docAt(ctx)?.editingTemplate) return fail(TEMPLATE_ITSELF);
    return pending();
  };
}

const PH_SAY: Record<string, string> = {
  "[Date]": "today's date",
  "[Reference]": `the reference, ${LETTER_REF}`,
  "[Recipient name]": "Mr Imran Ahmed",
  "[Company]": "Kent Bakery",
  "[Street address]": "9 Mill Road",
  "[Town and postcode]": "Leicester LE2 7QT",
  "[Name]": "Mr Ahmed",
  "[Subject of the letter]": "the subject, for example Your Christmas deliveries",
  "[Write your letter here.]": "the letter itself",
  "[Your name]": "your name, Jordan Miles",
};
const phReason = (d: DocOut, which: string[]) => {
  const left = d.placeholders.find((p) => which.includes(p));
  return left ? `${left} is still there. Click it once (the whole grey placeholder is chosen) and type ${PH_SAY[left]} over it.` : null;
};

/** The top of the letter: the date, the reference and the address. */
export function letterTopReason(d: DocOut, now: number): string | null {
  // in reading order: the date, the reference, then the address
  const datePh = phReason(d, ["[Date]"]);
  if (datePh) return datePh;
  const today = practiceDay(now);
  const day = new Date(today);
  const dp = d.body[0];
  const got = dp ? dateIn(dp.text) : null;
  if (!got) return `The first line should be today's date, for example ${longDate(today)}. It says ${quote(dp?.text ?? "")}.`;
  if (got[0] !== day.getFullYear() || got[1] !== day.getMonth() + 1 || got[2] !== day.getDate()) return `The date says ${quote(dp.text)}, but today is ${longDate(today)}. A letter carries the day it is written: type today's date, or use Insert, Date & Time.`;
  const refPh = phReason(d, ["[Reference]"]);
  if (refPh) return refPh;
  const ref = d.body.find((p) => /our ref/i.test(p.text));
  if (!ref) return `The line Our ref: has gone. Press Ctrl+Z until it is back, then type ${LETTER_REF} after it.`;
  if (!norm(ref.text).includes(norm(LETTER_REF))) return `The reference says ${quote(ref.text)}. Daniel's email gives it as ${LETTER_REF}: copy it exactly, so Kent Bakery can quote it back.`;
  const addrPh = phReason(d, ["[Recipient name]", "[Company]", "[Street address]", "[Town and postcode]"]);
  if (addrPh) return addrPh;
  for (const line of ADDRESS) {
    const want = norm(line);
    const hit = d.body.some((p) => norm(p.text) === want || (line.startsWith("Mr ") && norm(p.text) === norm(line.slice(3))));
    if (!hit) {
      const near = d.body.find((p) => p.style === "No Spacing" && norm(p.text) && !ADDRESS.some((a) => norm(a) === norm(p.text)) && norm(p.text) !== "northfield supplies");
      return near ? `The address line ${quote(near.text)} does not match Daniel's email. Each line goes on its own: ${ADDRESS.join(", ")}.` : `The address needs ${line}, on its own line, as Daniel's email gives it.`;
    }
  }
  return null;
}

export function letterTopStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = letterOf(ctx);
    if (!d) return pending("Make the letter from the template first: double-click Northfield letterhead in Documents > Templates.");
    if (d.editingTemplate) return fail(TEMPLATE_ITSELF);
    const r = letterTopReason(d, ctx.now ?? Date.now());
    return r ? fail(r) : pass();
  };
}

/** The rest: the greeting, the subject (still Heading 2), the letter, and the sign-off. */
export function letterBodyReason(d: DocOut): string | null {
  const ph = phReason(d, ["[Name]", "[Subject of the letter]", "[Write your letter here.]", "[Your name]"]);
  if (ph) return ph;
  const dear = d.body.find((p) => /^dear\b/i.test(p.text.trim()));
  if (!dear) return "The greeting has gone. Press Ctrl+Z until Dear is back.";
  if (!/^dear\s+(mr\.?\s+ahmed|imran)\s*,?\s*$/i.test(dear.text.trim())) return `The greeting says ${quote(dear.text)}. Write to him by name, as Daniel does: Dear Mr Ahmed,`;
  const subject = d.body.find((p) => p.style === "Heading 2");
  if (!subject) return "The subject line has lost its Heading 2 style, so it looks like the letter. Click in the subject and choose Heading 2 in Styles.";
  if (!/christmas|deliver/i.test(subject.text)) return `The subject says ${quote(subject.text)}. Say what the letter is about, for example Your Christmas deliveries.`;
  // the letter itself: everything under the date line
  const all = d.body
    .slice(1)
    .map((p) => p.text)
    .join("\n");
  if (!/22(nd)?\s+december/i.test(all)) return "The letter does not give the delivery date. Daniel's email says Tuesday 22 December: say exactly that.";
  if (/2[0134]\s+december/i.test(all.replace(/22\s+december/gi, ""))) return "The letter gives another date in December too. Daniel's email only says Tuesday 22 December: keep to what it says.";
  if (!/tuesday\s+22(nd)?\s+december/i.test(all)) return "Give the day with the date, as Daniel's email does: Tuesday 22 December. A day and a date together are hard to misread.";
  if (!d.body.some((p) => norm(p.text) === "jordan miles")) return "Sign it with your name, Jordan Miles, in place of [Your name].";
  return null;
}

export function letterBodyStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = letterOf(ctx);
    if (!d) return pending();
    if (d.editingTemplate) return fail(TEMPLATE_ITSELF);
    const r = letterBodyReason(d);
    return r ? fail(r) : pass();
  };
}

/** The template on disk, untouched: all its placeholders still there. */
export function templateHurt(fs: unknown): boolean {
  const t = diskDoc(fs, TEMPLATE);
  return !!t && t.placeholders.length < 10;
}
export const TEMPLATE_OVERWRITE =
  "That saved your letter over the template itself, so the next letter anyone starts would already have Kent Bakery's address and your words in it. Press Put this step back to the start, below, to have the template put back. Then save the letter with Save As (F12), as a Word Document, in Documents > Letters.";

export function letterSaveStep() {
  return (ctx: StepCtx): CheckResult => {
    const saves = of(ctx, "docSaved");
    if (saves.some((e) => e.path === TEMPLATE) || templateHurt(ctx.fs)) return fail(TEMPLATE_OVERWRITE);
    const last = saves[saves.length - 1];
    if (!last) return pending();
    if (last.format === "dotx") return fail(`That saved the letter as a template (.dotx), ${last.name}. A letter is a Word Document: press F12, choose Word Document in Save as type, and save it in Documents > Letters.`);
    if (last.path !== LETTER) {
      const inLetters = last.folder === "Documents/Letters";
      return fail(inLetters ? `It is in the right folder, but named ${last.name}. Daniel asked for Kent Bakery Christmas deliveries: press F12 and save it again with that name.` : `That saved it as ${last.name} in ${last.folder.split("/").join(" > ")}. It goes in Documents > Letters, named Kent Bakery Christmas deliveries: press F12 and save it there.`);
    }
    const disk = diskDoc(ctx.fs, LETTER);
    if (!disk) return pending();
    const r = letterTopReason(disk, ctx.now ?? Date.now()) ?? letterBodyReason(disk);
    if (r) return fail(`Saved, but ${r.charAt(0).toLowerCase()}${r.slice(1)} Then press Ctrl+S.`);
    return pass();
  };
}

/* ── Lesson 3: checking a document, and someone's changes ──────────── */

export const NOTICE = "Documents/Notices/Fire drill notice.docx";
export const REVIEW = "Documents/Deliveries/Goods-in procedure - Sarah's review.docx";
const SLIPS: [RegExp, string, string][] = [
  [/\bremeber\b/gi, "remember", "remeber"],
  [/\ba extra\b/gi, "an extra", "a extra"],
  [/\brecieve\b/gi, "receive", "recieve"],
];
const fixSlips = (t: string) => SLIPS.reduce((s, [re, to]) => s.replace(re, to), t).replace(/\bPatal\b/g, "Patel");
export const NOTICE_FIXED = fixSlips(
  [
    "Fire drill on Thursday",
    "On Thursday at 11:00 we will have a fire drill. When you hear the alarm, leave by the nearest exit and go to the meeting point in the front car park.",
    "Please do not stop to collect your things. Fire wardens: remeber to take a extra look in the toilets and the kitchen on your way out.",
    "You will recieve a text message when it is safe to go back in.",
    "Questions? Ask Sarah Patal, our fire warden.",
  ].join("\n"),
);

/** Why the notice has changed more than its slips, or null. */
function noticeStray(text: string): string | null {
  const got = fixSlips(text).split("\n");
  const want = NOTICE_FIXED.split("\n");
  for (let i = 0; i < Math.max(got.length, want.length); i++) {
    if (norm(got[i] ?? "") !== norm(want[i] ?? "")) return `Something else in the notice changed too: ${quote(got[i] ?? want[i] ?? "")}. Only the slips should change. Press Ctrl+Z until it is back as it was.`;
  }
  return null;
}

export function editorStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, NOTICE);
    if (!d) return pending();
    const left = SLIPS.filter(([re]) => new RegExp(re.source, "i").test(d.text));
    const marked = left.map(([, , w]) => w.split(" ")[0]);
    const ign = of(ctx, "spellingIgnored").find((e) => marked.includes(norm(e.word)));
    if (ign) {
      const slip = left.find(([, , w]) => w.split(" ")[0] === norm(ign.word))!;
      return fail(`You pressed Ignore on "${ign.word}", but Word was right: "${slip[2]}" is a slip. It is no longer marked, so fix it by hand: select "${slip[2]}" and type "${slip[1]}".`);
    }
    const stray = noticeStray(d.text);
    if (stray) return fail(stray);
    if (!left.length) return pass();
    return pending(left.length < SLIPS.length ? `${SLIPS.length - left.length} of the 3 fixed.` : undefined);
  };
}

export function nameSaveStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, NOTICE);
    if (!d) return pending();
    const warden = /Ask Sarah (\S+?),/.exec(d.text)?.[1];
    if (warden && warden !== "Patal" && warden !== "Patel") return fail(`The name now says Sarah ${warden}. Her surname is Patel, as her email signs it: check names there, never guess.`);
    const stray = noticeStray(d.text);
    if (stray) return fail(stray);
    if (/Patal/.test(d.text)) return pending();
    const disk = diskDoc(ctx.fs, NOTICE);
    if (!disk || norm(disk.text) !== norm(NOTICE_FIXED)) return pending("Right. Now press Ctrl+S to save it.");
    return pass();
  };
}

/* Sarah's tracked changes, and what Daniel's email agreed. */
export const KEEP = ["s1", "s3", "s4", "s5"];
const CHANGE_SAY: Record<string, string> = {
  s1: "the new step to check the delivery note against the purchase order",
  s2: "\"second\" in Count every second pallet",
  s3: "taking out the fax step",
  s4: "taking out \"within 5 days\"",
  s5: "\"on the same day\"",
};
/** Each change as the document now has it: still waiting, accepted, or rejected. */
export function reviewState(d: DocOut): Record<string, "open" | "accepted" | "rejected"> {
  const open = new Set(d.changes.map((c) => c.id));
  const t = d.text;
  const raw = d.paras.map((p) => p.raw).join("\n");
  const st = (id: string, acceptedWhen: boolean) => (open.has(id) ? "open" : acceptedWhen ? "accepted" : "rejected");
  return {
    s1: st("s1", /purchase order/i.test(t)),
    s2: st("s2", /every second pallet/i.test(t)),
    s3: st("s3", !/fax a copy/i.test(raw)),
    s4: st("s4", !/within 5 days/i.test(raw)),
    s5: st("s5", /on the same day/i.test(t)),
  };
}

const ACCEPT_ALL =
  "Accept All took in every change, Sarah's slip too: the procedure now says Count every second pallet. Daniel's email says every pallet is still counted. Press Ctrl+Z to undo it, then go through the changes one at a time with Next: Accept the four that match the email, and Reject \"second\".";

export function reviewStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, REVIEW);
    if (!d) return pending();
    const s = reviewState(d);
    if (s.s2 === "accepted") {
      const all = evs(ctx).some((e) => e.type === "changeAccepted" && e.all && e.ids.includes("s2"));
      return fail(all ? ACCEPT_ALL : "You accepted \"second\", so the procedure now says Count every second pallet. Daniel's email says every pallet is still counted: press Ctrl+Z, then Reject that change.");
    }
    const wrong = KEEP.find((id) => s[id] === "rejected");
    if (wrong) return fail(`You rejected ${CHANGE_SAY[wrong]}, but Daniel's email agrees that change. Press Ctrl+Z, then Accept it.`);
    const done = Object.values(s).filter((v) => v !== "open").length;
    if (done === 5) return pass();
    return pending(done ? `${done} of Sarah's 5 changes dealt with.` : undefined);
  };
}

const ME = "Jordan Miles";
export function trackedEditStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, REVIEW);
    if (!d) return pending();
    const s = reviewState(d);
    if (Object.values(s).some((v) => v === "open") || s.s2 === "accepted") return fail("Some of Sarah's changes are back to waiting. Press Ctrl+Z until all five are dealt with again.");
    const has415 = /01632\s*960\s*415(?!\d)/.test(d.text);
    const mine = d.changes.filter((c) => c.author === ME);
    if (!has415) {
      if (/01632\s*960\s*412(?!\d)/.test(d.text)) return pending();
      const ph = d.paras.find((p) => /ask sarah patel/i.test(p.text));
      return fail(`The number now says ${quote(ph?.text ?? "something else")}. Sarah's comment asks for 01632 960 415: only the last 2 becomes a 5.`);
    }
    if (!mine.some((c) => c.kind === "ins")) return fail("The number says 415 now, but Track Changes was off, so nothing shows what changed: Daniel cannot see it. Press Ctrl+Z to put 412 back, turn on Track Changes on the Review tab, and change it again.");
    return pass();
  };
}

export function replySaveStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, REVIEW);
    if (!d) return pending();
    const k1 = d.comments.find((c) => c.id === "k1");
    if (!k1) return fail("Sarah's comment has gone: it was deleted. Press Ctrl+Z to bring it back, then reply to it instead.");
    const mine = k1.replies.filter((r) => r.author === ME);
    if (!mine.length) {
      const own = d.comments.find((c) => c.author === ME);
      if (own) return fail("That started a new comment of your own. Sarah asked you to reply to hers, so the answer sits in her thread: delete yours (the ... on it, Delete thread), then use Reply under Sarah's comment.");
      return pending();
    }
    if (mine[mine.length - 1].text.trim().split(/\s+/).length < 2) return fail("Say a little more in the reply, so Sarah knows what was done, for example: Done, changed to 415 with Track Changes on.");
    const disk = diskDoc(ctx.fs, REVIEW);
    const saved = disk?.comments.find((c) => c.id === "k1")?.replies.some((r) => r.author === ME) && disk.changes.some((c) => c.author === ME);
    if (!saved || d.dirty) return pending("Now press Ctrl+S, so the reply and your change are saved.");
    return pass();
  };
}

/* ── Lesson 4: a PDF for a customer ────────────────────────────────── */

export const PRICES = "Documents/Letters/Kent Bakery price list 2027.docx";
export const PRICES_PDF = "Documents/Letters/Kent Bakery price list 2027.pdf";
const fixedPrice = (t: string) => /4 january 2027/i.test(t) && !/janury/i.test(t);

export function priceFixStep() {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, PRICES);
    if (!d) return pending();
    if (!fixedPrice(d.text)) {
      const line = d.body.find((p) => /price list starts/i.test(p.text));
      if (line && !/\b4 janu?a?ry 2027\b/i.test(line.text)) return fail(`The line now says ${quote(line.text)}. Only the month's spelling should change: 4 January 2027. Press Ctrl+Z until it is back.`);
      return pending();
    }
    const disk = diskDoc(ctx.fs, PRICES);
    if (!disk || !fixedPrice(disk.text)) return pending("Fixed. Now press Ctrl+S to save it.");
    return pass();
  };
}

const STALE =
  "The PDF in Letters still says Janury: it was made before the fix, so Imran would get the slip. Make it again from the fixed letter (File, Export, Create PDF/XPS) with the same name, and choose Yes to replace the old one.";

export function pdfMadeStep() {
  return (ctx: StepCtx): CheckResult => {
    const made = of(ctx, "pdfExported");
    const last = made[made.length - 1];
    if (last && last.path !== PRICES_PDF) {
      const folder = last.path.split("/").slice(0, -1).join("/");
      return fail(folder === "Documents/Letters" ? `It is in the right folder, but named ${last.name}. Use the letter's own name, Kent Bakery price list 2027, so the PDF and the letter sit together.` : `That PDF went to ${nice(last.path)}. It goes in Documents > Letters, beside the letter, named Kent Bakery price list 2027.`);
    }
    const pdf = diskPdf(ctx.fs, PRICES_PDF);
    if (!last) return pending();
    if (!pdf) return pending();
    if (!fixedPrice(pdf.text)) return fail(STALE);
    return pass();
  };
}

export function pdfViewStep() {
  return (ctx: StepCtx): CheckResult => {
    const seen = of(ctx, "pageOpened").some((e) => e.path === PRICES_PDF) || of(ctx, "fileOpened").some((e) => e.path === PRICES_PDF && e.app === "edge");
    if (!seen) {
      if (of(ctx, "fileOpened").some((e) => e.path === PRICES)) return pending("That is the Word letter. Open the PDF: Kent Bakery price list 2027 with the PDF icon, in Documents > Letters.");
      return pending();
    }
    return pass();
  };
}

/** The PDF as it is on an email still being written (held at Send). A
 *  file goes on an email as a copy of it then: so the copy in the draft's
 *  last save, when that came after the PDF went on (or the PDF went on
 *  before this step's events, a reload), else the file on disk. */
function heldPdf(ctx: StepCtx, sent: Sent): string | undefined {
  const name = fileName(PRICES_PDF);
  const all = evs(ctx);
  let added = -1;
  let saved = -1;
  all.forEach((e, i) => {
    if (e.type === "attachmentAdded" && e.draftId === sent.id && e.name === name) added = i;
    if (e.type === "draftSaved" && e.id === sent.id) saved = i;
  });
  if (added < 0 || saved > added) {
    const att = ctx.mail?.messages.find((m) => m.id === sent.id)?.attachments.find((a) => a.name === name);
    if (att) return att.content;
  }
  const path = sent.files?.find((f) => f.name === name)?.path || PRICES_PDF;
  const n = ctx.fs ? findByPath(ctx.fs as SimFs, path) : undefined;
  return n?.kind === "file" ? n.content : undefined;
}

/** What Imran receives must be the fixed PDF, never the Word file. `held`:
 *  Send is keeping it back (pdfMailHold), the draft still open, so the
 *  reason says how to put it right where it is. */
export function pdfMailExtra(ctx: StepCtx, sent: Sent, held = false): string | null {
  const names = sent.attachments;
  if (names.some((n) => /\.docx$/i.test(n)) && !names.some((n) => n === fileName(PRICES_PDF)))
    return held
      ? "That is the Word file (.docx). Imran could change it by mistake, and it may look different on his computer: a customer gets the PDF. Take it off (the small x on it), then attach Kent Bakery price list 2027.pdf, from Documents > Letters, and press Send."
      : "That sent the Word file (.docx). Imran could change it by mistake, and it may look different on his computer: a customer gets the PDF. Write it again and attach Kent Bakery price list 2027.pdf, from Documents > Letters.";
  if (names.some((n) => /\.docx$/i.test(n))) return held ? "The Word file is on it too. Take the .docx off (the small x on it), so the PDF goes on its own: a customer never needs the .docx. Then press Send." : "The Word file went too. Send the PDF on its own: a customer never needs the .docx.";
  let content: string | undefined;
  if (held) content = heldPdf(ctx, sent);
  else content = ctx.mail?.messages.find((m) => m.id === sent.id)?.attachments.find((a) => a.name === fileName(PRICES_PDF))?.content;
  const pdf = content ? readPdf(content) : null;
  if (pdf && !fixedPrice(docOut(pdf.doc).text))
    return held
      ? "The PDF on this email still says Janury: it was made before the fix. Take it off (the small x on it), make the PDF again from the fixed letter (File, Export, Create PDF/XPS), replace the old one, then attach the new one and press Send."
      : "The PDF you sent still says Janury: it was made before the fix. Make the PDF again from the fixed letter (File, Export, Create PDF/XPS), replace the old one, and send Imran the new one.";
  return null;
}

export const PRICES_MAIL: ComposeSpec = {
  mode: "new",
  want: { to: [ADDR.imran] },
  attach: { base: "Kent Bakery price list 2027", where: "Documents > Letters" },
  subject: { re: /price|2027/i, say: "Say what it is about, for example Your prices for 2027." },
  body: { says: [{ re: /attach/i, need: "say the price list is attached" }], example: "Dear Mr Ahmed, Please find attached your price list for 2027. Kind regards, Jordan Miles" },
};
export const pdfMailStep = () => composeStep(PRICES_MAIL, (ctx, sent) => pdfMailExtra(ctx, sent));

/** For the email step's holdSend: an email that would be refused (the Word
 *  file, the old PDF, no subject) is kept back when Send is pressed, draft
 *  open, saying what to change (as composeHold does in Module 1). */
export const pdfMailHold =
  () =>
  (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = sentReason(ctx, s, PRICES_MAIL, true) ?? pdfMailExtra(ctx, s, true);
    return r ? heldSay(PRICES_MAIL, draft, r) : null;
  };

/* ── Lesson 5: a form, a PDF, and HR's website ─────────────────────── */

export const FORM = "Downloads/Holiday request form.docx";
export const FORM_PDF = "Documents/Holiday request Jordan Miles.pdf";
export interface FieldWant {
  id: string;
  title: string;
  value: string;
  /** Why it is that, from the source (Emma's email, the brief). */
  why: string;
}
export const FIELDS: FieldWant[] = [
  { id: "name", title: "Your name", value: "Jordan Miles", why: "your full name" },
  { id: "job", title: "Job title", value: "Office Administrator", why: "your job: Office Administrator" },
  { id: "team", title: "Team", value: "Office", why: "you work in the Office team" },
  { id: "start", title: "First day off", value: "21/12/2026", why: "your first day off is Monday 21 December" },
  { id: "end", title: "Last day off", value: "23/12/2026", why: "your last day off is Wednesday 23 December" },
  { id: "days", title: "Working days off", value: "3", why: "Monday to Wednesday is 3 working days" },
  { id: "approver", title: "Approved by", value: "Daniel Okafor", why: "Daniel is your manager" },
  { id: "agreed", title: "Checked with my manager", value: "1", why: "you have checked the dates with Daniel" },
];

/** Why some form fields are not filled in right, or null. */
export function fieldsReason(d: DocOut, ids: string[]): string | null {
  for (const f of FIELDS.filter((x) => ids.includes(x.id))) {
    const c = d.controls.find((x) => x.id === f.id);
    if (!c) return `The ${f.title} box has gone from the form. Press Ctrl+Z until it is back.`;
    if (!c.filled) return f.id === "agreed" ? "Tick the box at the bottom, I have checked these dates with my manager: click it once." : `${f.title} is still empty: ${f.why}. Click its box and ${c.type === "drop" ? "choose" : c.type === "date" ? "pick the date" : "type"} ${f.value}.`;
    const ok = f.id === "days" ? new RegExp(`^\\s*${f.value}(\\s+(working\\s+)?days?)?\\s*$`, "i").test(c.value) : norm(c.value) === norm(f.value);
    if (!ok) return `${f.title} says ${quote(c.value)}, but ${f.why}. Change it to ${f.value === "1" ? "ticked" : f.value}.`;
  }
  return null;
}

export function formFieldsStep(ids: string[]) {
  return (ctx: StepCtx): CheckResult => {
    const d = docAt(ctx, FORM);
    if (!d) return pending("Open the form: Holiday request form, in Downloads.");
    // Nothing of this step filled in yet: not a mistake, just not started.
    if (!d.controls.some((c) => ids.includes(c.id) && c.filled)) return pending("Click the first grey box and fill it in.");
    const r = fieldsReason(d, ids);
    return r ? fail(r) : pass();
  };
}

export function formPdfStep() {
  return (ctx: StepCtx): CheckResult => {
    const made = of(ctx, "pdfExported");
    const last = made[made.length - 1];
    const saves = of(ctx, "docSaved");
    if (!last) return saves.length ? pending(`That saved a Word file, ${saves[saves.length - 1].name}. HR's site takes a PDF: File, Export, Create PDF/XPS.`) : pending();
    if (last.path !== FORM_PDF) {
      const folder = last.path.split("/").slice(0, -1).join("/");
      return fail(folder === "Documents" ? `It is in Documents, but named ${last.name}. Emma's email asks for Holiday request Jordan Miles: make it again with that name.` : `That PDF went to ${nice(last.path)}. Emma's email asks for it in Documents, named Holiday request Jordan Miles: make it again there.`);
    }
    const pdf = diskPdf(ctx.fs, FORM_PDF);
    if (!pdf) return pending();
    const r = fieldsReason(
      pdf,
      FIELDS.map((f) => f.id),
    );
    if (r) return fail(`The PDF was made before the form was finished: ${r.charAt(0).toLowerCase()}${r.slice(1)} Then make the PDF again and replace it.`);
    return pass();
  };
}

export function uploadStep() {
  return (ctx: StepCtx): CheckResult => {
    const subs = of(ctx, "formSubmitted").filter((e) => e.page === HR_HOLIDAY);
    const last = subs[subs.length - 1];
    if (!last) return of(ctx, "fileUploaded").length ? pending("The file is chosen. Now press Submit.") : pending();
    const f = last.files[0];
    if (!f) return fail("Nothing was attached. Press Upload another, choose your PDF from Documents, then Submit.");
    if (/\.docx$/i.test(f.name)) return fail("That uploaded the Word form (.docx). Emma's email says HR's site takes the PDF, so it looks the same for everyone and cannot be changed. Press Upload another, choose Holiday request Jordan Miles.pdf from Documents, and Submit.");
    if (f.path !== FORM_PDF) return fail(`That uploaded ${f.name}, not your form. Press Upload another, choose Holiday request Jordan Miles.pdf from Documents, and Submit.`);
    const pdf = diskPdf(ctx.fs, FORM_PDF);
    if (!pdf || fieldsReason(pdf, FIELDS.map((x) => x.id))) return fail("The PDF you uploaded is not the finished form. Fill in every box, make the PDF again, then upload it again.");
    return pass();
  };
}
