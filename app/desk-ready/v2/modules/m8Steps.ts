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

/** Every Module 8 lesson's Do it, for the tests. */
export const M8_DO = [HEADINGS_DO];
export const M8_SIM_STEPS: SimStep[] = M8_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));

void [ADDR, openMailStep, MAIL_PEOPLE, msg, SIG, NOW, practiceDay, longDate, priceLetterDoc, writePdf, FIELDS, FORM, FORM_PDF, LETTER, LETTER_REF, NOTICE, PRICES, PRICES_PDF, REVIEW, TEMPLATE];
void [editorStep, formFieldsStep, formPdfStep, letterBodyStep, letterSaveStep, letterTopStep, nameSaveStep, pdfMadeStep, pdfMailStep, pdfViewStep, priceFixStep, replySaveStep, reviewStep, templateNewStep, trackedEditStep, uploadStep];
