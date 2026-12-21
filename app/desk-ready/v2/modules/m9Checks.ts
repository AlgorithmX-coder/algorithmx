/* Module 9 Do-it checks: files and sharing, judged strictly on what the
 * practice computer reports: the events since the step began (StepCtx.raw),
 * the files as they are now (StepCtx.fs, with the sharing kept on each
 * file), the workbook as Excel has it (StepCtx.book) and the mailbox.
 * Never the page.
 *
 * A file must end up in exactly the right folder, once (a copy left behind
 * is a second file, not a move). A name must be exactly the house name: the
 * date on the paper, year first, then the words asked for, the ending kept.
 * A colleague gets a link that works for them; someone outside gets a copy.
 * Sharing must give exactly the right people exactly what they need, and
 * nobody else: not the other Sarah or the other Tom, not the whole company. */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import { LIB_PATH, ONEDRIVE_ROOT, accessFor, personByAddress, sharingOf, wideLinks, type Role } from "../win11/cloud";
import { findByPath, isInBin, pathOf, type FsNode, type SimFs } from "../win11/fs";
import type { CloudAccess } from "../win11/outlook/mail";
import type { SendPreview } from "../win11/types";
import { andList, asSent, heldSay, lastHeld, modeReason, sentReason, type ComposeSpec, type Sent } from "./m1Checks";
import { cellAt, evs, of, sheetOf } from "./xlChecks";

/* ── paths and people ─────────────────────────────────────────────── */

const D = "northfieldsupplies.example";
export const WHO = {
  daniel: `daniel.okafor@${D}`,
  sarahPatel: `sarah.patel@${D}`,
  priya: `priya.shah@${D}`,
  emma: `emma.clarke@${D}`,
  tomReid: `tom.reid@${D}`,
  sarahPearce: "sarah@pearcecatering.example",
  tomHale: "tom.hale@harlowpackaging.example",
  kai: "kai.morgan@swiftstaffing.example",
  rita: "rita.fenwick@oakstreetdeli.example",
} as const;

export const DELIV = "Documents/Deliveries";
export const Y2025 = `${DELIV}/2025`;
export const Y2026 = `${DELIV}/2026`;
export const R25A = "2025-12-01 Delivery report.xlsx";
export const R25B = "2025-12-15 Delivery report.xlsx";
export const R26 = "2026-11-27 Delivery report.xlsx";
export const R26COPY = "2026-11-27 Delivery report (1).xlsx";
export const HARLOW_LETTER = "2026-11-26 Letter to Harlow Packaging.pdf";
export const LETTERS = "Documents/Letters";
export const DN = "DN-77812";
export const DN_FILE = `Delivery note ${DN}.pdf`;

export const TO_FILE = "Documents/To file";

export const LIB_DELIV = `${LIB_PATH}/Deliveries`;
export const LIB_STOCK = `${LIB_PATH}/Stock`;
export const LIB_GENERAL = `${LIB_PATH}/General`;
export const OD_DRAFTS = `${ONEDRIVE_ROOT}/Drafts`;
export const REPORT_1203 = "2026-12-03 Delivery report.xlsx";
export const NOTES = "My notes on the count.docx";
export const STOCK_NAME = "Stock December.xlsx";
export const STOCK_LIVE = `${LIB_STOCK}/${STOCK_NAME}`;
export const STOCK_LOCAL = `Documents/Stock/${STOCK_NAME}`;
export const STOCK_CELL = "C4";
export const STOCK_COUNT = "240";
export const PRICE_LIST = `${LIB_GENERAL}/Price list.xlsx`;

export const HARLOW_PDF = `${LIB_STOCK}/2026-12-03 Harlow stock.pdf`;
export const ROUTE = `${LIB_DELIV}/2026-12-07 Delivery route.xlsx`;
export const REFUND_PDF = `${LETTERS}/2026-12-03 Refund letter to Oak Street Deli.pdf`;
export const REFUND_DOCX = `${OD_DRAFTS}/Refund letter to Oak Street Deli.docx`;

export const ROTA = `${LIB_GENERAL}/2026-12-07 Warehouse rota.xlsx`;
export const HOURS = `${OD_DRAFTS}/Christmas opening hours.docx`;

