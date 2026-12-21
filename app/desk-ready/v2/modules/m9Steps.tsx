"use client";

/* Module 9 Do-it steps: files and sharing, on the ONE remembered practice
 * computer (desk2:pc). Pure data plus the pure checks from m9Checks.ts.
 *
 * Lesson 1 tidies Documents > Deliveries in File Explorer: a folder for last
 * year, two reports dragged into it, a misfiled letter cut and pasted into
 * Letters, the newest first, a delivery note found by search, and a copy
 * deleted. Lesson 2 renames three files in Documents > To file the house way,
 * from the paperwork on the desk. Lesson 3 puts files in the right one of
 * the three places (this PC, OneDrive, the team's library), types a count
 * into the team's live stock sheet from Teams, and brings back yesterday's
 * price list from SharePoint's Version history. Lesson 4 answers four emails
 * with a link or a copy. Lesson 5 shares with exactly the right people.
 * Each lesson's first step lays out its files fresh, so it can be played on
 * its own. */

import type { DoIt, PaperDoc, SimStep } from "../shell/types";
import type { FileNeed, Needs } from "../win11/ensure";
import { LIB_PATH, LIB_URL, type Sharing, type Version } from "../win11/cloud";
import { buildBook } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { makeDoc } from "../win11/word/doc";
import { writeDoc } from "../win11/word/file";
import { MAIL_PEOPLE } from "../win11/seed";
import { msg } from "../win11/outlook/mail";
import type { TPost, TTeam } from "../win11/teams/tmState";
import { OrderForm } from "./paperDocs";
import {
  DELIV,
  DN,
  DN_FILE,
  HARLOW_LETTER,
  HARLOW_PDF,
  HOURS,
  LETTERS,
  LIB_DELIV,
  LIB_GENERAL,
  LIB_STOCK,
  NOTES,
  OD_DRAFTS,
  PRICE_LIST,
  R25A,
  R25B,
  R26,
  R26COPY,
  REFUND_DOCX,
  REFUND_PDF,
  REPORT_1203,
  ROTA,
  ROUTE,
  STOCK_CELL,
  STOCK_COUNT,
  STOCK_LIVE,
  STOCK_LOCAL,
  STOCK_NAME,
  TO_FILE,
  WHO,
  Y2025,
  Y2026,
  accessStep,
  cutPasteStep,
  dragYearStep,
  duplicateStep,
  folderStep,
  liveSheetStep,
  placeStep,
  renameStep,
  restoreStep,
  searchStep,
  sendHold,
  sendStep,
  sortStep,
  type NameSpec,
  type SendSpec,
} from "./m9Checks";

