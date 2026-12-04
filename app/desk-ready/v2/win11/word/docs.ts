/* Northfield's Word documents and templates for the practice computer: the
 * letterhead, the holiday form, Daniel's rough procedure, Sarah's review
 * of it, the fire drill notice and a letter with a slip in it. A file with
 * no document in it yet (a .docx seeded with bytes only) opens as the
 * document of its name, so nothing opens empty by surprise. Pure. */

import { CHECK_OFF, makeDoc, type Control, type ParaIn, type WDoc } from "./doc";
import { writeDoc } from "./file";

const ph = (t: string) => ({ t, ph: true });

export const LETTERHEAD_HEADER: ParaIn[] = [
  { runs: [{ t: "Northfield Supplies", b: true, size: 18, color: "#1F4E79" }] },
  { runs: [{ t: "Unit 2, Abbey Trade Park, Leicester LE4 5AA. 01632 960 400", size: 9, color: "#595959" }] },
];
export const LETTERHEAD_FOOTER: ParaIn[] = [{ align: "center", runs: [{ t: "Northfield Supplies Ltd. Registered in England and Wales. Page ", size: 9, color: "#595959" }, { t: "1", fld: "page", size: 9, color: "#595959" }] }];

/** Documents/Templates/Northfield letterhead.dotx */
export function letterheadDoc(): WDoc {
  return makeDoc(
    [
      { runs: [ph("[Date]")] },
      { runs: ["Our ref: ", ph("[Reference]")] },
      "",
      { style: "No Spacing", runs: [ph("[Recipient name]")] },
      { style: "No Spacing", runs: [ph("[Company]")] },
      { style: "No Spacing", runs: [ph("[Street address]")] },
      { style: "No Spacing", runs: [ph("[Town and postcode]")] },
      "",
      { runs: ["Dear ", ph("[Name]"), ","] },
      { style: "Heading 2", runs: [ph("[Subject of the letter]")] },
      { runs: [ph("[Write your letter here.]")] },
      "Yours sincerely,",
      "",
      { style: "No Spacing", runs: [ph("[Your name]")] },
      { style: "No Spacing", text: "Northfield Supplies" },
    ],
    { headerIn: LETTERHEAD_HEADER, footerIn: LETTERHEAD_FOOTER },
  );
}

/** Daniel's rough draft: a fake bold title, plain-text headings, no lists. */
export function goodsInDraftDoc(): WDoc {
  return makeDoc([
    { runs: [{ t: "Goods-in procedure", b: true, size: 16 }] },
    "Operations Team. Owner: Sarah Patel. Reviewed November 2026.",
    "When a delivery arrives",
    "Check the driver has a delivery note for Northfield Supplies.",
    "Count every pallet against the delivery note.",
    "Write anything short or damaged on the delivery note, and sign it.",
    "Put the goods away in the bay on the delivery note.",
    "After the delivery",
    "Add the delivery to the morning delivery report in Excel.",
    "Tell Accounts about any shortage on the same day.",
    "Who to ask",
    "",
  ]);
}

export const SARAH = "Sarah Patel";

/** Sarah's review of the procedure, with her tracked changes and a comment. */
export function goodsInReviewDoc(): WDoc {
  const ch = (id: string, kind: "ins" | "del") => ({ id, kind, author: SARAH, at: Date.UTC(2026, 10, 30, 16, 5) });
  return makeDoc(
    [
      { style: "Title", text: "Goods-in procedure" },
      "Operations Team. Owner: Sarah Patel. Reviewed November 2026.",
      { style: "Heading 1", text: "When a delivery arrives" },
      { list: "number", text: "Check the driver has a delivery note for Northfield Supplies." },
      { list: "number", runs: [{ t: "Check the delivery note number matches our purchase order.", ins: "s1" }], ins: "s1" },
      { list: "number", runs: ["Count every ", { t: "second ", ins: "s2" }, "pallet against the delivery note."] },
      { list: "number", text: "Write anything short or damaged on the delivery note, and sign it." },
      { list: "number", runs: [{ t: "Fax a copy of the delivery note to the office.", del: "s3" }], del: "s3" },
      { list: "number", text: "Put the goods away in the bay on the delivery note." },
      { style: "Heading 1", text: "After the delivery" },
      { list: "bullet", text: "Add the delivery to the morning delivery report in Excel." },
      { list: "bullet", runs: ["Tell Accounts about any shortage ", { t: "within 5 days", del: "s4" }, { t: "on the same day", ins: "s5" }, ", so they don't pay for what didn't come."] },
      { style: "Heading 1", text: "Who to ask" },
      { runs: ["Not sure? Ask Sarah Patel on ", { t: "01632 960 412", c: ["k1"] }, "."] },
    ],
    {
      changes: { s1: ch("s1", "ins"), s2: ch("s2", "ins"), s3: ch("s3", "del"), s4: ch("s4", "del"), s5: ch("s5", "ins") },
      comments: [{ id: "k1", author: SARAH, at: Date.UTC(2026, 10, 30, 16, 8), text: "My extension has changed to 01632 960 415. Could you change it with Track Changes on, so Daniel can see it, and reply here when it's done?", replies: [] }],
    },
  );
}

