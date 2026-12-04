/* Module 8 Do-it steps: documents, on the ONE remembered practice computer
 * (desk2:pc). Pure data plus the pure checks from m8Checks.ts (and Module
 * 1's email checks), so the tests can read it.
 *
 * Lesson 1 gives Daniel's rough goods-in procedure a real Title, headings,
 * lists and a table. Lesson 2 writes Kent Bakery a letter from the company
 * letterhead. Lesson 3 checks the fire drill notice and deals with Sarah's
 * tracked changes and comment. Lesson 4 fixes the price letter, makes the
 * PDF, looks at it in Edge and emails it to Imran. Lesson 5 fills in HR's
 * holiday form and uploads it as a PDF on the HR site. Each lesson's first
 * step lays out its files fresh, so a lesson can be played on its own. */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { Needs } from "../win11/ensure";
import { docNeed, priceLetterDoc } from "../win11/word/docs";
import { writePdf } from "../win11/word/file";
import { practiceDay } from "../win11/outlook/cal";
import { MAIL_PEOPLE } from "../win11/seed";
import { msg } from "../win11/outlook/mail";
import { ADDR, openMailStep } from "./m1Checks";
import {
  AFTER,
  ARRIVE,
  FIELDS,
  FORM,
  FORM_PDF,
  GOODS,
  GOODS_TITLE,
  H1S,
  LETTER,
  LETTER_REF,
  NOTICE,
  PRICES,
  PRICES_PDF,
  REVIEW,
  TEMPLATE,
  WHO_TABLE,
  editorStep,
  formFieldsStep,
  formPdfStep,
  headingsStep,
  letterBodyStep,
  letterSaveStep,
  letterTopStep,
  listsStep,
  longDate,
  nameSaveStep,
  pdfMadeStep,
  pdfMailStep,
  pdfViewStep,
  priceFixStep,
  replySaveStep,
  reviewStep,
  tableSaveStep,
  templateNewStep,
  titleStep,
  trackedEditStep,
  uploadStep,
} from "./m8Checks";

const folderOf = (path: string) => path.split("/").slice(0, -1).join("/");
const inWord = (path: string, name: string, extra: Needs = {}, alsoOpen: string[] = []): SimSeed => ({
  open: [...alsoOpen, `word:${path}`],
  closeWord: true,
  maximise: true,
  needs: { ...extra, folders: [folderOf(path), ...(extra.folders ?? [])], files: [docNeed(path, name, { fresh: true }), ...(extra.files ?? [])] },
});

const SIG = "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400";
const NOW = Date.now();

/* ── 1. Headings, lists and tables ─────────────────────────────────── */

export const HEADINGS_DO: DoIt = {
  format: "Give a document real structure",
  intro: "Daniel typed the goods-in procedure in a hurry. Its title is just big bold text, and it has no headings, no lists and no table. Give it a real Title, real headings, real lists and a table, then save it.",
  steps: [
    {
      kind: "sim",
      id: "m8-head-title",
      say: "Daniel's goods-in procedure is open in Word. Its first line is only big bold text. Make it a real title: click in Goods-in procedure, then choose Title in Styles, on the Home tab.",
      hints: ["Styles is the row of boxes on the right of the Home tab: Normal, No Spacing, Heading 1, Heading 2, Title and more.", "Click anywhere in the first line, Goods-in procedure. Then click Title in Styles. If you cannot see it, press the small arrow at the bottom right of the Styles boxes to see them all."],
      didIt: "I clicked in Goods-in procedure and chose Title in Styles.",
      done: "A real Title: Word now knows this line is the document's name.",
      seed: inWord(GOODS, "Goods-in procedure.docx"),
      showMe: "word.style.Title",
      perform: [{ action: "applyStyle", arg: { text: GOODS_TITLE, style: "Title" } }],
      commit: "auto",
      check: titleStep(),
    },
    {
      kind: "sim",
      id: "m8-head-h1",
      say: "Now the three section headings: When a delivery arrives, After the delivery, and Who to ask. Make each one a real Heading 1, not bold text.",
      hints: ["A heading is a style, chosen in Styles. Bold only changes how it looks: Word still sees an ordinary line.", "Click in When a delivery arrives and choose Heading 1 in Styles. Do the same for After the delivery and for Who to ask."],
      didIt: "I clicked in each of the three section headings in turn and chose Heading 1 in Styles.",
      done: "Three real headings. Open View, Navigation Pane and there they are: click one to jump to it.",
      showMe: "word.style.Heading 1",
      perform: [{ action: "applyStyle", arg: { texts: H1S, style: "Heading 1" } }],
      commit: "auto",
      check: headingsStep(),
    },
    {
      kind: "sim",
      id: "m8-head-lists",
      say: "The four lines under When a delivery arrives are steps in order: number them. The two lines under After the delivery are not in order: give them bullets.",
      hints: ["Select lines by dragging from the start of the first to the end of the last. Numbering and Bullets are on the Home tab, in Paragraph.", "Drag across the four steps, from Check the driver to Put the goods away, and press Numbering. Then drag across the two lines under After the delivery and press Bullets."],
      didIt: "I selected the four arrival steps and pressed Numbering, then selected the two lines after the delivery and pressed Bullets.",
      done: "Numbered steps renumber themselves when one is added or moved. Typed numbers never do.",
      showMe: "word.rb.numbering",
      perform: [
        { action: "applyList", arg: { from: ARRIVE[0], to: ARRIVE[3], kind: "number" } },
        { action: "applyList", arg: { from: AFTER[0], to: AFTER[1], kind: "bullet" } },
      ],
      commit: "auto",
      check: listsStep(),
    },
    {
      kind: "sim",
      id: "m8-head-table",
      say: "Under Who to ask, put a table of 3 columns and 3 rows: Name, Job, Phone; then Sarah Patel, Warehouse Supervisor, 01632 960 412; then Daniel Okafor, Office Manager, 01632 960 400. Then save with Ctrl+S.",
      hints: ["Click in the empty line under Who to ask. Then Insert, Table, and point at 3 by 3 in the grid.", "Type Name, press Tab to move to the next box, type Job, Tab, Phone, Tab, and so on along each row. When all nine boxes are filled, press Ctrl+S."],
      didIt: "I clicked under Who to ask, chose Insert, Table, 3 by 3, typed the nine boxes with Tab between them, and pressed Ctrl+S.",
      done: "Saved, with a real Title, headings, lists and a table: the same words, now easy to find your way round.",
      showMe: "word.rb.table",
      perform: [
        { action: "insertTable", arg: { after: "Who to ask", rows: 3, cols: 3, cells: WHO_TABLE } },
        { action: "wordSave" },
      ],
      commit: "auto",
      check: tableSaveStep(),
    },
  ],
};