const at = (y: number, mo: number, d: number, h = 9, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime();
const NOW = Date.now();
const xl = (rows: (string | number)[][], widths: number[]) => writeWorkbook(buildBook([{ name: "Sheet1", rows, widths }]));
const doc = (lines: string[]) => writeDoc(makeDoc(lines));

/* ── the files ─────────────────────────────────────────────────────── */

const REPORT_HEAD = ["Delivery note", "Supplier", "Item", "Expected", "Received"];
const report = (rows: (string | number)[][]) => xl([REPORT_HEAD, ...rows], [110, 150, 190, 90, 90]);
const REPORT_26 = report([
  ["DN-77790", "Harlow Packaging", "Cardboard boxes, large", 240, 240],
  ["DN-77805", "Kent Flour Mills", "Plain flour 25kg", 40, 38],
]);

const file = (path: string, content: string | undefined, modified: number, extra: Partial<FileNeed> = {}): FileNeed => ({ path, ...(content !== undefined ? { content } : { bytes: 48_000 + (path.length % 9) * 1_024 }), modified, fresh: true, ...extra });

const STOCK_ROWS = (boxes: string): (string | number)[][] => [
  ["Bay", "Item", "Counted", "Checked by"],
  ["A", "Pallet wrap 500mm", 36, "SP"],
  ["B", "Paper cups 8oz (case of 500)", 58, "SP"],
  ["C", "Cardboard boxes, large", boxes, ""],
  ["C", "Parcel tape (pack of 36)", 86, "SP"],
];
export const STOCK_BOOK = xl(STOCK_ROWS(""), [60, 220, 90, 100]);

const PRICE_ROWS = (cups: string, flour: string): (string | number)[][] => [
  ["Code", "Item", "Price"],
  ["BC-301", "Paper cups 8oz (case of 500)", cups],
  ["KF-201", "Plain flour 25kg", flour],
  ["HP-101", "Pallet wrap 500mm", "£4.50"],
];
export const PRICE_V1 = xl(PRICE_ROWS("£18.00", "£13.90"), [80, 240, 90]);
export const PRICE_V2 = xl(PRICE_ROWS("£19.20", "£14.20"), [80, 240, 90]);
const PRICE_NOW = xl(PRICE_ROWS("£18.00", "£14.20"), [80, 240, 90]);
const PRICE_VERSIONS: Version[] = [
  { no: 1, at: at(2026, 11, 2, 10, 30), by: "Priya Shah", content: PRICE_V1 },
  { no: 2, at: at(2026, 12, 3, 16, 5), by: "Priya Shah", content: PRICE_V2 },
];

const ROTA_BOOK = xl(
  [
    ["Day", "Early (06:00)", "Late (14:00)"],
    ["Mon 07/12", "Sarah Patel", "Ben Turner"],
    ["Tue 08/12", "Ben Turner", "Sarah Patel"],
    ["Wed 09/12", "Sarah Patel", "Ben Turner"],
    ["Thu 10/12", "Ben Turner", "Sarah Patel"],
    ["Fri 11/12", "Sarah Patel", "Ben Turner"],
  ],
  [110, 140, 140],
);

/* ── Teams: the Operations Team, with its library ──────────────────── */

export const OPS_TEAM: TTeam = {
  id: "team-ops",
  name: "Operations Team",
  tile: "OT",
  library: LIB_PATH,
  files: [],
  channels: [
    { id: "ch-ops-general", name: "General", unread: 0, posts: [{ id: "ops-g1", from: WHO.daniel, subject: "Our files live here", text: "Everything the team works on goes in the Shared tab of its channel, so we all open the same file. Please don't keep your own copies.", time: at(2026, 11, 2, 9, 5), replies: [] }] },
    { id: "ch-ops-deliveries", name: "Deliveries", unread: 0, posts: [] },
    { id: "ch-ops-stock", name: "Stock", unread: 1, posts: [] },
  ],
};
export const SARAH_COUNT: TPost = { id: "ops-s1", from: WHO.sarahPatel, text: "Bay C count is done: 240 large cardboard boxes. Jordan, can you put it in the stock sheet, in this channel's Shared tab? Thanks.", time: NOW - 9 * 60_000, replies: [], mentions: [`jordan.miles@northfieldsupplies.example`] };

/** The OneDrive and the team library are on this PC from day one, as on a real work PC. */
const CLOUD_FOLDERS = [OD_DRAFTS, LIB_DELIV, LIB_STOCK, LIB_GENERAL];

/* ── 1. Folders that make sense ────────────────────────────────────── */

const L1_NEEDS: Needs = {
  folders: [DELIV, Y2026, LETTERS, ...CLOUD_FOLDERS],
  clear: [Y2025, `${LETTERS}/${HARLOW_LETTER}`],
  files: [
    file(`${DELIV}/${R25A}`, report([["DN-71204", "Harlow Packaging", "Cardboard boxes, large", 200, 200]]), at(2025, 12, 1, 17, 10)),
    file(`${DELIV}/${R25B}`, report([["DN-71388", "Kent Flour Mills", "Plain flour 25kg", 40, 40]]), at(2025, 12, 15, 16, 55)),
    file(`${DELIV}/${R26}`, REPORT_26, at(2026, 11, 27, 17, 2)),
    file(`${DELIV}/${R26COPY}`, REPORT_26, at(2026, 11, 27, 17, 3)),
    file(`${DELIV}/${HARLOW_LETTER}`, undefined, at(2026, 11, 26, 11, 40)),
    file(`${Y2026}/Delivery note DN-77805.pdf`, undefined, at(2026, 11, 27, 10, 14)),
    file(`${Y2026}/${DN_FILE}`, undefined, at(2026, 12, 2, 8, 51)),
    file(`${Y2026}/Delivery note DN-77816.pdf`, undefined, at(2026, 12, 3, 9, 26)),
  ],
};

export const FOLDERS_DO: DoIt = {
  format: "Tidy a real folder",
  intro: "Documents > Deliveries has last year's reports mixed in with this year's, a letter in the wrong place and the same report twice. Tidy it the way an office expects, without losing anything.",
  steps: [
    {
      kind: "sim",
      id: "m9-fold-new",
      say: "File Explorer is open on Documents > Deliveries. Make a new folder here for last year's reports: press New, then Folder, type 2025 and press Enter.",
      hints: ["New is at the far left of the bar along the top of File Explorer. A new folder appears with its name highlighted, ready to type over.", "Press New, then Folder. While it says New folder in blue, type 2025 and press Enter. Name a folder plainly for what goes in it."],
      didIt: "I pressed New, chose Folder, typed 2025 and pressed Enter.",
      done: "A folder for last year. Next, last year's reports go into it.",
      seed: { open: [`explorer:${DELIV}`], maximise: true, needs: L1_NEEDS },
      showMe: "explorer.new",
      perform: [{ action: "newFolder", arg: { in: DELIV, name: "2025" } }],
      commit: "auto",
      check: folderStep(),
    },
    {
      kind: "sim",
      id: "m9-fold-drag",
      say: `Drag last year's two reports, ${R25A} and ${R25B}, onto the 2025 folder. Press and hold on each one, move it onto 2025 and let go.`,
      hints: ["Dragging a file onto a folder moves it there. The folder lights up when you are over it: that is the moment to let go.", `Press and hold on ${R25A}, move the pointer onto the 2025 folder, and let go. Then do the same with ${R25B}. Leave this year's reports where they are.`],
      didIt: `I dragged ${R25A} onto 2025, then ${R25B}.`,
      done: "Moved, not copied: each report is in one place, and this year's work is easier to see.",
      showMe: `explorer.item.${R25A}`,
      perform: [
        { action: "dragItem", arg: { path: `${DELIV}/${R25A}`, to: Y2025 } },
        { action: "dragItem", arg: { path: `${DELIV}/${R25B}`, to: Y2025 } },
      ],
      commit: "auto",
      check: dragYearStep(),
    },
    {
      kind: "sim",
      id: "m9-fold-cut",
      say: `${HARLOW_LETTER} is a letter, so it belongs in Documents > Letters, not Deliveries. Move it with Cut and Paste: click it, press Ctrl+X, open Documents > Letters, and press Ctrl+V.`,
      hints: ["Cut takes a file to move it; Paste puts it down in the folder you are in. Until you paste, it stays where it was, looking faded.", "Click the letter once, press Ctrl+X (or Cut in the bar). Click Documents in the address bar, double-click Letters, then press Ctrl+V (or Paste)."],
      didIt: "I clicked the letter, pressed Ctrl+X, opened Documents > Letters and pressed Ctrl+V.",
      done: "In Letters with the other letters, and gone from Deliveries.",
      showMe: "explorer.cut",
      perform: [{ action: "move", arg: { path: `${DELIV}/${HARLOW_LETTER}`, to: LETTERS } }],
      commit: "auto",
      check: cutPasteStep(),
    },
    {
      kind: "sim",
      id: "m9-fold-sort",
      say: "Back in Documents > Deliveries, put the newest at the top: click the Date modified heading over the list. If the oldest comes first, click it again.",
      hints: ["The headings over the list (Name, Date modified, Type, Size) sort it. Clicking the same heading again turns it round.", "Go back to Deliveries (Back, or Documents > Deliveries). Click Date modified once. The newest should be at the top; if not, click it once more."],
      didIt: "I went back to Deliveries and clicked Date modified until the newest was at the top.",
      done: "Newest first: what came in today is at the top of the list.",
      showMe: "explorer.col.modified",
      perform: [
        { action: "navigate", arg: DELIV },
        { action: "sortBy", arg: { key: "modified", dir: "desc" } },
      ],
      commit: "auto",
      check: sortStep(),
    },
    {
      kind: "sim",
      id: "m9-fold-search",
      say: `Sarah needs delivery note ${DN}. Find it without opening every folder: in Deliveries, type 77812 in the search box at the top right, then double-click the delivery note to open it.`,
      hints: ["The search box looks in this folder and every folder inside it. A few letters or numbers of the name are enough.", `Click the box at the top right that says Search Deliveries, type 77812, and double-click Delivery note ${DN}.pdf in the results.`],
      didIt: `I typed 77812 in the search box and double-clicked Delivery note ${DN}.pdf.`,
      done: "Found it inside the 2026 folder without looking. Search does not mind capitals, so dn-77812 works too.",
      showMe: "explorer.search",
      perform: [{ action: "searchFor", arg: { in: DELIV, query: "77812", open: DN_FILE } }],
      commit: "auto",
      check: searchStep(),
    },
    {
      kind: "sim",
      id: "m9-fold-dup",
      say: `${R26COPY} is a copy of ${R26}. Delete the copy, the one ending (1), and keep the original.`,
      hints: ["(1) on the end of a name means Windows made a copy. Open both if you are not sure they match.", `In Deliveries (clear the search box first), click ${R26COPY} once and press Delete. It goes to the Recycle Bin, so it can come back.`],
      didIt: `I cleared the search, clicked ${R26COPY} and pressed Delete.`,
      done: "One report, in one place. The copy waits in the Recycle Bin in case.",
      showMe: `explorer.item.${R26COPY}`,
      perform: [
        { action: "searchFor", arg: { in: DELIV, query: "" } },
        { action: "delete", arg: `${DELIV}/${R26COPY}` },
      ],
      commit: "auto",
      check: duplicateStep(),
    },
  ],
};

/* ── 2. File names you can find again ──────────────────────────────── */

const PO_PAPER: PaperDoc = {
  label: "PO 3312",
  title: "Purchase order PO 3312 to Kent Flour Mills",
  body: (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ borderBottom: "1.5px solid #1d2026", paddingBottom: 5 }}>
        <div style={{ fontWeight: 800, fontSize: "0.78em", letterSpacing: "0.1em", color: "#4a4f57" }}>PURCHASE ORDER</div>
        <div style={{ fontWeight: 800, fontSize: "1.05em" }}>NORTHFIELD SUPPLIES</div>
        <div style={{ fontSize: "0.82em", color: "#4a4f57" }}>Unit 2, Abbey Trade Park, Leicester LE4 5AA</div>
      </div>
      <span>
        Order number <b>PO 3312</b>
      </span>
      <span>
        Date <b>02/12/2026</b>
      </span>
      <span>Supplier: Kent Flour Mills</span>
      <span style={{ fontSize: "0.9em" }}>Plain flour 25kg, 40 bags at £14.20</span>
      <span style={{ fontSize: "0.82em", color: "#4a4f57" }}>Please quote the order number on your invoice.</span>
    </div>
  ),
};
const KENT_PAPER: PaperDoc = { label: "Order 4410", title: "Order 4410 for Kent Bakery", body: <OrderForm d={{ order: "4410", date: "30/11/2026", customer: "Kent Bakery", lines: [{ item: "Plain flour 25kg", qty: 20, price: "£14.20", total: "£284.00" }, { item: "Strong bread flour 16kg", qty: 8, price: "£11.40", total: "£91.20" }], total: "£375.20" }} /> };
const LETTER_PAPER: PaperDoc = {
  label: "Letter",
  title: "Printed letter to Bright Cafe",
  body: (
    <div style={{ display: "grid", gap: 5 }}>
      <div style={{ fontWeight: 800, color: "#1f4e79" }}>Northfield Supplies</div>
      <span>28 November 2026</span>
      <span>Bright Cafe, 4 Market Place, Leicester LE1 5GG</span>
      <span>Dear Mr Price,</span>
      <b>Paper cup prices from 1 January</b>
      <span style={{ fontSize: "0.9em" }}>From 1 January 2027, our 8oz paper cups will cost £19.20 a case.</span>
    </div>
  ),
};