/* ── small helpers ─────────────────────────────────────────────────── */

const fsOf = (ctx: StepCtx) => ctx.fs as SimFs | undefined;
const live = (fs: SimFs | undefined, path: string): FsNode | undefined => {
  const n = fs ? findByPath(fs, path) : undefined;
  return n && fs && !isInBin(fs, n.id) ? n : undefined;
};
const nice = (path: string) =>
  path
    .replace(`${LIB_PATH}`, "Operations Team - Documents")
    .replace(ONEDRIVE_ROOT, "OneDrive")
    .split("/")
    .join(" > ");
const nameOf = (address: string) => personByAddress(address)?.name ?? address;
const first = (address: string) => nameOf(address).split(" ")[0];
const ext = (name: string) => (/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? "").toLowerCase();

/** Every file called `name`, wherever it is now (not in the Recycle Bin). */
function everywhere(fs: SimFs | undefined, name: string): string[] {
  if (!fs) return [];
  return Object.values(fs.nodes)
    .filter((n) => n.kind === "file" && n.name.toLowerCase() === name.toLowerCase() && !isInBin(fs, n.id))
    .map((n) => pathOf(fs, n.id));
}
const inBin = (fs: SimFs | undefined, name: string) => !!fs && Object.values(fs.nodes).some((n) => n.name === name && isInBin(fs, n.id));

/* ── Lesson 1: folders that make sense ─────────────────────────────── */

/** Make a folder called 2025, inside Deliveries. */
export function folderStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    const y = live(fs, Y2025);
    if (y?.kind === "folder") return pass();
    const made = [...of(ctx, "createdFolder").map((e) => e.path), ...of(ctx, "renamed").filter((e) => !/\.[a-z0-9]{2,5}$/i.test(e.to)).map((e) => `${e.folder}/${e.to}`)];
    const now = made.map((p) => (fs ? live(fs, p) : undefined)).filter((n): n is FsNode => n?.kind === "folder");
    const last = now[now.length - 1];
    if (!last || !fs) return pending();
    const where = pathOf(fs, last.parent ?? "");
    if (/^New folder( \(\d+\))?$/.test(last.name)) return pending("Type 2025 while the name is still highlighted, then press Enter. If it has stopped, click it once and press F2.");
    if (last.name.trim() === "2025" && where !== DELIV) return fail(`The 2025 folder is in ${nice(where)}. It belongs inside Deliveries, with the reports. Drag it onto Deliveries, or delete it and make it again inside Deliveries.`);
    if (/2025/.test(last.name)) return fail(`The folder is called "${last.name}". Call it just 2025: the folder above already says these are deliveries. Click it, press F2 and type 2025.`);
    return fail(`The folder is called "${last.name}". This one is for last year's reports, so call it 2025. Click it, press F2 and type 2025.`);
  };
}

/** Drag the two 2025 reports onto the 2025 folder. */
export function dragYearStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    const wrong26 = live(fs, `${Y2025}/${R26}`) ?? live(fs, `${Y2025}/${R26COPY}`);
    if (wrong26) return fail(`${wrong26.name} is from this year (2026), so it does not go in 2025. Drag it back out onto Deliveries in the address bar, or press Ctrl+Z.`);
    const moves = of(ctx, "moved").filter((e) => e.to === Y2025);
    const copies = [R25A, R25B].filter((n) => live(fs, `${DELIV}/${n}`) && live(fs, `${Y2025}/${n}`));
    if (copies.length) return fail(`${copies[0]} is in Deliveries AND in 2025 now: that made a copy, so there are two. Holding Ctrl while you drag copies. Press Ctrl+Z, then drag it again without Ctrl.`);
    const done = [R25A, R25B].filter((n) => live(fs, `${Y2025}/${n}`));
    if (done.length < 2) return done.length ? pending(`One in. Now drag ${[R25A, R25B].find((n) => !done.includes(n))} onto 2025 too.`) : pending();
    const pasted = moves.filter((e) => e.how === "paste");
    if (pasted.length && !moves.some((e) => e.how === "drag")) return fail("They are in 2025, but this step practises dragging. Press Ctrl+Z twice to put them back, then press and hold on each report, drag it onto the 2025 folder and let go.");
    return pass();
  };
}