/* ── 2. Using a template ───────────────────────────────────────────── */

/** Today, as a letter dates it ("4 December 2026"): the practice day. */
export const TODAY_LONG = longDate(practiceDay(NOW));
export const LETTER_BODY = "Thank you for your Christmas order. I am writing to confirm that your Christmas delivery will arrive on Tuesday 22 December. If you have any questions, please call me on 01632 960 400.";

export const DANIEL_LETTER = msg({
  id: "m8-daniel-letter",
  from: MAIL_PEOPLE.daniel,
  subject: "Letter to Kent Bakery: Christmas delivery",
  time: NOW - 12 * 60_000,
  body: `Hi Jordan,\n\nImran Ahmed at Kent Bakery would like their Christmas delivery confirmed in writing. Could you write him a letter on our letterhead? The template is in Documents > Templates.\n\nThe facts:\nTheir Christmas delivery is on Tuesday 22 December.\nOur reference is ${LETTER_REF}.\nAddress: Mr Imran Ahmed, Kent Bakery, 9 Mill Road, Leicester LE2 7QT.\n\nDear Mr Ahmed is right, and sign it from you. Please save it in Documents > Letters as Kent Bakery Christmas deliveries.\n\nThanks,\nDaniel\n\n${SIG}`,
});

export const LETTER_DO: DoIt = {
  format: "Write a letter from the template",
  intro: "Kent Bakery want their Christmas delivery date in writing. Daniel has emailed you the facts. Start from the company letterhead, fill in every gap from his email, and save the letter in Letters, leaving the template as it was.",
  steps: [
    {
      kind: "sim",
      id: "m8-tpl-new",
      say: "Daniel's email with the facts is open in Outlook, behind. Start the letter the safe way: in File Explorer, Documents > Templates, double-click Northfield letterhead to make a new letter from it.",
      hints: ["A template is a starting point. Double-clicking it gives you a new document, called Document, and leaves the template alone.", "File Explorer is open on Documents > Templates. Double-click Northfield letterhead (its Type says Microsoft Word Template). Word opens a new document with the letterhead in it."],
      didIt: "I double-clicked Northfield letterhead in Documents > Templates, and Word opened a new document from it.",
      done: "A new document from the template: look at the title bar, it says Document, not Northfield letterhead.",
      seed: {
        open: ["outlook", "explorer:Documents/Templates"],
        closeWord: true,
        maximise: true,
        needs: { folders: ["Documents/Templates", "Documents/Letters"], files: [docNeed(TEMPLATE, "Northfield letterhead.dotx", { fresh: true })], clear: [LETTER], messages: [DANIEL_LETTER] },
      },
      showMe: `explorer.item.${TEMPLATE.split("/").pop()}`,
      perform: [{ action: "openFile", arg: TEMPLATE }],
      commit: "auto",
      check: templateNewStep(),
    },
    {
      kind: "sim",
      id: "m8-tpl-top",
      say: `Fill in the top of the letter from Daniel's email: today's date (${TODAY_LONG}) over [Date], ${LETTER_REF} over [Reference], then the four address lines: Mr Imran Ahmed, Kent Bakery, 9 Mill Road, Leicester LE2 7QT. Then press Check my answer.`,
      hints: ["Click a grey placeholder once: the whole of it is chosen, so whatever you type replaces it. Copy the facts exactly as Daniel's email gives them.", `Click [Date] and type ${TODAY_LONG}. Click [Reference] and type ${LETTER_REF}. Then click [Recipient name] and type Mr Imran Ahmed, and the same for Kent Bakery, 9 Mill Road and Leicester LE2 7QT.`],
      didIt: `I clicked each placeholder at the top and typed over it: ${TODAY_LONG}, ${LETTER_REF}, Mr Imran Ahmed, Kent Bakery, 9 Mill Road and Leicester LE2 7QT.`,
      done: "The date, the reference and the address, exactly as the email gives them.",
      showMe: "word.page",
      perform: [
        { action: "replaceText", arg: { text: "[Date]", with: TODAY_LONG } },
        { action: "replaceText", arg: { text: "[Reference]", with: LETTER_REF } },
        { action: "replaceText", arg: { text: "[Recipient name]", with: "Mr Imran Ahmed" } },
        { action: "replaceText", arg: { text: "[Company]", with: "Kent Bakery" } },
        { action: "replaceText", arg: { text: "[Street address]", with: "9 Mill Road" } },
        { action: "replaceText", arg: { text: "[Town and postcode]", with: "Leicester LE2 7QT" } },
      ],
      commit: "button",
      check: letterTopStep(),
    },
    {
      kind: "sim",
      id: "m8-tpl-body",
      say: "Now the rest: Dear Mr Ahmed, a subject that says what it is about (it stays in Heading 2), a short letter confirming the delivery on Tuesday 22 December, and your name, Jordan Miles. Say only what Daniel's email says. Then press Check my answer.",
      hints: ["Four placeholders are left: [Name], [Subject of the letter], [Write your letter here.] and [Your name]. Read down the page: none should be left grey.", `Click [Name] and type Mr Ahmed. Click the subject and type Your Christmas delivery. Click the letter placeholder and type, for example: ${LETTER_BODY} Then click [Your name] and type Jordan Miles.`],
      didIt: "I typed over the last four placeholders: Mr Ahmed, Your Christmas delivery, a short letter confirming Tuesday 22 December, and Jordan Miles.",
      done: "No placeholders left, the subject still a heading, and only the facts from the email.",
      showMe: "word.page",
      perform: [
        { action: "replaceText", arg: { text: "[Name]", with: "Mr Ahmed" } },
        { action: "replaceText", arg: { text: "[Subject of the letter]", with: "Your Christmas delivery" } },
        { action: "replaceText", arg: { text: "[Write your letter here.]", with: LETTER_BODY } },
        { action: "replaceText", arg: { text: "[Your name]", with: "Jordan Miles" } },
      ],
      commit: "button",
      check: letterBodyStep(),
    },
    {
      kind: "sim",
      id: "m8-tpl-save",
      say: "Save the letter as a Word Document in Documents > Letters, named Kent Bakery Christmas deliveries. Leave the template as it was.",
      hints: ["A new document has never been saved, so Save asks where. Use F12 (Save As) to choose the folder and the name; Save as type stays Word Document.", "Press F12. Go to Documents, then Letters. Type Kent Bakery Christmas deliveries in File name, check Save as type says Word Document, and press Save."],
      didIt: "I pressed F12, went to Documents > Letters, typed Kent Bakery Christmas deliveries and saved it as a Word Document.",
      done: "Saved in Letters, and the template is untouched, ready for the next letter.",
      showMe: "word.qat.save",
      perform: [{ action: "wordSaveAs", arg: { folder: "Documents/Letters", name: "Kent Bakery Christmas deliveries", type: "docx" } }],
      commit: "auto",
      check: letterSaveStep(),
    },
  ],
};

/** Every Module 8 lesson's Do it, for the tests. */
export const M8_DO = [HEADINGS_DO, LETTER_DO];
export const M8_SIM_STEPS: SimStep[] = M8_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));

void [ADDR, openMailStep, priceLetterDoc, writePdf, FIELDS, FORM, FORM_PDF, NOTICE, PRICES, PRICES_PDF, REVIEW];
void [editorStep, formFieldsStep, formPdfStep, nameSaveStep, pdfMadeStep, pdfMailStep, pdfViewStep, priceFixStep, replySaveStep, reviewStep, trackedEditStep, uploadStep];
