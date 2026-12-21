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
import { ADDR } from "./m1Checks";
import {
  AFTER,
  ARRIVE,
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
  pdfMailHold,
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

/* ── 3. Checking a document, and someone's changes ─────────────────── */

const SARAH_SIG = "Sarah Patel\nWarehouse Supervisor | Northfield Supplies\n01632 960 412";

export const SARAH_NOTICE = msg({
  id: "m8-sarah-notice",
  from: MAIL_PEOPLE.sarah,
  subject: "Fire drill notice",
  time: NOW - 20 * 60_000,
  body: `Hi Jordan,\n\nI've typed up the notice for Thursday's fire drill. It's in Documents > Notices. Could you check it over and fix any slips before it goes on the board?\n\nThanks,\nSarah\n\n${SARAH_SIG}`,
});

export const DANIEL_REVIEW = msg({
  id: "m8-daniel-review",
  from: MAIL_PEOPLE.daniel,
  subject: "Sarah's changes to the goods-in procedure",
  time: NOW - 8 * 60_000,
  body: `Hi Jordan,\n\nSarah has been through the goods-in procedure with Track Changes on. I've talked it through with her, and this is what we agreed:\n\nAdd the step to check the delivery note against our purchase order.\nTell Accounts about a shortage on the same day, not within 5 days.\nWe don't fax delivery notes any more, so that step goes.\nWe still count every pallet, not every second one.\n\nCould you go through her changes, and do what she asks in her comment?\n\nThanks,\nDaniel\n\n${SIG}`,
});

export const REVIEW_REPLY = "Done: I've changed it to 01632 960 415 with Track Changes on.";

export const PROOF_DO: DoIt = {
  format: "Check a document, and a colleague's changes",
  intro: "Sarah has typed the fire drill notice and wants it checked. Then she has been through the goods-in procedure with Track Changes, and Daniel has emailed what was agreed. Fix the slips, check the name, deal with each of her changes against Daniel's email, and answer her comment.",
  steps: [
    {
      kind: "sim",
      id: "m8-proof-editor",
      say: "Sarah's fire drill notice is open. Word has marked three slips. Open Editor on the Review tab and go through them: click each suggestion that is right.",
      hints: ["Editor is on the Review tab. It shows one slip at a time, with what Word suggests underneath.", "Press Review, then Editor. For remeber, click remember. For a extra, click an extra. For recieve, click receive. Read each suggestion before you click it."],
      didIt: "I opened Editor on the Review tab and clicked the suggestion for each slip: remember, an extra and receive.",
      done: "Three slips fixed. But Word cannot check everything: read the last line.",
      seed: inWord(NOTICE, "Fire drill notice.docx", { messages: [SARAH_NOTICE] }, ["outlook"]),
      showMe: "word.rb.editor",
      perform: [{ action: "fixSpelling", arg: { all: true } }],
      commit: "auto",
      check: editorStep(),
    },
    {
      kind: "sim",
      id: "m8-proof-name",
      say: "Word did not mark the last line, but it is wrong: the notice says Sarah Patal. Check her surname in her email in Outlook (it is Patel), fix it, then save with Ctrl+S.",
      hints: ["The spelling check does not know people's names, so it cannot mark them. Check a name against where it came from: Sarah's own email signs it Sarah Patel.", "Double-click Patal in the last line to choose it, type Patel, then press Ctrl+S."],
      didIt: "I chose Patal in the last line, typed Patel, and pressed Ctrl+S.",
      done: "Saved, slips and name fixed. Names, dates and numbers are yours to check: Word cannot.",
      showMe: "word.page",
      perform: [{ action: "replaceText", arg: { text: "Patal", with: "Patel" } }, { action: "wordSave" }],
      commit: "auto",
      check: nameSaveStep(),
    },
    {
      kind: "sim",
      id: "m8-review-changes",
      say: "Now Sarah's review of the goods-in procedure, with her 5 tracked changes. Daniel's email, behind, says which were agreed. Go through them one at a time: Accept the ones his email agrees, and Reject the one it does not.",
      hints: ["Read Daniel's email first. On the Review tab, Next takes you to each change in turn. Accept keeps it; Reject undoes it. Do not use Accept All: one change was not agreed.", "Accept the purchase order step, Reject \"second\" in Count every second pallet, Accept taking out the fax step, Accept taking out within 5 days, and Accept on the same day."],
      didIt: "I went through Sarah's changes one at a time: I accepted the purchase order step, taking out the fax step, taking out within 5 days and on the same day, and rejected \"second\".",
      done: "Four changes accepted, one rejected, each checked against Daniel's email: every pallet is still counted.",
      seed: inWord(REVIEW, "Goods-in procedure - Sarah's review.docx", { messages: [DANIEL_REVIEW] }, ["outlook"]),
      showMe: "word.rb.accept",
      perform: [
        { action: "acceptChange", arg: { text: "purchase order" } },
        { action: "rejectChange", arg: { text: "second " } },
        { action: "acceptChange", arg: { text: "Fax a copy" } },
        { action: "acceptChange", arg: { text: "within 5 days" } },
        { action: "acceptChange", arg: { text: "on the same day" } },
      ],
      commit: "auto",
      check: reviewStep(),
    },
    {
      kind: "sim",
      id: "m8-review-track",
      say: "Sarah's comment asks you to change her number to 01632 960 415 with Track Changes on, so Daniel can see it. Turn on Track Changes on the Review tab, then change 412 to 415.",
      hints: ["Track Changes is on the Review tab. When it is on, the button is shaded and whatever you change is marked with your name.", "Press Review, then Track Changes. Then double-click 412 at the end of the last line and type 415."],
      didIt: "I turned on Track Changes on the Review tab, chose 412 and typed 415.",
      done: "Changed, and marked with your name: Daniel can see exactly what changed.",
      showMe: "word.rb.trackChanges",
      perform: [{ action: "trackChanges", arg: true }, { action: "replaceText", arg: { text: "412", with: "415" } }],
      commit: "auto",
      check: trackedEditStep(),
    },
    {
      kind: "sim",
      id: "m8-review-reply",
      say: "Reply to Sarah's comment to say it is done, so the answer sits under her question. Then save with Ctrl+S.",
      hints: ["Under Sarah's comment, in the margin, there is a Reply box. A New Comment would start a separate note of your own.", `Click Reply under Sarah's comment, type something like: ${REVIEW_REPLY} Press the arrow to post it, then press Ctrl+S.`],
      didIt: `I clicked Reply under Sarah's comment, typed "${REVIEW_REPLY}", posted it and pressed Ctrl+S.`,
      done: "Your reply sits under her comment, and the change and the reply are saved for Daniel to see.",
      showMe: "word.comment.reply.k1",
      perform: [{ action: "replyComment", arg: { id: "k1", text: REVIEW_REPLY } }, { action: "wordSave" }],
      commit: "auto",
      check: replySaveStep(),
    },
  ],
};

/* ── 4. A PDF for a customer ───────────────────────────────────────── */

const DAY = 24 * 60 * 60_000;
const PRICES_NAME = "Kent Bakery price list 2027";

export const DANIEL_PRICES = msg({
  id: "m8-daniel-prices",
  from: MAIL_PEOPLE.daniel,
  subject: "Kent Bakery prices for 2027",
  time: NOW - 6 * 60_000,
  body: `Hi Jordan,\n\nCould you send Imran Ahmed at Kent Bakery his price list for 2027? The letter is in Documents > Letters.\n\nI made a PDF of it yesterday, then spotted a slip: it says Janury. Please fix the letter, make a fresh PDF, check it in Edge, then email Imran the PDF. Customers always get the PDF, never the Word file.\n\nThanks,\nDaniel\n\n${SIG}`,
});

/** Yesterday's PDF, made before the slip was spotted. */
const STALE_PDF = { path: PRICES_PDF, content: writePdf(priceLetterDoc(), PRICES, `${PRICES_NAME}.docx`, false, NOW - DAY), fresh: true };

export const PDF_DO: DoIt = {
  format: "Make a PDF, check it, and send it",
  intro: "Imran at Kent Bakery needs next year's prices. The letter has a slip, and the PDF Daniel made yesterday has it too. Fix the letter, make a fresh PDF, check it in Edge, and email Imran the PDF.",
  steps: [
    {
      kind: "sim",
      id: "m8-pdf-fix",
      say: "The price letter is open, and Daniel's email is behind it in Outlook. Word has marked Janury. Fix it to January, then save with Ctrl+S.",
      hints: ["Right-click the word with the red line to see Word's suggestions, or use Editor on the Review tab.", "Right-click Janury and choose January, or open Review, Editor and click January. Then press Ctrl+S."],
      didIt: "I fixed Janury to January with Editor on the Review tab, and pressed Ctrl+S.",
      done: "The letter is fixed and saved. The old PDF still has the slip: it was made yesterday.",
      seed: inWord(PRICES, `${PRICES_NAME}.docx`, { files: [STALE_PDF], messages: [DANIEL_PRICES] }, ["outlook"]),
      showMe: "word.rb.editor",
      perform: [{ action: "fixSpelling", arg: { word: "Janury", to: "January" } }, { action: "wordSave" }],
      commit: "auto",
      check: priceFixStep(),
    },
    {
      kind: "sim",
      id: "m8-pdf-make",
      say: "Now make a fresh PDF of the fixed letter: File, Export, Create PDF/XPS. Keep it in Documents > Letters with the same name, Kent Bakery price list 2027, and replace yesterday's.",
      hints: ["A PDF is a copy of the document as it is now. Making it again from the fixed letter is the only way the fix gets into it.", "Press File, then Export, then Create PDF/XPS. The box opens in Letters with the letter's name: press Publish, then Yes to replace the old one."],
      didIt: "I pressed File, Export, Create PDF/XPS, kept the name Kent Bakery price list 2027 in Documents > Letters, pressed Publish and chose Yes to replace the old one.",
      done: "A fresh PDF, made after the fix, in place of yesterday's.",
      showMe: "word.tab.file",
      perform: [{ action: "wordPdf", arg: { folder: "Documents/Letters", name: PRICES_NAME } }],
      commit: "auto",
      check: pdfMadeStep(),
    },
    {
      kind: "sim",
      id: "m8-pdf-view",
      say: "Check the PDF as Imran will see it: open Kent Bakery price list 2027.pdf from Documents > Letters. It opens in Edge.",
      hints: ["Open File Explorer from the taskbar and go to Documents > Letters. The PDF has a red PDF icon; the Word letter has a blue W.", "In File Explorer, Documents > Letters, double-click Kent Bakery price list 2027 with the PDF icon. Edge opens it: check it says 4 January 2027."],
      didIt: "I opened File Explorer, went to Documents > Letters and double-clicked Kent Bakery price list 2027.pdf. Edge opened it, showing 4 January 2027.",
      done: "Edge shows exactly what Imran will see, and the fix is in: 4 January 2027.",
      showMe: "taskbar.explorer",
      perform: [{ action: "openFile", arg: PRICES_PDF }],
      commit: "auto",
      check: pdfViewStep(),
    },
    {
      kind: "sim",
      id: "m8-pdf-mail",
      say: "Now email the PDF to Imran Ahmed: a short email with a subject, saying the price list is attached, with Kent Bakery price list 2027.pdf attached. Send the PDF, not the Word file.",
      hints: ["Go to Outlook on the taskbar and press New mail. Attach the file with Attach file, then Browse this PC: two files in Letters share the name, so look for the one ending .pdf.", "New mail. To: type imr and choose Imran Ahmed. Subject: Your prices for 2027. Body: Dear Mr Ahmed, Please find attached your price list for 2027. Kind regards, Jordan Miles. Attach Kent Bakery price list 2027.pdf from Documents > Letters, then Send."],
      didIt: "I pressed New mail, chose Imran Ahmed, wrote a subject and a short email, attached Kent Bakery price list 2027.pdf from Documents > Letters and pressed Send.",
      done: "Sent: Imran has the fixed PDF, and nothing he can change by mistake.",
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "imr", field: "to", address: ADDR.imran } },
        { action: "typeSubject", arg: "Your prices for 2027" },
        { action: "typeBody", arg: "Dear Mr Ahmed,\n\nPlease find attached your price list for 2027.\n\nKind regards,\nJordan Miles" },
        { action: "attachFile", arg: PRICES_PDF },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: pdfMailStep(),
      holdSend: pdfMailHold(),
    },
  ],
};