/** Cut the misfiled letter and paste it into Documents > Letters. */
export function cutPasteStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    const inLetters = live(fs, `${LETTERS}/${HARLOW_LETTER}`);
    const inDeliv = live(fs, `${DELIV}/${HARLOW_LETTER}`);
    const places = everywhere(fs, HARLOW_LETTER);
    if (inLetters && inDeliv) return fail("The letter is in Letters AND still in Deliveries: Copy (Ctrl+C) makes a second one. Delete the one in Deliveries, or press Ctrl+Z and use Cut (Ctrl+X) this time.");
    if (inLetters) {
      const m = of(ctx, "moved").find((e) => e.name === HARLOW_LETTER);
      if (m && m.how !== "paste") return fail("The letter is in Letters, but it was dragged there. This step practises Cut and Paste: press Ctrl+Z, then click the letter, press Ctrl+X, open Letters and press Ctrl+V.");
      return pass();
    }
    const elsewhere = places.find((p) => p !== `${DELIV}/${HARLOW_LETTER}`);
    if (elsewhere) return fail(`The letter went into ${nice(elsewhere.split("/").slice(0, -1).join("/"))}. Letters to customers and suppliers go in Documents > Letters. Cut it from there and paste it into Letters.`);
    if (!places.length) return inBin(fs, HARLOW_LETTER) ? fail("The letter was deleted. It is in the Recycle Bin: press Ctrl+Z to bring it back, then cut it and paste it into Letters.") : pending();
    const cut = evs(ctx).some((e) => e.type === "cut" && (e.paths ?? []).some((p) => p.endsWith(HARLOW_LETTER)));
    return cut ? pending("It is cut, ready to move. Now open Documents > Letters and press Ctrl+V (or Paste).") : pending();
  };
}

/** Sort Deliveries by Date modified, newest at the top. */
export function sortStep() {
  return (ctx: StepCtx): CheckResult => {
    const s = of(ctx, "explorerSorted");
    const last = s[s.length - 1];
    if (!last) return pending();
    if (last.key !== "modified") return pending(`That sorted by ${last.key === "name" ? "Name" : last.key === "type" ? "Type" : "Size"}. Click the Date modified heading instead.`);
    if (last.dir === "asc") return fail("Sorted by date, but the oldest is at the top now. Click Date modified once more so the newest comes first.");
    return pass();
  };
}

/** Search for the delivery note by its number, and open it. */
export function searchStep() {
  return (ctx: StepCtx): CheckResult => {
    const opened = of(ctx, "fileOpened");
    const last = opened[opened.length - 1];
    const searched = of(ctx, "searched").filter((e) => e.where === "explorer");
    const q = searched[searched.length - 1]?.query ?? "";
    if (last && last.name !== DN_FILE) return fail(`That opened ${last.name}. The one Sarah asked for is ${DN}. Type 77812 in the search box and open Delivery note ${DN}.`);
    if (last) {
      if (!searched.some((e) => /77812/.test(e.query))) return fail(`That is the right note, but this step practises search, which finds a file without opening every folder. Go back to Deliveries, type 77812 in the search box at the top right, then open it from the results.`);
      return pass(/[a-z]/.test(q.replace(/\d/g, "")) && q !== q.toUpperCase() ? "Search does not mind capitals: dn-77812 finds the same file as DN-77812." : undefined);
    }
    if (q && !/7781?2?/.test(q) && !/dn/i.test(q)) return pending(`Nothing called "${q}" here. Type the number from Sarah's message: 77812.`);
    return q ? pending("There it is in the results. Double-click it to open it.") : pending();
  };
}