export const PO_NAME: NameSpec = { want: "2026-12-02 Purchase order PO 3312.pdf", date: "2026-12-02", dateSays: "2 December 2026", doc: "the purchase order", words: "Purchase order PO 3312" };
export const KENT_NAME: NameSpec = { want: "2026-11-30 Kent Bakery order.xlsx", date: "2026-11-30", dateSays: "30 November 2026", doc: "Kent Bakery's order", words: "Kent Bakery order" };
export const LETTER_NAME: NameSpec = { want: "2026-11-28 Letter to Bright Cafe.docx", date: "2026-11-28", dateSays: "28 November 2026", doc: "the letter", words: "Letter to Bright Cafe" };

const L2_NEEDS: Needs = {
  folders: [TO_FILE, ...CLOUD_FOLDERS],
  clear: [`${TO_FILE}/${PO_NAME.want}`, `${TO_FILE}/${KENT_NAME.want}`, `${TO_FILE}/${LETTER_NAME.want}`],
  files: [
    file(`${TO_FILE}/scan002.pdf`, undefined, at(2026, 12, 2, 15, 12)),
    file(`${TO_FILE}/Kent order FINAL v2.xlsx`, xl([["Order no", "Date", "Customer", "Item", "Qty"], [4410, "30/11/2026", "Kent Bakery", "Plain flour 25kg", 20], [4410, "30/11/2026", "Kent Bakery", "Strong bread flour 16kg", 8]], [80, 100, 120, 190, 50]), at(2026, 12, 3, 8, 40)),
    file(`${TO_FILE}/Document1.docx`, doc(["28 November 2026", "Bright Cafe", "4 Market Place, Leicester LE1 5GG", "", "Dear Mr Price,", "Paper cup prices from 1 January", "From 1 January 2027, our 8oz paper cups will cost £19.20 a case."]), at(2026, 12, 1, 11, 47)),
  ],
};