/* ── 5. A form, a PDF, and HR's website ────────────────────────────── */

export const DANIEL_HOLIDAY = msg({
  id: "m8-daniel-holiday",
  from: MAIL_PEOPLE.daniel,
  subject: "RE: Christmas holiday",
  time: NOW - 30 * 60_000,
  body: `Hi Jordan,\n\nYes, that's fine: you can take Monday 21 December to Wednesday 23 December off. That's 3 working days. Put me down as the manager who approved it.\n\nThanks,\nDaniel\n\n${SIG}`,
});

export const EMMA_FORM = msg({
  id: "m8-emma-form",
  from: MAIL_PEOPLE.emma,
  subject: "Your holiday request form",
  time: NOW - 10 * 60_000,
  body: "Hi Jordan,\n\nThe holiday request form is in your Downloads. On our records your job title is Office Administrator, in the Office team.\n\nWhen it's filled in, save it as a PDF in Documents named Holiday request Jordan Miles, and upload the PDF on the HR site (Holiday upload, in Edge's favourites). Please don't upload the Word file: the site only takes PDFs.\n\nThanks,\nEmma\n\nEmma Clarke\nHR | Northfield Supplies",
});

export const FORM_DO: DoIt = {
  format: "Fill in a form and upload it",
  intro: "Daniel has agreed your Christmas holiday, and Emma in HR has sent the form. Fill in every box from their emails, save it as a PDF, and upload the PDF on the HR site.",
  steps: [
    {
      kind: "sim",
      id: "m8-form-details",
      say: "The holiday form is open in Word, and Emma's email is behind in Outlook. Fill in Your details: your name, Jordan Miles; your job title and team, exactly as Emma's email gives them. Then press Check my answer.",
      hints: ["Click the grey words in a box and type: they go as soon as you start. Team is a drop-down list: click it, then choose.", "Click the Your name box and type Jordan Miles. Click Job title and type Office Administrator. Click Team and choose Office."],
      didIt: "I typed Jordan Miles and Office Administrator in their boxes, and chose Office from the Team list.",
      done: "Your details, exactly as HR's records have them.",
      seed: inWord(FORM, "Holiday request form.docx", { folders: ["Documents"], clear: [FORM_PDF], messages: [DANIEL_HOLIDAY, EMMA_FORM] }, ["outlook"]),
      showMe: "word.page",
      perform: [
        { action: "fillField", arg: { title: "Your name", value: "Jordan Miles" } },
        { action: "fillField", arg: { title: "Job title", value: "Office Administrator" } },
        { action: "fillField", arg: { title: "Team", value: "Office" } },
      ],
      commit: "button",
      check: formFieldsStep(["name", "job", "team"]),
    },
    {
      kind: "sim",
      id: "m8-form-holiday",
      say: "Now the holiday, from Daniel's email: the first and last days off, how many working days, who approved it, and tick the box to say you checked the dates with him. Then press Check my answer.",
      hints: ["The two days off use a date picker: click the box, then the day in the calendar. Use the arrow at the top to change month. Approved by is a drop-down list.", "First day off: 21 December 2026. Last day off: 23 December 2026. Working days off: 3. Approved by: choose Daniel Okafor. Then click the tick box once."],
      didIt: "I picked 21/12/2026 and 23/12/2026 in the calendars, typed 3, chose Daniel Okafor and ticked the box.",
      done: "Every box filled in from Daniel's email: the dates, 3 working days, and who approved it.",
      showMe: "word.page",
      perform: [
        { action: "fillField", arg: { title: "First day off", value: "21/12/2026" } },
        { action: "fillField", arg: { title: "Last day off", value: "23/12/2026" } },
        { action: "fillField", arg: { title: "Working days off", value: "3" } },
        { action: "fillField", arg: { title: "Approved by", value: "Daniel Okafor" } },
        { action: "fillField", arg: { title: "Checked with my manager", value: "1" } },
      ],
      commit: "button",
      check: formFieldsStep(["start", "end", "days", "approver", "agreed"]),
    },
    {
      kind: "sim",
      id: "m8-form-pdf",
      say: "Save the finished form as a PDF in Documents, named Holiday request Jordan Miles, as Emma's email asks: File, Export, Create PDF/XPS.",
      hints: ["The PDF box opens in Downloads, where the form is. Go to Documents, and type the name Emma asked for.", "Press File, Export, Create PDF/XPS. Click Documents on the left, type Holiday request Jordan Miles in File name, and press Publish."],
      didIt: "I pressed File, Export, Create PDF/XPS, went to Documents, typed Holiday request Jordan Miles and pressed Publish.",
      done: "The finished form, as a PDF, where Emma asked for it.",
      showMe: "word.tab.file",
      perform: [{ action: "wordPdf", arg: { folder: "Documents", name: "Holiday request Jordan Miles" } }],
      commit: "auto",
      check: formPdfStep(),
    },
    {
      kind: "sim",
      id: "m8-form-upload",
      say: "Upload the PDF on the HR site: open Edge, choose Holiday upload in the favourites bar, choose your PDF from Documents, then press Submit.",
      hints: ["Edge is on the taskbar. Holiday upload is in the favourites bar, under the address bar. Choose file opens a box like Open in Word.", "Open Edge, click Holiday upload, then Choose file. Go to Documents, pick Holiday request Jordan Miles.pdf (not the Word form), press Open, then Submit."],
      didIt: "I opened Edge, chose Holiday upload, pressed Choose file, picked Holiday request Jordan Miles.pdf from Documents and pressed Submit.",
      done: "Request received: HR has your form as a PDF, with a reference to keep.",
      showMe: "taskbar.edge",
      perform: [{ action: "uploadFile", arg: { path: FORM_PDF, submit: true } }],
      commit: "auto",
      check: uploadStep(),
    },
  ],
};

/** Every Module 8 lesson's Do it, for the tests. */
export const M8_DO = [HEADINGS_DO, LETTER_DO, PROOF_DO, PDF_DO, FORM_DO];
export const M8_SIM_STEPS: SimStep[] = M8_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