/** Delete the copy ending (1), keeping the original. */
export function duplicateStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    const orig = live(fs, `${DELIV}/${R26}`) ?? live(fs, `${Y2026}/${R26}`);
    const copy = live(fs, `${DELIV}/${R26COPY}`);
    if (!orig && inBin(fs, R26)) return fail(`That deleted the original, ${R26}. Press Ctrl+Z to bring it back (or Restore it from the Recycle Bin), then delete the one ending (1).`);
    if (!orig) return fail(`${R26} has gone from Deliveries. Press Ctrl+Z until it is back, then delete only the one ending (1).`);
    if (!copy && inBin(fs, R26COPY)) {
      const perm = of(ctx, "deleted").some((e) => e.name === R26COPY && e.permanent);
      return perm ? pass("Shift+Delete skips the Recycle Bin. Safer to use plain Delete, so you can change your mind.") : pass();
    }
    if (!copy && !inBin(fs, R26COPY)) {
      const renamed = of(ctx, "renamed").find((e) => e.from === R26COPY);
      if (renamed) return fail(`The copy was renamed to ${renamed.to}, so there are still two of the same report. Press Ctrl+Z, then select the one ending (1) and press Delete.`);
      return pending();
    }
    return pending();
  };
}

/* ── Lesson 2: file names you can find again ───────────────────────── */

export interface NameSpec {
  /** The house name, exactly. */
  want: string;
  /** "2026-12-02". */
  date: string;
  /** "2 December 2026". */
  dateSays: string;
  /** What it is: "the purchase order". */
  doc: string;
  /** The words after the date: "Purchase order PO 3312". */
  words: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const VAGUE = /\b(final|v\d+|ver\d*|version\s*\d+|new|copy|draft|latest|scan\d*|document\d*|doc\d+|untitled|jm)\b/i;

/** Why a name is not the house name, or null when it is exactly right. */
export function nameReason(name: string, spec: NameSpec): string | null {
  const got = name.trim();
  if (got === spec.want) return null;
  const e = ext(spec.want);
  if (ext(got) !== e) return `The ending .${e} has ${ext(got) ? `changed to .${ext(got)}` : "gone"}. Leave it on the end: it tells Windows what kind of file this is. Press F2 and type the name again, keeping .${e}.`;
  const base = got.slice(0, -(e.length + 1));
  const [y, m, d] = spec.date.split("-");
  const lead = /^(\d{1,4})[-._ /](\d{1,2})[-._ /](\d{1,4})/.exec(base);
  if (!lead) {
    if (/\d{4}-\d{2}-\d{2}/.test(base)) return `The date is there, but not at the start. Put it first: ${spec.date}, then the words. Then the folder lists every file in date order.`;
    if (new RegExp(`\\b(${MONTHS.join("|")}|${MONTHS.map((x) => x.slice(0, 3)).join("|")})\\b`, "i").test(base)) return `Write the date in numbers, year first, at the start: ${spec.date}. Words like ${spec.dateSays.split(" ")[1]} do not sort in order.`;
    return `Start the name with the date on ${spec.doc}, year first: ${spec.date}. It is dated ${spec.dateSays}.`;
  }
  const [a, b, c] = [lead[1], lead[2], lead[3]];
  if (a.length !== 4) {
    if (c.length >= 2 && (c === y || c === y.slice(2))) return `${lead[0]} is ${Number(a) === Number(m) && Number(b) === Number(d) ? "month first, the American way" : "day first"}. Write the date year first, with dashes: ${spec.date}. Then every file sorts into date order by itself.`;
    return `Write the date year first, with dashes: ${spec.date}.`;
  }
  if (lead[0] !== `${a}-${b}-${c}` || /[._ /]/.test(lead[0].slice(4, 5) + lead[0].slice(-3, -2))) return `Use dashes in the date, like this: ${spec.date}.`;
  if (b.length !== 2 || c.length !== 2) return `Two digits for the month and the day: ${spec.date}, not ${lead[0]}.`;
  if (a === y && b === d && c === m && b !== c) return `${lead[0]} has the day before the month, so it would mean ${Number(c)} ${MONTHS[Number(b) - 1] ?? "a month that does not exist"}. Month first, then day: ${spec.date}.`;
  if (`${a}-${b}-${c}` !== spec.date) return `${a}-${b}-${c} is not the date on ${spec.doc}. It is dated ${spec.dateSays}, so ${spec.date}. Use the date the file is about, not today's.`;
  const rest = base.slice(10);
  if (!rest.startsWith(" ") || rest.startsWith("  ")) return `Put one space between the date and the words: ${spec.date} ${spec.words}.`;
  const words = rest.slice(1);
  const vague = VAGUE.exec(words);
  if (vague) return `Leave out "${vague[0]}". The date already says which one it is, and Version history keeps the older ones. Call it ${spec.want}.`;
  if (words.toLowerCase() === spec.words.toLowerCase()) {
    const i = [...words].findIndex((ch, k) => ch !== spec.words[k]);
    const w = spec.words.slice(0, i).split(" ").length - 1;
    const word = spec.words.split(" ")[w];
    const ch = spec.words[i];
    return `Nearly. The ${ch.toUpperCase()} in "${word}" should be a ${ch === ch.toUpperCase() ? "capital" : "small"} letter: ${spec.want}.`;
  }
  if (words.replace(/\s+/g, " ").trim() === spec.words) return `There is an extra space in the words. Make it exactly ${spec.want}.`;
  const missing = spec.words.split(" ").filter((w) => !new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(words));
  if (missing.length) return `After the date, say what it is in the words asked for: ${spec.words}. "${words}" leaves out ${andList(missing.map((x) => `"${x}"`))}.`;
  return `Nearly. Make it exactly ${spec.want}.`;
}

/** The name a file has now, following its renames in this step from `from`. */
export function nameNow(ctx: StepCtx, folder: string, from: string): { name: string; renames: number } {
  let name = from;
  let renames = 0;
  for (const e of of(ctx, "renamed")) {
    if (e.folder === folder && e.from === name) {
      name = e.to;
      renames++;
    }
  }
  return { name, renames };
}

/** Rename a file in Documents > To file to the house name, by the asked-for way. */
export function renameStep(from: string, spec: NameSpec, how: "F2" | "menu" | "any") {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    const { name, renames } = nameNow(ctx, TO_FILE, from);
    if (!renames) return pending();
    if (!live(fs, `${TO_FILE}/${name}`)) return fail(`${name} is not in Documents > To file any more. Press Ctrl+Z until it is back, then rename it there.`);
    const r = nameReason(name, spec);
    if (r) return fail(r);
    if (how === "F2" && !evs(ctx).some((e) => e.type === "keyPressed" && e.key === "F2")) return fail("Right name, but this step practises F2, the quickest way to rename. Press Ctrl+Z to put the old name back, then click the file once and press F2.");
    if (how === "menu" && !of(ctx, "menuChosen").some((e) => e.menu === "explorer.item" && e.item === "rename")) return fail("Right name, but this step practises the right-click menu. Press Ctrl+Z to put the old name back, then right-click the file and choose Rename (the box with the I in it).");
    return pass();
  };
}