export const NAMES_DO: DoIt = {
  format: "Name it so anyone can find it",
  intro: "Three files in Documents > To file have names nobody could search for. The paperwork for each is on your desk. Give each one the house name: the date on the paper, year first, then what it is. The ending stays as it is.",
  steps: [
    {
      kind: "sim",
      id: "m9-name-f2",
      say: "scan002.pdf is the purchase order on your desk. Rename it with F2: click it once, press F2, and type the house name: the date on the order, year first, then Purchase order PO 3312.",
      hints: ["The house rule: the date written year-month-day with dashes, a space, then a few words. 2 December 2026 is 2026-12-02. File Explorer keeps .pdf on the end for you.", `Click scan002.pdf once, press F2, type ${PO_NAME.want.replace(/\.pdf$/, "")} and press Enter.`],
      didIt: `I clicked scan002.pdf, pressed F2, typed ${PO_NAME.want.replace(/\.pdf$/, "")} and pressed Enter.`,
      done: "Anyone searching for 3312, or looking down the folder by date, finds it now.",
      seed: { open: [`explorer:${TO_FILE}`], maximise: true, needs: L2_NEEDS },
      showMe: "explorer.item.scan002.pdf",
      perform: [{ action: "rename", arg: { path: `${TO_FILE}/scan002.pdf`, to: PO_NAME.want, via: "F2" } }],
      commit: "auto",
      check: renameStep("scan002.pdf", PO_NAME, "F2"),
      paper: [PO_PAPER],
    },
    {
      kind: "sim",
      id: "m9-name-menu",
      say: "Kent order FINAL v2.xlsx is Kent Bakery's order, on your desk. Rename it from the right-click menu: right-click it, choose Rename, and type the date on the order, year first, then Kent Bakery order.",
      hints: ["FINAL and v2 say nothing about what the file is. The date on the order and the words Kent Bakery order do. The Rename button in the right-click menu is the box with an I in it.", `Right-click Kent order FINAL v2.xlsx, choose Rename, type ${KENT_NAME.want.replace(/\.xlsx$/, "")} and press Enter.`],
      didIt: `I right-clicked Kent order FINAL v2.xlsx, chose Rename, typed ${KENT_NAME.want.replace(/\.xlsx$/, "")} and pressed Enter.`,
      done: "No FINAL, no v2: the date says which order it is.",
      showMe: "explorer.item.Kent order FINAL v2.xlsx",
      perform: [{ action: "rename", arg: { path: `${TO_FILE}/Kent order FINAL v2.xlsx`, to: KENT_NAME.want, via: "menu" } }],
      commit: "auto",
      check: renameStep("Kent order FINAL v2.xlsx", KENT_NAME, "menu"),
      paper: [KENT_PAPER],
    },
    {
      kind: "sim",
      id: "m9-name-any",
      say: "Document1.docx is the letter to Bright Cafe on your desk. Rename it any way you like: the date on the letter, year first, then Letter to Bright Cafe.",
      hints: ["Use the date the letter is dated, not today's. Rename with F2, the right-click menu, or Rename in the bar.", `Click Document1.docx, press F2, type ${LETTER_NAME.want.replace(/\.docx$/, "")} and press Enter.`],
      didIt: `I clicked Document1.docx, chose Rename, typed ${LETTER_NAME.want.replace(/\.docx$/, "")} and pressed Enter.`,
      done: "Three house names. Look at the folder: they list in date order by themselves.",
      showMe: "explorer.item.Document1.docx",
      perform: [{ action: "rename", arg: { path: `${TO_FILE}/Document1.docx`, to: LETTER_NAME.want } }],
      commit: "auto",
      check: renameStep("Document1.docx", LETTER_NAME, "any"),
      paper: [LETTER_PAPER],
    },
    {
      kind: "order",
      id: "m9-name-order",
      say: "File Explorer lists names in A to Z order. Put these four in the order it lists them, top to bottom. Drag them, or use the arrows.",
      hints: ["A to Z on a name starting with a date means: compare the year first, then the month, then the day.", "2025 comes before 2026. In 2026, November (11) comes before December (12). That is why the year goes first."],
      didIt: "I put them in order: 2025-12-15, then 2026-01-09, then 2026-11-28, then 2026-12-02.",
      done: "Year first sorts by date all by itself. Day first would have mixed the years up.",
      items: ["2025-12-15 Delivery report.xlsx", "2026-01-09 Delivery report.xlsx", "2026-11-28 Letter to Bright Cafe.docx", "2026-12-02 Purchase order PO 3312.pdf"],
      check: (got) => {
        const want = ["2025-12-15 Delivery report.xlsx", "2026-01-09 Delivery report.xlsx", "2026-11-28 Letter to Bright Cafe.docx", "2026-12-02 Purchase order PO 3312.pdf"];
        if (want.every((w, i) => got[i] === w)) return { status: "pass" };
        const i = want.findIndex((w, j) => got[j] !== w);
        return { status: "fail", reason: `"${got[i]}" is not number ${i + 1}. Read the start of each name: the year, then the month, then the day.` };
      },
    },
  ],
};

/* ── 3. OneDrive, SharePoint and Teams ─────────────────────────────── */

const L3_NEEDS: Needs = {
  folders: [DELIV, LIB_DELIV, LIB_STOCK, LIB_GENERAL, OD_DRAFTS, "Documents/Stock"],
  clear: [`${LIB_DELIV}/${REPORT_1203}`, `${OD_DRAFTS}/${NOTES}`],
  files: [
    file(`${DELIV}/${REPORT_1203}`, report([["DN-77816", "Harlow Packaging", "Parcel tape (pack of 36)", 86, 86], ["DN-77819", "Ashby Foods", "Napkins", 30, 28]]), at(2026, 12, 3, 17, 5)),
    file(`${LIB_STOCK}/${NOTES}`, doc(["My notes on the count", "Bay C: count by the layer.", "Ask Sarah about the bread flour."]), at(2026, 12, 3, 15, 20), { meta: { by: "Jordan Miles" } }),
    file(STOCK_LIVE, STOCK_BOOK, at(2026, 12, 3, 16, 40), { meta: { by: "Sarah Patel" } }),
    file(STOCK_LOCAL, STOCK_BOOK, at(2026, 12, 1, 9, 12)),
    file(`${LIB_DELIV}/2026-12-02 Delivery report.xlsx`, REPORT_26, at(2026, 12, 2, 17, 1), { meta: { by: "Ben Turner" } }),
    file(PRICE_LIST, PRICE_NOW, at(2026, 12, 4, 9, 2), { meta: { by: "Daniel Okafor", versions: PRICE_VERSIONS } }),
  ],
  teams: { teams: [OPS_TEAM], posts: [{ channelId: "ch-ops-stock", post: SARAH_COUNT }] },
};