/** The fire drill notice: three proofing slips and a misspelt surname. */
export function fireDrillDoc(): WDoc {
  return makeDoc([
    { style: "Title", text: "Fire drill on Thursday" },
    "On Thursday at 11:00 we will have a fire drill. When you hear the alarm, leave by the nearest exit and go to the meeting point in the front car park.",
    "Please do not stop to collect your things. Fire wardens: remeber to take a extra look in the toilets and the kitchen on your way out.",
    "You will recieve a text message when it is safe to go back in.",
    "Questions? Ask Sarah Patal, our fire warden.",
  ]);
}

/** Daniel's letter to Kent Bakery about next year's prices, with one slip. */
export function priceLetterDoc(): WDoc {
  return makeDoc(
    [
      "1 December 2026",
      "Our ref: NS/4415",
      "",
      { style: "No Spacing", text: "Mr Imran Ahmed" },
      { style: "No Spacing", text: "Kent Bakery" },
      { style: "No Spacing", text: "9 Mill Road" },
      { style: "No Spacing", text: "Leicester LE2 7QT" },
      "",
      "Dear Mr Ahmed,",
      { style: "Heading 2", text: "Your prices for 2027" },
      "Thank you for ordering with us this year. Our new price list starts on 4 Janury 2027. Your flour, sugar and packaging prices stay the same, and delivery stays free on orders over £250.",
      "If you have any questions, call me on 01632 960 400.",
      "Yours sincerely,",
      "",
      { style: "No Spacing", text: "Daniel Okafor" },
      { style: "No Spacing", text: "Office Manager, Northfield Supplies" },
    ],
    { headerIn: LETTERHEAD_HEADER, footerIn: LETTERHEAD_FOOTER },
  );
}

export const MANAGERS = ["Daniel Okafor", "Emma Clarke", "Priya Shah", "Sarah Patel"];
export const TEAMS = ["Office", "Warehouse", "Accounts", "HR"];

/** HR's holiday request form: content controls to fill in. */
export function holidayFormDoc(): WDoc {
  const text = (id: string, title: string): Control => ({ id, type: "text", title, ph: "Click or tap here to enter text." });
  const controls: Record<string, Control> = {
    name: text("name", "Your name"),
    job: text("job", "Job title"),
    team: { id: "team", type: "drop", title: "Team", ph: "Choose an item.", options: TEAMS },
    start: { id: "start", type: "date", title: "First day off", ph: "Click or tap to enter a date." },
    end: { id: "end", type: "date", title: "Last day off", ph: "Click or tap to enter a date." },
    days: text("days", "Working days off"),
    approver: { id: "approver", type: "drop", title: "Approved by", ph: "Choose an item.", options: MANAGERS },
    agreed: { id: "agreed", type: "check", title: "Checked with my manager", ph: "" },
  };
  const cell = (id: string) => ({ runs: [{ t: controls[id].ph, cc: id, ph: true }] });
  return makeDoc(
    [
      { style: "Title", text: "Holiday request" },
      "Fill in every box. Ask at least two weeks before your first day off. Your manager approves it, then HR books it in.",
      { style: "Heading 2", text: "Your details" },
      {
        table: [
          ["Your name", cell("name")],
          ["Job title", cell("job")],
          ["Team", cell("team")],
        ],
      },
      { style: "Heading 2", text: "The holiday" },
      {
        table: [
          ["First day off", cell("start")],
          ["Last day off", cell("end")],
          ["Working days off", cell("days")],
        ],
      },
      { style: "Heading 2", text: "Approval" },
      {
        table: [["Approved by (your manager)", cell("approver")]],
      },
      { runs: [{ t: CHECK_OFF, cc: "agreed" }, " I have checked these dates with my manager."] },
    ],
    { controls, headerIn: LETTERHEAD_HEADER, footerIn: LETTERHEAD_FOOTER },
  );
}

/** Documents by file name, for files seeded without a document inside. */
export const DOCS: Record<string, () => WDoc> = {
  "Northfield letterhead.dotx": letterheadDoc,
  "Goods-in procedure.docx": goodsInDraftDoc,
  "Goods-in procedure - Sarah's review.docx": goodsInReviewDoc,
  "Fire drill notice.docx": fireDrillDoc,
  "Kent Bakery price list 2027.docx": priceLetterDoc,
  "Holiday request form.docx": holidayFormDoc,
};

/** A file need holding a document (see ensure.ts). */
export function docNeed(path: string, doc: keyof typeof DOCS | WDoc, opts: { fresh?: boolean; modified?: number } = {}) {
  const d = typeof doc === "string" ? DOCS[doc]() : doc;
  return { path, content: writeDoc(d), ...opts };
}