/* ── Lesson 3: OneDrive, SharePoint and Teams ──────────────────────── */

/** A file moved (not copied) to one folder, with what to say about likely slips. */
export function placeStep(name: string, from: string, to: string, say: { why: string; onedrive?: string; library?: string; pc?: string }) {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    const there = live(fs, `${to}/${name}`);
    const left = live(fs, `${from}/${name}`);
    if (there && left) return fail(`${name} is in ${nice(to)} AND still in ${nice(from)}: that is a copy, so there are two that will drift apart. Delete the one in ${nice(from)}. (Next time use Cut, or drag without Ctrl.)`);
    if (there) return pass();
    const places = everywhere(fs, name).filter((p) => p !== `${from}/${name}`);
    const at = places[0];
    if (at) {
      const folder = at.split("/").slice(0, -1).join("/");
      if (at.startsWith(ONEDRIVE_ROOT) && say.onedrive) return fail(`It went into ${nice(folder)}. ${say.onedrive}`);
      if (at.startsWith(LIB_PATH) && say.library) return fail(`It went into ${nice(folder)}. ${say.library}`);
      if (!at.startsWith(ONEDRIVE_ROOT) && !at.startsWith(LIB_PATH)) return fail(`It went into ${nice(folder)}, still only on this PC. ${say.pc ?? say.why}`);
      return fail(`It went into ${nice(folder)}. ${say.why}`);
    }
    if (!left) return inBin(fs, name) ? fail(`${name} was deleted. Press Ctrl+Z to bring it back, then move it to ${nice(to)}.`) : pending();
    return pending();
  };
}