export const PLACES_DO: DoIt = {
  format: "Put files where they belong",
  intro: "Your work files live in three places: this PC, your OneDrive, and the team's library on SharePoint, which Teams shows too. Put two files in the right place, type a count into the one stock sheet the team shares, and bring back yesterday's price list.",
  steps: [
    {
      kind: "sim",
      id: "m9-place-up",
      say: `${REPORT_1203} is only on this PC, but the team needs it. Move it into the team's library: in File Explorer, cut it from Documents > Deliveries and paste it into Northfield Supplies > Operations Team - Documents > Deliveries.`,
      hints: ["Northfield Supplies, in File Explorer's left-hand list, is the team's SharePoint library synced to this PC. A file put there is on the team site for everyone.", "Click the report, press Ctrl+X. In the left-hand list click Northfield Supplies, then double-click Operations Team - Documents, then Deliveries, and press Ctrl+V."],
      didIt: "I cut the report from Documents > Deliveries, opened Northfield Supplies > Operations Team - Documents > Deliveries and pasted it.",
      done: "On the team site now: the green tick says it is synced, and the team can open it.",
      seed: { open: [`explorer:${DELIV}`], maximise: true, closeExcel: true, needs: L3_NEEDS },
      showMe: "explorer.nav.Northfield Supplies",
      perform: [{ action: "move", arg: { path: `${DELIV}/${REPORT_1203}`, to: LIB_DELIV } }],
      commit: "auto",
      check: placeStep(REPORT_1203, DELIV, LIB_DELIV, { why: "Delivery reports go in the team's Deliveries folder: Northfield Supplies > Operations Team - Documents > Deliveries.", onedrive: "OneDrive is yours alone: nobody else can open it there. The team's files go in Northfield Supplies > Operations Team - Documents > Deliveries.", pc: "Only you can open it there. Put it in Northfield Supplies > Operations Team - Documents > Deliveries." }),
    },
    {
      kind: "sim",
      id: "m9-place-down",
      say: `Your own rough notes, ${NOTES}, are in the team's Stock folder, where everyone sees them. Move them into your OneDrive, in Drafts: cut them from Northfield Supplies > Operations Team - Documents > Stock and paste them into OneDrive - Northfield Supplies > Drafts.`,
      hints: ["Notes only you need go in your OneDrive: kept safe online, private until you share them.", `Open Northfield Supplies > Operations Team - Documents > Stock, click ${NOTES}, press Ctrl+X. Click OneDrive - Northfield Supplies in the left-hand list, double-click Drafts, press Ctrl+V.`],
      didIt: `I cut ${NOTES} from the team's Stock folder and pasted it into OneDrive > Drafts.`,
      done: "Private again, and the team's folder only has the team's files.",
      showMe: "explorer.nav.OneDrive - Northfield Supplies",
      perform: [{ action: "move", arg: { path: `${LIB_STOCK}/${NOTES}`, to: OD_DRAFTS } }],
      commit: "auto",
      check: placeStep(NOTES, LIB_STOCK, OD_DRAFTS, { why: `Your drafts go in your OneDrive, in Drafts: OneDrive - Northfield Supplies > Drafts.`, library: "That is still on the team site, where everyone sees it. Your own notes go in OneDrive - Northfield Supplies > Drafts.", pc: "That is only on this PC: if it breaks, they are gone. Put them in OneDrive - Northfield Supplies > Drafts." }),
    },
    {
      kind: "sim",
      id: "m9-place-teams",
      say: `Sarah has posted the Bay C count in Teams. Open the team's stock sheet from Teams: Operations Team > Stock > Shared > ${STOCK_NAME}. Type ${STOCK_COUNT} in ${STOCK_CELL} (Counted, Bay C cardboard boxes) and press Ctrl+S.`,
      hints: [`The Shared tab of a channel shows the team's library, so this is the one sheet everyone uses. The old ${STOCK_NAME} in Documents > Stock is a copy only you can see.`, `In Teams, choose Teams on the left, then Stock under Operations Team, then the Shared tab at the top. Click ${STOCK_NAME}. In Excel click ${STOCK_CELL}, type ${STOCK_COUNT}, press Enter, then Ctrl+S.`],
      didIt: `I opened Operations Team > Stock > Shared in Teams, opened ${STOCK_NAME}, typed ${STOCK_COUNT} in ${STOCK_CELL} and pressed Ctrl+S.`,
      done: "In the team's sheet: Sarah sees 240 the moment she opens it, wherever she opens it from.",
      seed: { open: ["teams"], maximise: true, closeExcel: true, needs: { files: [file(STOCK_LIVE, STOCK_BOOK, at(2026, 12, 3, 16, 40), { meta: { by: "Sarah Patel" } }), file(STOCK_LOCAL, STOCK_BOOK, at(2026, 12, 1, 9, 12))], teams: { teams: [OPS_TEAM], posts: [{ channelId: "ch-ops-stock", post: SARAH_COUNT }] } } },
      showMe: "teams.channel.tab.files",
      perform: [
        { action: "openTeamFile", arg: { channel: "ch-ops-stock", name: STOCK_NAME } },
        { action: "typeCell", arg: { cell: STOCK_CELL, text: STOCK_COUNT } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: liveSheetStep(),
    },
    {
      kind: "sim",
      id: "m9-place-version",
      say: "Daniel saved over the price list by mistake this morning: cups went back to £18.00. In Edge, open Operations Team (in the favourites), then General. Tick Price list.xlsx, press Version history, and Restore yesterday's version, from 16:05 by Priya Shah.",
      hints: ["Version history keeps every save of a file in OneDrive or SharePoint, with when and who. View opens one to read; Restore makes it the current one again, keeping the rest.", "In Edge choose Operations Team in the favourites bar, then click General. Click the round tick beside Price list.xlsx, press Version history, then the ... beside version 2.0 (Priya Shah, yesterday 16:05) and choose Restore."],
      didIt: "I opened the Operations Team library in Edge, went into General, ticked Price list.xlsx, opened Version history and restored version 2.0 from yesterday.",
      done: "Yesterday's prices are back, and this morning's version is still in the list in case.",
      seed: { open: [`edge:${LIB_URL}`], maximise: true, closeExcel: true, needs: { folders: [LIB_GENERAL], files: [file(PRICE_LIST, PRICE_NOW, at(2026, 12, 4, 9, 2), { meta: { by: "Daniel Okafor", versions: PRICE_VERSIONS } })] } },
      showMe: "edge.fav.Operations Team",
      perform: [
        { action: "webGo", arg: { place: "library", folder: "General" } },
        { action: "webSelect", arg: "Price list.xlsx" },
        { action: "webCmd", arg: "versions" },
        { action: "versionView", arg: 2 },
        { action: "versionRestore", arg: 2 },
      ],
      commit: "auto",
      check: restoreStep(2, PRICE_V2, { 1: "That brought back version 1.0, from 2 November: flour is £13.90 in it, the old price. Open Version history again and Restore yesterday's, 2.0 by Priya Shah at 16:05." }),
    },
  ],
};

/* ── 4. A link or a copy ───────────────────────────────────────────── */

const RITA = { name: "Rita Fenwick", address: WHO.rita };
const TOM_REID = { name: "Tom Reid", address: WHO.tomReid };
const SIG = { priya: "Priya Shah\nAccounts | Northfield Supplies\n01632 960 405" };

export const PRIYA_ASK = msg({ id: "m9-priya-stock", from: MAIL_PEOPLE.priya, subject: "Stock sheet for December", time: NOW - 14 * 60_000, body: `Hi Jordan,\n\nCan you send me the December stock sheet? I need to put the prices in for the stock check.\n\nThanks,\nPriya\n\n${SIG.priya}` });
export const TOM_ASK = msg({ id: "m9-tom-stock", from: MAIL_PEOPLE.tom, subject: "What you're holding of ours", time: NOW - 11 * 60_000, body: "Hello Jordan,\n\nCould you send me what you're holding of our products? A PDF is fine, I need it for our records.\n\nKind regards,\nTom Hale\nHarlow Packaging" });
export const TOMR_ASK = msg({ id: "m9-tomr-route", from: TOM_REID, subject: "Monday's route", time: NOW - 8 * 60_000, body: "Hi Jordan,\n\nCan you send me Monday's delivery route? I just need to look at it, Daniel does the changes.\n\nCheers,\nTom" });
export const RITA_ASK = msg({ id: "m9-rita-refund", from: RITA, subject: "Refund for order 4405", time: NOW - 5 * 60_000, body: "Dear Jordan,\n\nThank you for sorting out the refund on the phone. Could you put it in writing for me, please?\n\nBest wishes,\nRita Fenwick\nOak Street Deli" });

const L4_FILES: FileNeed[] = [
  file(STOCK_LIVE, STOCK_BOOK, at(2026, 12, 3, 16, 40), { meta: { by: "Sarah Patel" } }),
  file(HARLOW_PDF, undefined, NOW - 40 * 60_000, { meta: { by: "Jordan Miles" } }),
  file(ROUTE, xl([["Stop", "Customer", "Town", "Time"], [1, "Kent Bakery", "Leicester", "07:30"], [2, "Oak Street Deli", "Oadby", "08:15"], [3, "Bright Cafe", "Leicester", "09:00"]], [60, 160, 110, 70]), NOW - 50 * 60_000, { meta: { by: "Daniel Okafor" } }),
  file(REFUND_DOCX, doc(["3 December 2026", "Oak Street Deli", "Dear Ms Fenwick,", "Refund for order 4405", "We have refunded £42.60 to your account for the napkins that arrived damaged."]), NOW - 30 * 60_000, { meta: { by: "Jordan Miles" } }),
  file(REFUND_PDF, undefined, NOW - 28 * 60_000),
  file(STOCK_LOCAL, STOCK_BOOK, at(2026, 12, 1, 9, 12)),
];
const L4_NEEDS = (m: ReturnType<typeof msg>): Needs => ({ folders: [LIB_STOCK, LIB_DELIV, OD_DRAFTS, LETTERS], files: L4_FILES, messages: [m], contacts: [{ ...RITA, lastUsed: NOW - 86_400_000, detail: "Oak Street Deli" }, { ...TOM_REID, lastUsed: NOW - 3 * 86_400_000, detail: "Delivery Driver" }] });
const replySay = (who: string) => `Open ${who}'s email in Outlook and press Reply.`;

/* Each email: judged once it goes, and kept back at Send while it is wrong. */
const SEND_PRIYA: SendSpec = {
  mode: "reply",
  source: { id: PRIYA_ASK.id, desc: "Priya's email", sender: WHO.priya },
  want: { to: [WHO.priya] },
  path: STOCK_LIVE,
  how: "link",
  access: ["recipientsEdit"],
  says: {
    missing: `Nothing went with it. Reply again, and attach ${STOCK_NAME} from Suggested files.`,
    copyNotLink: `That attached a copy. Priya's prices would go into her copy, and the team's sheet would never get them. Attach ${STOCK_NAME} from Suggested files, so it goes as a link.`,
    access: {
      orgEdit: "The link said Anyone in my organisation can edit: anyone at Northfield who got it could change the stock sheet. Priya is the one who needs it: open the chip's menu, Manage access, Recipients can edit.",
      orgView: "The link let anyone at Northfield read it, and Priya could not put her prices in. Open the chip's menu, Manage access, Recipients can edit.",
      recipientsView: "Recipients can view means Priya can read it but cannot put her prices in. Choose Recipients can edit.",
    },
    wrongFile: { [STOCK_LOCAL]: `That was the old copy of ${STOCK_NAME} on this PC, attached as a copy. Priya needs the team's one: attach it from Suggested files.`, "2026-12-03 Harlow stock.pdf": "That PDF has only Harlow's rows, and nobody can type prices into a PDF. Send the stock sheet itself, as a link." },
    held: {
      missing: `Nothing is attached yet. Attach ${STOCK_NAME} from Suggested files, then press Send.`,
      copyNotLink: `This is a copy. Priya's prices would go into her copy, and the team's sheet would never get them. Take it off (the small x on it), then attach ${STOCK_NAME} from Suggested files, so it goes as a link.`,
      access: {
        orgEdit: "The link says Anyone in my organisation can edit: anyone at Northfield who got it could change the stock sheet. Priya is the one who needs it: open the chip's menu, Manage access, Recipients can edit.",
        orgView: "The link lets anyone at Northfield read it, and Priya could not put her prices in. Open the chip's menu, Manage access, Recipients can edit.",
      },
      wrongFile: { [STOCK_LOCAL]: `That is the old copy of ${STOCK_NAME} on this PC, attached as a copy. Priya needs the team's one: take it off (the small x on it), then attach it from Suggested files.`, "2026-12-03 Harlow stock.pdf": `That PDF has only Harlow's rows, and nobody can type prices into a PDF. Take it off (the small x on it), then attach ${STOCK_NAME} from Suggested files, as a link.` },
    },
  },
};
const SEND_TOM: SendSpec = {
  mode: "reply",
  source: { id: TOM_ASK.id, desc: "Tom's email", sender: WHO.tomHale },
  want: { to: [WHO.tomHale] },
  path: HARLOW_PDF,
  how: "copy",
  says: {
    missing: "Nothing went with it. Reply again and attach 2026-12-03 Harlow stock.pdf as a copy.",
    linkNotCopy: "That sent a link. Tom works at Harlow Packaging, outside Northfield: a link to our files will not open for him. On the chip's menu choose Attach as a copy.",
    wrongFile: { [STOCK_NAME]: "That is the whole stock sheet, with every supplier's numbers in it. Tom only gets Harlow's: 2026-12-03 Harlow stock.pdf, as a copy." },
    held: {
      missing: "Nothing is attached yet. Attach 2026-12-03 Harlow stock.pdf, choose Attach as a copy on the chip's menu, then press Send.",
      linkNotCopy: "This is a link. Tom works at Harlow Packaging, outside Northfield: a link to our files will not open for him. On the chip's menu choose Attach as a copy.",
      wrongFile: { [STOCK_NAME]: "That is the whole stock sheet, with every supplier's numbers in it. Tom only gets Harlow's: take it off (the small x on it), then attach 2026-12-03 Harlow stock.pdf, as a copy." },
    },
  },
};
const SEND_TOMR: SendSpec = {
  mode: "reply",
  source: { id: TOMR_ASK.id, desc: "Tom Reid's email", sender: WHO.tomReid },
  want: { to: [WHO.tomReid] },
  path: ROUTE,
  how: "link",
  access: ["recipientsView"],
  says: {
    missing: "Nothing went with it. Reply again and attach 2026-12-07 Delivery route.xlsx from Suggested files.",
    copyNotLink: "That attached a copy, which would not change when Daniel changes the route. Attach it from Suggested files, so Tom always sees the latest.",
    access: {
      recipientsEdit: "Recipients can edit lets Tom change the route, and he only needs to look. Choose Recipients can view.",
      orgEdit: "Anyone in my organisation can edit lets anyone at Northfield change the route. Choose Recipients can view.",
      orgView: "That lets anyone at Northfield open it. Only Tom needs it: choose Recipients can view.",
    },
    held: {
      missing: "Nothing is attached yet. Attach 2026-12-07 Delivery route.xlsx from Suggested files, then press Send.",
      copyNotLink: "This is a copy, which would not change when Daniel changes the route. Take it off (the small x on it), then attach it from Suggested files, so Tom always sees the latest.",
    },
  },
};
const SEND_RITA: SendSpec = {
  mode: "reply",
  source: { id: RITA_ASK.id, desc: "Rita's email", sender: WHO.rita },
  want: { to: [WHO.rita] },
  path: REFUND_PDF,
  how: "copy",
  says: {
    missing: "Nothing went with it. Reply again and attach the refund letter PDF from Documents > Letters.",
    wrongFile: { "Refund letter to Oak Street Deli.docx": "That is the Word draft from your OneDrive. A customer gets the finished letter as a PDF, attached: 2026-12-03 Refund letter to Oak Street Deli.pdf in Documents > Letters." },
    held: {
      missing: "Nothing is attached yet. Attach the refund letter PDF from Documents > Letters, then press Send.",
      wrongFile: { "Refund letter to Oak Street Deli.docx": "That is the Word draft from your OneDrive. A customer gets the finished letter as a PDF, attached: take it off (the small x on it), then attach 2026-12-03 Refund letter to Oak Street Deli.pdf from Documents > Letters." },
    },
  },
};

export const SEND_DO: DoIt = {
  format: "A link or a copy",
  intro: "Four people have asked for a file. A colleague who works on the file gets a link to the one file; someone outside Northfield, or anything that must stay as it was sent, gets a copy. Answer each email the right way.",
  steps: [
    {
      kind: "sim",
      id: "m9-send-priya",
      say: `${replySay("Priya")} Attach the team's ${STOCK_NAME} as a link: Attach file, then ${STOCK_NAME} under Suggested files. Open the chip's menu, Manage access, and choose Recipients can edit. Then Send.`,
      hints: ["A link opens the one file in the team's library, so Priya's prices go straight into the team's sheet. Read who the link works for on the chip, under its name.", `Reply, then Attach file and ${STOCK_NAME} at the top of the list. Press the small arrow on the chip, Manage access, Recipients can edit. Press Send.`],
      didIt: `I replied to Priya, attached ${STOCK_NAME} from Suggested files as a link, set Manage access to Recipients can edit and pressed Send.`,
      done: "Priya can open and change the one stock sheet, and nobody else gets in through that link.",
      seed: { open: ["outlook"], maximise: true, closeExcel: true, needs: L4_NEEDS(PRIYA_ASK) },
      showMe: `outlook.msg.${PRIYA_ASK.id}`,
      perform: [
        { action: "openMail", arg: PRIYA_ASK.id },
        { action: "reply" },
        { action: "attachCloud", arg: STOCK_NAME },
        { action: "cloudAccess", arg: { name: STOCK_NAME, access: "recipientsEdit" } },
        { action: "typeBody", arg: "Hi Priya, here is the stock sheet. You can put the prices straight in." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: sendStep(SEND_PRIYA),
      holdSend: sendHold(SEND_PRIYA),
    },
    {
      kind: "sim",
      id: "m9-send-tom",
      say: `Tom Hale at Harlow Packaging, a supplier, wants what we hold of his products. ${replySay("Tom")} Attach 2026-12-03 Harlow stock.pdf from Suggested files, then on the chip's menu choose Attach as a copy. Send.`,
      hints: ["Tom is outside Northfield, so he cannot open links to our files. He gets his own copy to keep: the PDF of just his rows.", "Reply, Attach file, 2026-12-03 Harlow stock.pdf. On the chip, press the small arrow and choose Attach as a copy: the cloud on the icon goes and the size shows. Send."],
      didIt: "I replied to Tom, attached 2026-12-03 Harlow stock.pdf, chose Attach as a copy and pressed Send.",
      done: "Tom has his own copy of his rows, and no way into our files.",
      seed: { open: ["outlook"], maximise: true, needs: L4_NEEDS(TOM_ASK) },
      showMe: `outlook.msg.${TOM_ASK.id}`,
      perform: [
        { action: "openMail", arg: TOM_ASK.id },
        { action: "reply" },
        { action: "attachCloud", arg: "2026-12-03 Harlow stock.pdf" },
        { action: "attachCopy", arg: "2026-12-03 Harlow stock.pdf" },
        { action: "typeBody", arg: "Hello Tom, attached is what we hold of your products today." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: sendStep(SEND_TOM),
      holdSend: sendHold(SEND_TOM),
    },
    {
      kind: "sim",
      id: "m9-send-tomr",
      say: `Tom Reid, our driver, wants to look at Monday's route. ${replySay("Tom Reid")} Attach 2026-12-07 Delivery route.xlsx as a link, and set Manage access to Recipients can view. Send.`,
      hints: ["Tom Reid works here, so a link is right. He only needs to look, and Daniel makes the changes, so he gets view, not edit.", "Reply, Attach file, 2026-12-07 Delivery route.xlsx. Chip's arrow, Manage access, Recipients can view. Send."],
      didIt: "I replied to Tom Reid, attached the route as a link, set Recipients can view and pressed Send.",
      done: "He sees the latest route, and cannot change it by mistake.",
      seed: { open: ["outlook"], maximise: true, needs: L4_NEEDS(TOMR_ASK) },
      showMe: `outlook.msg.${TOMR_ASK.id}`,
      perform: [
        { action: "openMail", arg: TOMR_ASK.id },
        { action: "reply" },
        { action: "attachCloud", arg: "2026-12-07 Delivery route.xlsx" },
        { action: "cloudAccess", arg: { name: "2026-12-07 Delivery route.xlsx", access: "recipientsView" } },
        { action: "typeBody", arg: "Hi Tom, here is Monday's route." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: sendStep(SEND_TOMR),
      holdSend: sendHold(SEND_TOMR),
    },
    {
      kind: "sim",
      id: "m9-send-rita",
      say: `Rita Fenwick at Oak Street Deli, a customer, wants her refund in writing. ${replySay("Rita")} Attach the finished PDF as a copy: Attach file, Browse this computer, Documents > Letters > 2026-12-03 Refund letter to Oak Street Deli.pdf. Send.`,
      hints: ["A customer outside Northfield gets a copy, and a PDF: it looks the same on any computer and cannot be changed by mistake.", "Reply, Attach file, Browse this computer. Open Documents, then Letters, choose 2026-12-03 Refund letter to Oak Street Deli.pdf and press Open. Send."],
      didIt: "I replied to Rita, attached the refund letter PDF from Documents > Letters and pressed Send.",
      done: "Rita has the letter to keep, exactly as it was written.",
      seed: { open: ["outlook"], maximise: true, needs: L4_NEEDS(RITA_ASK) },
      showMe: `outlook.msg.${RITA_ASK.id}`,
      perform: [
        { action: "openMail", arg: RITA_ASK.id },
        { action: "reply" },
        { action: "attachFile", arg: REFUND_PDF },
        { action: "typeBody", arg: "Dear Ms Fenwick, please find our letter about your refund attached." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: sendStep(SEND_RITA),
      holdSend: sendHold(SEND_RITA),
    },
  ],
};

/* ── 5. Who can see it ─────────────────────────────────────────────── */

const ORG_EDIT_LINK: Sharing = { people: [], links: [{ id: "lnk-hours", scope: "org", role: "edit", at: at(2026, 12, 1, 10, 4), by: "Jordan Miles" }] };
const STOCK_SHARED: Sharing = {
  people: [
    { address: WHO.priya, name: "Priya Shah", role: "edit", at: at(2026, 11, 2, 9, 0) },
    { address: WHO.tomReid, name: "Tom Reid", role: "view", at: at(2026, 11, 9, 8, 0) },
    { address: WHO.kai, name: "Kai Morgan", role: "edit", at: at(2026, 10, 12, 7, 30) },
  ],
  links: [],
};

export const SHARE_DO: DoIt = {
  format: "Share it with exactly the right people",
  intro: "Sharing decides who can open a file and whether they can change it. Share with the people named and nobody else, give the least they need, and take access away when someone leaves.",
  steps: [
    {
      kind: "sim",
      id: "m9-share-rota",
      say: "Emma Clarke in HR and Tom Reid, our driver, need to read next week's rota, not change it. In File Explorer, right-click 2026-12-07 Warehouse rota.xlsx, choose Share, add Emma Clarke and Tom Reid, set Can view, and press Send.",
      hints: ["Type a name and pick the person from the list: check the job under the name. There are two Toms here, and only one is our driver.", "Right-click the rota, Share. Type Emma, pick Emma Clarke (HR Advisor). Type Tom, pick Tom Reid (Delivery Driver). Change Can edit to Can view, then Send."],
      didIt: "I right-clicked the rota, chose Share, added Emma Clarke and Tom Reid, set Can view and pressed Send.",
      done: "Two people, by name, who can read it and not change it. Nobody else got in.",
      seed: { open: [`explorer:${LIB_GENERAL}`], maximise: true, closeExcel: true, needs: { folders: [LIB_GENERAL], files: [file(ROTA, ROTA_BOOK, at(2026, 12, 3, 14, 20), { meta: { by: "Sarah Patel", share: { people: [], links: [] } } })] } },
      showMe: "explorer.item.2026-12-07 Warehouse rota.xlsx",
      perform: [
        { action: "explorerShare", arg: ROTA },
        { action: "sharePeople", arg: { people: [{ type: "Emma", name: "Emma Clarke" }, { type: "Tom R", name: "Tom Reid" }], role: "view", message: "Next week's rota, for your planning." } },
      ],
      commit: "auto",
      check: accessStep(
        {
          path: ROTA,
          want: { [WHO.emma]: "view", [WHO.tomReid]: "view" },
          never: { [WHO.tomHale]: "You shared the rota with Tom Hale at Harlow Packaging, a supplier, not Tom Reid our driver. In the Share box press ..., Manage access, and remove Tom Hale. Then share with Tom Reid (Delivery Driver)." },
          noWideLinks: true,
          what: "the rota",
        },
        (missing) => (missing.length ? `Now add ${missing.join(" and ")} too, Can view, and Send.` : undefined),
      ),
    },
    {
      kind: "sim",
      id: "m9-share-link",
      say: "Christmas opening hours.docx, in your OneDrive's Drafts, has a link that lets anyone at Northfield edit it. Sarah Patel, our warehouse supervisor, is the one who needs to edit it. Open its Share box, delete that link in Manage access, then share it with Sarah Patel, Can edit.",
      hints: ["Manage access is on the ... menu at the top of the Share box. It lists every link: a People in Northfield Supplies link lets the whole company in. Two Sarahs come up when you type Sarah: check the job.", "Right-click the file, Share. Press ..., Manage access. Press ... beside the People in Northfield Supplies link, Delete link. Press the back arrow, type Sarah, pick Sarah Patel (Warehouse Supervisor), keep Can edit, Send."],
      didIt: "I opened the Share box, deleted the company-wide link in Manage access, went back and shared with Sarah Patel, Can edit.",
      done: "Only Sarah can edit it now. The link that let in the whole company has stopped working.",
      seed: { open: [`explorer:${OD_DRAFTS}`], maximise: true, needs: { folders: [OD_DRAFTS], files: [file(HOURS, doc(["Christmas opening hours", "Wednesday 23 December: 07:00 to 16:00", "Thursday 24 December: 07:00 to 12:00", "Closed 25 December to 1 January"]), at(2026, 12, 1, 10, 2), { meta: { by: "Jordan Miles", share: ORG_EDIT_LINK } })] } },
      showMe: "explorer.item.Christmas opening hours.docx",
      perform: [
        { action: "explorerShare", arg: HOURS },
        { action: "shareDeleteLink", arg: { scope: "org", role: "edit" } },
        { action: "shareBack" },
        { action: "sharePeople", arg: { people: [{ type: "Sarah", name: "Sarah Patel" }], role: "edit" } },
      ],
      commit: "auto",
      check: accessStep(
        {
          path: HOURS,
          want: { [WHO.sarahPatel]: "edit" },
          never: { [WHO.sarahPearce]: "You shared it with Sarah Pearce at Pearce Catering, outside Northfield, not Sarah Patel. In Manage access remove Sarah Pearce, then share with Sarah Patel (Warehouse Supervisor)." },
          noWideLinks: true,
          what: "the opening hours",
        },
        (missing) => (missing.length ? `The link is gone. Now share it with ${missing.join(" and ")}, Can edit.` : undefined),
      ),
    },
    {
      kind: "sim",
      id: "m9-share-leaver",
      say: `Kai Morgan from the agency finished on Friday, but can still edit the stock sheet. In Edge, open Operations Team > Stock, tick ${STOCK_NAME}, press Manage access, and remove Kai Morgan. Leave everyone else as they are.`,
      hints: ["When someone leaves, take their access off each file. Remove only them: Stop sharing would take off Priya and Tom Reid too.", `In Edge choose Operations Team in the favourites, click Stock, tick ${STOCK_NAME}, press Manage access. Press Can edit beside Kai Morgan and choose Remove access.`],
      didIt: `I opened Operations Team > Stock in Edge, ticked ${STOCK_NAME}, opened Manage access and removed Kai Morgan.`,
      done: "Kai can no longer open it. Priya and Tom Reid still can.",
      seed: { open: [`edge:${LIB_URL}`], maximise: true, closeExcel: true, needs: { folders: [LIB_STOCK], files: [file(STOCK_LIVE, STOCK_BOOK, at(2026, 12, 3, 16, 40), { meta: { by: "Sarah Patel", share: STOCK_SHARED } })] } },
      showMe: "edge.fav.Operations Team",
      perform: [
        { action: "webGo", arg: { place: "library", folder: "Stock" } },
        { action: "webSelect", arg: STOCK_NAME },
        { action: "webCmd", arg: "access" },
        { action: "shareRemove", arg: "Kai Morgan" },
      ],
      commit: "auto",
      check: accessStep(
        {
          path: STOCK_LIVE,
          want: {},
          never: { [WHO.kai]: "" },
          keep: { [WHO.priya]: "edit", [WHO.tomReid]: "view" },
          noWideLinks: true,
          what: "the stock sheet",
        },
        () => "Kai Morgan can still open the stock sheet. Press the role beside his name and choose Remove access: a lower role still lets him in.",
      ),
    },
  ],
};

export const M9_DO = [FOLDERS_DO, NAMES_DO, PLACES_DO, SEND_DO, SHARE_DO];
export const M9_SIM_STEPS: SimStep[] = M9_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