/** Type the count into the team's live stock sheet (never the copy on this PC), and save. */
export function liveSheetStep() {
  return (ctx: StepCtx): CheckResult => {
    const local = ctx.book?.(STOCK_LOCAL) ?? null;
    const lc = cellAt(sheetOf(local, local?.sheets[0]?.name ?? ""), STOCK_CELL);
    if (local && (String(lc?.value ?? "") === STOCK_COUNT || (local.windowId && local.dirty))) return fail(`That changed the copy of ${STOCK_NAME} on this PC (Documents > Stock), which nobody else can see. Sarah and the team use the one in the Operations Team's files. Close this one without saving, then open the sheet from Teams: Operations Team > Stock > Shared.`);
    const book = ctx.book?.(STOCK_LIVE) ?? null;
    if (!book) return pending();
    const sh = sheetOf(book, book.sheets[0]?.name ?? "");
    const c = cellAt(sh, STOCK_CELL);
    if (String(c?.value ?? "") !== STOCK_COUNT) {
      const wrong = Object.entries(sh?.cells ?? {}).find(([a, x]) => a !== STOCK_CELL && String(x.value ?? "") === STOCK_COUNT);
      if (wrong) return fail(`240 went into ${wrong[0]}. It belongs in ${STOCK_CELL}: the Counted column, on the row for Bay C cardboard boxes. Press Ctrl+Z, then click ${STOCK_CELL} and type 240.`);
      if (c?.value !== undefined && c?.value !== null && String(c.value) !== "") return fail(`${STOCK_CELL} says ${String(c.value)}. Sarah counted 240: click ${STOCK_CELL}, type 240 and press Enter.`);
      return pending();
    }
    if (book.dirty) return pending("240 is in. Now press Ctrl+S, so the team sees it.");
    return pass();
  };
}

/** Bring back yesterday's version of the price list with Version history. */
export function restoreStep(rightNo: number, rightContent: string, wrong: Record<number, string>) {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    const n = live(fs, PRICE_LIST);
    if (!n) return fail("Price list.xlsx has gone from Operations Team > Documents > General. Press Ctrl+Z, or restore it from the Recycle Bin.");
    const typed = of(ctx, "workbookSaved").some((e) => e.path === PRICE_LIST);
    if (typed && n.content !== rightContent) return fail("The price list was typed over and saved. Typing the old prices in by hand risks a mistake: use Version history and Restore yesterday's version instead.");
    const rest = of(ctx, "versionRestored").filter((e) => e.path === PRICE_LIST);
    const last = rest[rest.length - 1];
    if (!last) return of(ctx, "versionsOpened").some((e) => e.path === PRICE_LIST) ? pending("Version history is open. Find yesterday's version at 16:05 by Priya Shah, open its ... menu and choose Restore.") : pending();
    if (n.content === rightContent) return pass();
    return fail(wrong[last.no] ?? `That brought back version ${last.no}, not yesterday's at 16:05. Open Version history again and Restore version ${rightNo}.`);
  };
}

/* ── Lesson 4: a link or a copy ────────────────────────────────────── */

type SentFile = NonNullable<Sent["files"]>[number];
type Says = { copyNotLink?: string; linkNotCopy?: string; access?: Partial<Record<CloudAccess, string>>; wrongFile?: Record<string, string>; missing: string };
export interface SendSpec extends Pick<ComposeSpec, "mode" | "source" | "want"> {
  /** The file that must go, by path. */
  path: string;
  how: "link" | "copy";
  /** For a link: who it must work for. */
  access?: CloudAccess[];
  /** Why each slip is wrong, in this person's story. `held`: the same,
   *  worded for an email Send is keeping back, the draft still open. */
  says: Says & { held?: Partial<Says> };
}

const fileName = (p: string) => p.split("/").pop() ?? p;

/** Why the files on a sent email are wrong for this person, or null.
 *  `held`: Send is keeping it back (sendHold), the draft still open, so
 *  the reason says how to put it right where it is. */
export function filesReason(files: SentFile[], spec: SendSpec, held = false): string | null {
  const want = fileName(spec.path);
  const h = held ? (spec.says.held ?? {}) : undefined;
  const off = "Take it off (the small x on it), then";
  const hit = files.find((f) => f.path === spec.path) ?? files.find((f) => f.name === want);
  if (!hit) {
    if (!files.length) return h ? (h.missing ?? `Nothing is attached yet. Attach ${want}, then press Send.`) : spec.says.missing;
    const other = files.find((f) => spec.says.wrongFile?.[f.name]) ?? files[0];
    if (h) return h.wrongFile?.[other.name] ?? (spec.says.wrongFile?.[other.name] ? `${spec.says.wrongFile[other.name]} ${off} attach ${want} and press Send.` : `The file on it is ${other.name}, not ${want}. ${off} attach ${want} and press Send.`);
    return spec.says.wrongFile?.[other.name] ?? `The file on it was ${other.name}, not ${want}. ${spec.says.missing}`;
  }
  if (hit.path !== spec.path) {
    if (h) return h.wrongFile?.[hit.path] ?? `That ${want} is the copy in ${nice(hit.path.split("/").slice(0, -1).join("/"))}, not the one in ${nice(spec.path.split("/").slice(0, -1).join("/"))}. ${off} attach the one in ${nice(spec.path.split("/").slice(0, -1).join("/"))} and press Send.`;
    return spec.says.wrongFile?.[hit.path] ?? `That ${want} is the copy in ${nice(hit.path.split("/").slice(0, -1).join("/"))}, not the one in ${nice(spec.path.split("/").slice(0, -1).join("/"))}. ${spec.says.missing}`;
  }
  if (spec.how === "link" && hit.kind === "copy") return h ? (h.copyNotLink ?? `This is a copy. ${off} attach it from Suggested files, so it goes as a link to the one file.`) : (spec.says.copyNotLink ?? "That attached a copy. Attach it from Suggested files, so it goes as a link to the one file.");
  if (spec.how === "copy" && hit.kind === "link") return h ? (h.linkNotCopy ?? "This is a link. Open the chip's menu and choose Attach as a copy, then press Send.") : (spec.says.linkNotCopy ?? "That sent a link. Open the chip's menu and choose Attach as a copy.");
  if (spec.how === "link" && spec.access && hit.access && !spec.access.includes(hit.access)) return h?.access?.[hit.access] ?? spec.says.access?.[hit.access] ?? "Change who the link works for: open the chip's menu, then Manage access.";
  const extra = files.filter((f) => f !== hit);
  if (extra.length) return h ? `${extra[0].name} is on it too. Send only ${want}: take ${extra[0].name} off (the small x on it), then press Send.` : `${extra[0].name} went too. Send only ${want}: remove anything else before you press Send.`;
  return null;
}

/** One email sent with exactly the right file, the right way. */
export function sendStep(spec: SendSpec) {
  return (ctx: StepCtx): CheckResult => {
    const sends = of(ctx, "mailSent");
    const last = sends[sends.length - 1];
    if (!last) {
      /* Send was pressed and the step kept it back (sendHold): say why */
      const held = lastHeld(ctx);
      if (held) return fail(held);
      const s = of(ctx, "composeStarted").pop();
      if (s && spec.source) {
        const r = modeReason(s.mode, spec.mode, spec.source);
        if (r) return pending(`${r} Press Discard on this one first.`);
      }
      return pending();
    }
    const r = sentReason(ctx, last, { mode: spec.mode, source: spec.source, want: spec.want }) ?? filesReason(last.files ?? [], spec);
    return r ? fail(r) : pass();
  };
}

/** For a send step's holdSend: an email with the wrong file, or the file
 *  the wrong way, is kept back when Send is pressed, draft open, saying
 *  what to change (as composeHold does in Module 1). Nothing wrong goes,
 *  so no link is shared with the wrong people. */
export function sendHold(spec: SendSpec) {
  const mail: ComposeSpec = { mode: spec.mode, source: spec.source, want: spec.want };
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = sentReason(ctx, s, mail, true) ?? filesReason(s.files ?? [], spec, true);
    return r ? heldSay(mail, draft, r) : null;
  };
}

/* ── Lesson 5: who can see it ──────────────────────────────────────── */

const ROLE_WORDS: Record<Role, string> = { edit: "Can edit", view: "Can view", nodownload: "Can't download" };

export interface AccessSpec {
  path: string;
  /** Exactly these people, with exactly these roles (by name on the file). */
  want: Record<string, Role>;
  /** People who must not have it, with why (the other Sarah, the other Tom, the leaver). */
  never?: Record<string, string>;
  /** People who had it before and must keep it. */
  keep?: Record<string, Role>;
  /** No link for the whole company (or anyone) may be left. */
  noWideLinks: boolean;
  /** "the rota", "the opening hours". */
  what: string;
}

/** Why the sharing on a file is wrong, "" when it is not done yet, or null when right. */
export function accessReason(fs: SimFs, spec: AccessSpec, ctx?: StepCtx): string | null {
  const n = findByPath(fs, spec.path);
  if (!n || isInBin(fs, n.id)) return `The file has gone from ${nice(spec.path.split("/").slice(0, -1).join("/"))}. Press Ctrl+Z, or restore it from the Recycle Bin.`;
  // Someone who must not have it: a slip (with why), or, with no why, the job still to do.
  let toDo = false;
  for (const [addr, why] of Object.entries(spec.never ?? {})) {
    if (!accessFor(fs, n.id, addr)) continue;
    if (why) return why;
    toDo = true;
  }
  for (const [addr, role] of Object.entries(spec.keep ?? {})) {
    const got = accessFor(fs, n.id, addr);
    if (!got) {
      const stopped = ctx && of(ctx, "sharingStopped").length;
      return stopped
        ? `Stop sharing took everyone off ${spec.what}, ${nameOf(addr)} too, who still needs it. Share it with ${first(addr)} again (${ROLE_WORDS[role]}), and next time remove only the one person in Manage access.`
        : `${nameOf(addr)} was taken off ${spec.what}, but still needs it. Share it with ${first(addr)} again, ${ROLE_WORDS[role]}.`;
    }
    if (got !== role && got !== "owner") return `${nameOf(addr)} was ${ROLE_WORDS[role]} and is ${ROLE_WORDS[got as Role]} now. Put ${first(addr)} back to ${ROLE_WORDS[role]} in Manage access.`;
  }
  if (toDo) return "";
  const wide = wideLinks(fs, n.id);
  if (spec.noWideLinks && wide.length) {
    const l = wide[0];
    return `There is a link that lets anyone at Northfield ${l.role === "edit" ? "change" : "open"} ${spec.what}. Only the people named need it: open Manage access and delete that link (its ... menu, then Delete link).`;
  }
  for (const [addr, role] of Object.entries(spec.want)) {
    const got = accessFor(fs, n.id, addr);
    if (got && got !== role && got !== "owner") return `${nameOf(addr)} has ${ROLE_WORDS[got as Role]}. ${role === "view" ? `${first(addr)} only needs to read ${spec.what}, so Can view.` : `${first(addr)} needs to change ${spec.what}, so Can edit.`} Change it in Manage access: the role beside ${first(addr)}'s name.`;
  }
  const missing = Object.keys(spec.want).filter((a) => !accessFor(fs, n.id, a));
  if (missing.length) return "";
  const extra = sharingOf(n).people.filter((g) => !(g.address in spec.want) && !(g.address in (spec.keep ?? {})));
  if (extra.length) return `${andList(extra.map((g) => g.name))} ${extra.length > 1 ? "have" : "has"} ${spec.what} too, and ${extra.length > 1 ? "do" : "does"} not need it. Remove ${extra.length > 1 ? "them" : extra[0].name.split(" ")[0]} in Manage access.`;
  return null;
}

const SHARE_CHANGES = new Set(["sharedWith", "linkDeleted", "accessRemoved", "sharingStopped", "shareRoleChanged", "linkScopeSet", "linkRoleChanged", "linkCopied", "deleted", "moved"]);

/** Sharing that ends exactly right. */
export function accessStep(spec: AccessSpec, nudge: (missing: string[]) => string | undefined) {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    if (!fs) return pending();
    // Judged once the learner has changed who can open it, so a link that was
    // there at the start is the job, not a slip.
    if (!evs(ctx).some((e) => SHARE_CHANGES.has(e.type))) return pending();
    const r = accessReason(fs, spec, ctx);
    if (r === null) return pass();
    if (r) return fail(r);
    const n = findByPath(fs, spec.path);
    const missing = n ? Object.keys(spec.want).filter((a) => !accessFor(fs, n.id, a)) : [];
    return pending(nudge(missing.map(nameOf)));
  };
}
