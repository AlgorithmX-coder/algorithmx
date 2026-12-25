"use client";

/* Module 13 Do-it steps: showing what you can do, on the ONE remembered
 * practice computer (desk2:pc). Pure data plus the pure checks from
 * m13Checks.ts.
 *
 * Jordan Miles, at the end of the placement, applies for an Office
 * Administrator job at Marlowe Property Services. Lesson 1 turns rough notes
 * into lines a recruiter reads (a doing word and a figure). Lesson 2 puts a
 * poor CV right in Word and makes the PDF. Lesson 3 finds the job on a jobs
 * site, applies with the PDF and a message that answers the advert, reports
 * a fake advert and writes a profile. Lesson 4 does an agency's typing test
 * and Excel test. Lesson 5 is the video interview in Teams, and the
 * thank-you after it. Each lesson's first sim step lays out its own work, so
 * it can be played on its own. */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import { pickCheck, type PickOption } from "../shell/pick";
import { writeDoc } from "../win11/word/file";
import type { CalEvent } from "../win11/outlook/cal";
import { EXCEL_PATH, EXCEL_SAVED, EXCEL_SAVE_NAME, FR_TESTS, RW_HOME, SCAM, TARGET, jobById } from "../win11/edge/jobs/jobsData";
import { INTERVIEW_QS, INTERVIEW_SCRIPT, NEIL } from "../win11/teams/scripts";
import { inviteStep, prejoinStep } from "./m3Checks";
import * as C from "./m13Checks";
import * as D from "./m13Data";

const NOW = Date.now();

/* ── 1. Your experience, in office words ───────────────────────────── */

const TILLS_PICK: PickOption[] = [
  { text: "Responsible for the tills.", why: "\"Responsible for\" says what you were meant to do, not what you did, and there's no number in it." },
  { text: "Hard worker on the tills, very good with money.", why: "Everyone says they work hard. A recruiter wants to see it: what you did, and how many." },
  { text: D.TILLS_LINE, correct: true, why: "A doing word first (Served), and figures: about 300 customers a day, every shift." },
];

const ROTA_PICK: PickOption[] = [
  { text: "Did the rota sometimes when the manager was off.", why: "\"Did\" and \"sometimes\" make it sound small. Say what you did, for how many people, for how long." },
  { text: D.GOOD.rota, correct: true, why: "Planned: a doing word an office understands. 12 staff and three months show it was real responsibility." },
  { text: "Rota duties as required.", why: "That could mean anything. There's no doing word and no figure." },
];

const linesSeed: SimSeed = {
  open: [`notepad:${D.NOTES_PATH}`, `word:${D.LINES_PATH}`],
  closeExcel: true,
  closeEdge: true,
  needs: {
    folders: ["Documents"],
    files: [
      { path: D.NOTES_PATH, content: D.NOTES_TEXT, modified: NOW - 3_600_000, fresh: true },
      { path: D.LINES_PATH, content: writeDoc(D.linesDoc()), modified: NOW - 600_000, fresh: true },
    ],
  },
};

export const WORDS_DO: DoIt = {
  format: "From rough notes to office words",
  intro: "Jordan's notes about the job at Coopers are open in Notepad. Turn them into lines a recruiter reads in seconds: a doing word first, and a figure in every line. Then list the skills from this course by name.",
  steps: [
    {
      kind: "pick",
      id: "m13-words-tills",
      say: "Jordan's note says: \"tills every shift, about 300 customers a day, cash always right\". Which line would you put on a CV?",
      hints: ["Look for a line that starts with what Jordan did, and has a number in it.", "The best line starts with a doing word (Served) and keeps the figures from the note."],
      didIt: "I chose the line that starts with a doing word and keeps the figures.",
      done: "That's the pattern for every line: a doing word, then a figure.",
      options: TILLS_PICK,
      check: pickCheck(TILLS_PICK),
    },
    {
      kind: "sim",
      id: "m13-words-stock",
      say: "In Word, click the grey line [Stock counts: type your line here] and type a line about the stock counts in office words: start with a doing word, and keep the figures from the note. Then press Check my answer.",
      hints: ["The note says: stock count every Monday, 400 lines, no mistakes at the audit. Start with Counted or Checked.", `For example: ${D.GOOD.stock}`],
      didIt: `I typed over the grey line: ${D.GOOD.stock}`,
      done: "Counted, 400 lines, every week, no errors. A recruiter can picture it.",
      seed: linesSeed,
      showMe: "word.page",
      perform: [{ action: "openDocument", arg: D.LINES_PATH }, { action: "replaceText", arg: { text: D.PH.stock, with: D.GOOD.stock } }],
      commit: "button",
      check: C.linesStep(["stock"], ["stock"]),
    },
    {
      kind: "pick",
      id: "m13-words-rota",
      say: "Jordan's note says: \"did the rota when Mandy was off. 12 staff, 3 months\". Which line says it best?",
      hints: ["Which one has a doing word an office would use, and both numbers?", "Planned is the doing word. 12 staff and three months are the figures."],
      didIt: "I chose the line with Planned, 12 staff and three months.",
      done: "Same job, told properly. Now type it, and the one about new starters.",
      options: ROTA_PICK,
      check: pickCheck(ROTA_PICK),
    },
    {
      kind: "sim",
      id: "m13-words-more",
      say: "Type your line about the rota over [The rota: type your line here], and a line about training new starters over [New starters: type your line here]. A doing word first, a figure in each. Then press Check my answer.",
      hints: ["The notes say: 12 staff for 3 months on the rota, and 6 new starters last year who all stayed. Never write \"responsible for\" or \"hard worker\".", `For example: ${D.GOOD.rota} And: ${D.GOOD.train}`],
      didIt: "I typed a line about the rota and a line about training new starters, each with a doing word and a figure.",
      done: "Five lines, each one something Jordan did, with a number to show it.",
      showMe: "word.page",
      perform: [
        { action: "replaceText", arg: { text: D.PH.rota, with: D.GOOD.rota } },
        { action: "replaceText", arg: { text: D.PH.train, with: D.GOOD.train } },
      ],
      commit: "button",
      check: C.linesStep(["stock", "rota", "train"], ["rota", "train"]),
    },
    {
      kind: "sim",
      id: "m13-words-skills",
      say: "Under Skills, type the skills this course gave you, one on each line, by the names adverts use: Outlook, Excel formulas and filters, Teams, shared files (OneDrive or SharePoint), spotting scams, and using Copilot safely. Then press Ctrl+S to save.",
      hints: ["Recruiters search for skills by name. \"Good with computers\" doesn't match anything; \"Excel formulas and filters\" does.", `Click the grey line under Skills and type, pressing Enter after each:\n${D.SKILL_LINES.join("\n")}\nThen press Ctrl+S.`],
      didIt: "I typed six skills under Skills, one on each line, by name, and pressed Ctrl+S.",
      done: "Saved. Those six lines are everything the course has taught you, in words adverts use.",
      showMe: "word.page",
      perform: [
        { action: "replaceText", arg: { text: D.PH.skills, with: D.SKILL_LINES[0] } },
        ...D.SKILL_LINES.slice(1).flatMap((l) => [{ action: "wordKey", arg: "Enter" }, { action: "typeText", arg: l }]),
        { action: "wordSave" },
      ],
      commit: "auto",
      check: C.skillsSaveStep,
      keyNote: "Ctrl+S saves. If your browser grabs it, use File, Save.",
    },
  ],
};

/* ── 2. A CV for a desk job ────────────────────────────────────────── */

const cvSeed: SimSeed = {
  open: [`word:${D.POOR_PATH}`],
  closeExcel: true,
  closeEdge: true,
  needs: { folders: ["Documents"], files: [{ path: D.POOR_PATH, content: writeDoc(D.poorCvDoc()), modified: NOW - 30 * 86_400_000, fresh: true }], clear: [D.CV_DOCX, D.CV_PDF] },
};

export const CV_DO: DoIt = {
  format: "Put a CV right",
  intro: "Jordan's CV is open in Word. A recruiter gives a CV a few seconds, and this one has the wrong things at the top, a weak profile, jobs in the wrong order and spelling slips. Put it right, one part at a time.",
  steps: [
    {
      kind: "sim",
      id: "m13-cv-top",
      say: "Start at the top. Delete CURRICULUM VITAE, your date of birth and your marital status, and change the street address to just Leicester. Your name stays first, then your town, phone and email. Then press Check my answer.",
      hints: ["A UK CV doesn't need a title, a date of birth, a marital status or a full address. Your name is the title.", `Select each line and press Delete. Select ${D.STREET} and type Leicester over it.`],
      didIt: "I deleted CURRICULUM VITAE, the date of birth and the marital status, and changed the address to Leicester.",
      done: "Name, town, phone, email. Nothing else at the top.",
      seed: cvSeed,
      showMe: "word.page",
      perform: [
        { action: "openDocument", arg: D.POOR_PATH },
        { action: "deleteParas", arg: { from: "CURRICULUM VITAE" } },
        { action: "deleteParas", arg: { from: D.DOB, to: D.MARITAL } },
        { action: "replaceText", arg: { text: D.STREET, with: "Leicester" } },
      ],
      commit: "button",
      check: C.topStep,
    },
    {
      kind: "sim",
      id: "m13-cv-profile",
      say: "Now the profile. Type over \"I am a hard worker who is looking for any job.\" with about three lines: who you are, what you've done (with a number) and the job you want. Then press Check my answer.",
      hints: ["The profile is the first thing a recruiter reads. Use the lines you wrote in Lesson 1: six years with customers, the placement, the skills.", `For example: ${D.GOOD_PROFILE}`],
      didIt: "I typed a three-line profile over the old one: six years with customers, the placement, and the job I want.",
      done: "Now the top of the CV says why Jordan fits the job.",
      showMe: "word.page",
      perform: [{ action: "replaceText", arg: { text: D.WEAK_PROFILE, with: D.GOOD_PROFILE } }],
      commit: "button",
      check: C.profileStep,
    },
    {
      kind: "sim",
      id: "m13-cv-order",
      say: "Experience starts with Jordan's oldest job. Put it newest first: the Northfield placement at the top, then caring for a family member, then Coopers. Move each job with its dates and its lines (select them, Ctrl+X, click where it goes, Ctrl+V). Then press Check my answer.",
      hints: ["Recruiters read the top job first, so it should be your latest: the office placement.", "Select from the Northfield title to the end of its line about deliveries, press Ctrl+X, click at the start of the Coopers title and press Ctrl+V. Then move the carer job the same way, above Coopers."],
      didIt: "I cut the Northfield placement and pasted it at the top of Experience, then moved the carer job above Coopers.",
      done: "Newest first: the office placement is the first job a recruiter sees.",
      showMe: "word.page",
      perform: [
        { action: "moveParas", arg: { from: D.ROLE.placement, to: D.DONE_LINE.placement, before: D.ROLE.coopers } },
        { action: "moveParas", arg: { from: D.ROLE.carer, to: D.DONE_LINE.carer, before: D.ROLE.coopers } },
      ],
      commit: "button",
      check: C.experienceStep,
    },
    {
      kind: "sim",
      id: "m13-cv-tidy",
      say: "Two last things. Fix the spelling slips Word has underlined (Home, then Editor). Then delete the long run of empty lines above Education, so the CV fits on one or two pages. Then press Check my answer.",
      hints: ["One spelling slip can put a CV on the no pile. The empty lines push Education on to a page of its own.", "Home, then Editor: change calender, seperate and deliverys. Then select the empty lines above Education and press Delete."],
      didIt: "I fixed calender, seperate and deliverys with the Editor, and deleted the empty lines above Education.",
      done: "No slips, and it fits on two pages.",
      showMe: "word.rb.editor",
      perform: [
        { action: "fixSpelling", arg: { all: true } },
        { action: "deleteBlanks", arg: { after: D.DONE_LINE.coopers[1] } },
      ],
      commit: "button",
      check: C.tidyStep,
    },
    {
      kind: "sim",
      id: "m13-cv-headings",
      say: "The section headings are all different: some bold, some underlined, Skills a Heading 2. Make Profile, Skills, Experience and Education all Heading 1, with Styles on the Home tab.",
      hints: ["Bold text only looks like a heading. A heading style makes them match, and tools that read CVs can find each section.", "Click in Profile and choose Heading 1 in Styles. Do the same for Skills, Experience and Education."],
      didIt: "I clicked in each section heading and chose Heading 1 in Styles.",
      done: "Four matching headings: anyone can find each section at a glance.",
      showMe: "word.styles",
      perform: [{ action: "applyStyle", arg: { texts: ["Profile", "Skills", "Experience", "Education"], style: "Heading 1" } }],
      commit: "auto",
      check: C.headingsStep,
    },
    {
      kind: "sim",
      id: "m13-cv-save",
      say: `Save it with a name a recruiter can find: press F12 (Save As) and save it in Documents as "${D.CV_NAME}". Then make the PDF you'll send: File, Export, Create PDF, with the same name, in Documents.`,
      hints: ["A file called CV new FINAL tells nobody whose it is. A PDF looks the same on every computer, so it's what you send.", `F12, Documents, type ${D.CV_NAME}, Save. Then File, Export, Create PDF/XPS, Documents, ${D.CV_NAME}, Publish.`],
      didIt: `I saved the CV in Documents as ${D.CV_NAME}, then exported a PDF with the same name.`,
      done: "Your name on the file, and a PDF ready to send.",
      showMe: "word.file",
      perform: [
        { action: "wordSaveAs", arg: { folder: "Documents", name: D.CV_NAME } },
        { action: "wordPdf", arg: { folder: "Documents", name: D.CV_NAME } },
      ],
      commit: "auto",
      check: C.cvSaveStep,
      keyNote: "F12 is Save As. If your browser grabs it, use File, Save As.",
    },
  ],
};

/* ── 3. Indeed and LinkedIn ────────────────────────────────────────── */

const MARLOWE = jobById(TARGET)!;

const ASK_PICK: PickOption[] = [
  { text: "Experience helping customers", correct: true, why: "" },
  { text: "Confident with Outlook, Word and Excel", correct: true, why: "" },
  { text: "Organised, with care for records and files", correct: true, why: "" },
  { text: "Booking appointments and keeping a calendar", correct: true, why: "" },
  { text: "Able to start in January", correct: true, why: "" },
  { text: "A full driving licence", why: "The advert says a driving licence is not needed: read What we offer." },
  { text: "Experience in lettings or property", why: "The advert says full training is given in how lettings work, so it isn't asked for." },
  { text: "A university degree", why: "The advert doesn't mention a degree. Only answer what it actually asks for." },
];

function Advert() {
  return (
    <div className="dr2-m13-advert">
      <b>
        {MARLOWE.title}, {MARLOWE.employer}
      </b>
      {MARLOWE.about.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p>
        <i>What we&apos;re looking for:</i> {MARLOWE.asks.join(". ")}.
      </p>
      <p>
        <i>What we offer:</i> {MARLOWE.offers.join(". ")}
      </p>
    </div>
  );
}

const jobsSeed: SimSeed = {
  open: ["outlook", `edge:${RW_HOME}`],
  closeExcel: true,
  closeWord: true,
  needs: { folders: ["Documents"], files: D.cvFiles(NOW), web: { freshJobs: true } },
};

export const JOBS_DO: DoIt = {
  format: "Find it, then apply",
  intro: "Roleways is a jobs site, made up for practice. Sites like Indeed and LinkedIn work the same way: search, filter, read the advert, apply with your CV and a message. Find Jordan's job near Leicester, and watch for the advert that isn't real.",
  steps: [
    {
      kind: "sim",
      id: "m13-jobs-search",
      say: "Edge is open on Roleways. Search for admin jobs in Leicester: type admin in What and Leicester in Where, press Search. Then use the filters: Full-time, and Within 10 miles.",
      hints: ["A search finds every job with the word in it. The filters take away the ones Jordan can't do: part-time, or too far.", "Type admin and Leicester, press Search. On the left choose Full-time under Job type, and Within 10 miles under Distance."],
      didIt: "I searched for admin jobs in Leicester, then filtered to Full-time within 10 miles.",
      done: "Three full-time admin jobs near Leicester. Look closely at each one.",
      seed: jobsSeed,
      showMe: "jobs.what",
      perform: [
        { action: "jobsSearch", arg: { what: "admin", where: "Leicester" } },
        { action: "jobsFilter", arg: { jobType: "Full-time", miles: 10 } },
      ],
      commit: "auto",
      check: C.searchStep,
    },
    {
      kind: "pick",
      id: "m13-jobs-asks",
      say: "Here is the Office Administrator advert from Marlowe Property Services. Tick the five things it asks for. Your message will answer each one.",
      hints: ["Read What we're looking for line by line. Then check What we offer: it rules some things out.", "Five are in What we're looking for. A driving licence, property experience and a degree are not asked for."],
      didIt: "I ticked the five things the advert asks for: customers, Outlook, Word and Excel, records and files, appointments and a calendar, and starting in January.",
      done: "Five things to answer. A message that answers them stands out from the ones that don't.",
      show: <Advert />,
      several: true,
      options: ASK_PICK,
      check: pickCheck(ASK_PICK, true, "All five. Your message will answer each one."),
    },
    {
      kind: "sim",
      id: "m13-jobs-apply",
      say: `Open Marlowe Property Services' Office Administrator advert and press Apply now. Attach your CV as the PDF (${D.CV_NAME}.pdf, in Documents), and write a short message that answers the five things it asks for. Send it, then open Roleways' email in Outlook.`,
      hints: ["Attach the PDF, not the Word file, and not the old CV from 2019. A message that could go to any job gets skipped: answer this advert.", `For example:\n${D.GOOD_MESSAGE}`],
      didIt: `I applied for the Office Administrator job with ${D.CV_NAME}.pdf and a message answering the five things the advert asks for, then opened Roleways' email.`,
      done: "Applied, with the right file and a message written for this job. The email is your proof.",
      showMe: `jobs.result.${TARGET}`,
      perform: [
        { action: "jobsApply", arg: { job: TARGET, file: D.CV_PDF, message: D.GOOD_MESSAGE } },
        { action: "openMail", arg: `rw-applied-${TARGET}` },
      ],
      commit: "auto",
      check: C.applyStep,
    },
    {
      kind: "sim",
      id: "m13-jobs-scam",
      say: "One of the three adverts isn't a real job. Find it: it wants money from you, asks you to message on WhatsApp, and pays far too much. Don't apply. Open it and press Report this job, and tick what's wrong with it.",
      hints: ["A real employer never charges you for checks or training, and doesn't move you off the site to a messaging app.", "In Edge, go back to the results and open Office Assistant, Work from Home, from QuickStart. Press Report this job, tick the reasons, and send."],
      didIt: "I opened the QuickStart advert, pressed Report this job, ticked that it asks for money, moves you off the site and is too good to be true, and sent it.",
      done: "Reported, so the site can take it down before someone pays.",
      showMe: `jobs.result.${SCAM}`,
      perform: [{ action: "jobsReport", arg: { job: SCAM, reasons: ["pay", "offsite", "tooGood"] } }],
      commit: "auto",
      check: C.scamStep,
    },
    {
      kind: "sim",
      id: "m13-jobs-profile",
      say: "Employers search profiles too. Open My profile on Roleways and write a headline (the job you want, and what you bring) and a two-line summary with a number in it. Then press Save profile.",
      hints: ["A headline like \"Looking for work\" tells an employer nothing. Say the job, then your strengths.", `Headline: ${D.HEADLINE}\nSummary: ${D.SUMMARY}`],
      didIt: "I wrote a headline and a two-line summary on my profile, and saved it.",
      done: "Now employers searching for an office administrator in Leicester can find Jordan.",
      showMe: "jobs.nav.profile",
      perform: [{ action: "jobsProfile", arg: { headline: D.HEADLINE, summary: D.SUMMARY } }],
      commit: "auto",
      check: C.profileStep3,
    },
  ],
};

/* ── 4. Typing and Excel tests ─────────────────────────────────────── */

const testsSeed: SimSeed = {
  open: [`edge:${FR_TESTS}`],
  closeExcel: true,
  closeWord: true,
  needs: { folders: ["Documents", "Downloads"], clear: [EXCEL_PATH, EXCEL_SAVED], web: { freshJobs: true } },
};

const formula = (cell: string, before: string, drag: string, after: string) => ({ action: "typeFormula", arg: { cell, parts: [before, { drag }, after] } });

export const TESTS_DO: DoIt = {
  format: "The agency's tests",
  intro: "Fernley Recruitment, an agency (made up for practice), wants two tests before it puts Jordan forward: typing, and Excel. The Excel test is in a real workbook. There's a clock, but it never fails anyone: take your time and get it right.",
  steps: [
    {
      kind: "sim",
      id: "m13-tests-typing",
      say: "Press Start the typing test. Type the passage into the box exactly, capitals and full stops too, then press Finish. You need 95% accuracy; any steady speed is fine. Pasting is switched off.",
      hints: ["Accuracy matters more than speed. Check each word against the passage as you go.", "Click in the box and type the passage word for word. Press Finish when you reach the end."],
      didIt: "I typed the passage into the box for you, so this result is marked as helped. Try it yourself with Try again.",
      done: "Passed. Most agencies ask for 95% or better, at a speed you can keep up.",
      seed: testsSeed,
      showMe: "agency.typing",
      perform: [{ action: "typingTest" }],
      commit: "auto",
      check: C.typingStep,
    },
    {
      kind: "sim",
      id: "m13-tests-start",
      say: "Now the Excel test. Go back to the tests page, press Start the Excel test, and read the six tasks. The workbook opens in Excel.",
      hints: ["The clock starts when you press Start. It's there to show you, not to fail you.", "Press Back to tests, then Start the Excel test. Excel opens with the workbook."],
      didIt: "I pressed Start the Excel test. The workbook opened in Excel.",
      done: "The workbook is open. Do the tasks in order.",
      showMe: "agency.excel",
      perform: [{ action: "excelTestStart" }],
      commit: "auto",
      check: C.startExcelStep,
    },
    {
      kind: "sim",
      id: "m13-tests-total",
      say: "Task 1: in D13, total the Amount column with a formula.",
      hints: ["A total is SUM over the amounts: D2 to D11. Not the heading, not the empty row.", "Click D13, type =SUM(D2:D11) and press Enter."],
      didIt: "I typed =SUM(D2:D11) in D13.",
      done: "A formula, so the total changes if an amount does.",
      showMe: "excel.namebox",
      perform: [formula("D13", "=SUM(", "D2:D11", ")")],
      commit: "auto",
      check: C.totalStep,
    },
    {
      kind: "sim",
      id: "m13-tests-sort",
      say: "Task 2: sort the orders by Customer, A to Z.",
      hints: ["Click one cell in the Customer column, not the whole column: Excel moves whole rows together.", "Click B2, then Data, Sort A to Z."],
      didIt: "I clicked a customer and pressed Sort A to Z on the Data tab.",
      done: "In customer order, each order still on its own row.",
      showMe: "excel.tab.data",
      perform: [{ action: "selectCell", arg: "B2" }, { action: "sort", arg: { col: "B", dir: "asc" } }],
      commit: "auto",
      check: C.sortStep13,
    },
    {
      kind: "sim",
      id: "m13-tests-count",
      say: "Task 3: in G1, count the North orders with COUNTIF.",
      hints: ["COUNTIF counts the cells in a range that match: the Region column, matching North.", "Click G1 and type =COUNTIF(C2:C11,\"North\") then press Enter."],
      didIt: "I typed =COUNTIF(C2:C11,\"North\") in G1.",
      done: "4 North orders, counted by Excel, not by eye.",
      showMe: "excel.namebox",
      perform: [formula("G1", "=COUNTIF(", "C2:C11", ",\"North\")")],
      commit: "auto",
      check: C.countStep,
    },
    {
      kind: "sim",
      id: "m13-tests-money",
      say: "Task 4: format D2 to D13 as currency: a £ sign and 2 decimal places.",
      hints: ["Select the amounts and the total together, then one click does them all.", "Drag from D2 to D13, then on the Home tab choose Currency (the £ button, or Number Format, Currency)."],
      didIt: "I selected D2 to D13 and chose Currency.",
      done: "Every amount and the total show pounds and pence.",
      showMe: "excel.tab.home",
      perform: [{ action: "format", arg: { range: "D2:D13", what: "currency" } }],
      commit: "auto",
      check: C.currencyStep,
    },
    {
      kind: "sim",
      id: "m13-tests-filter",
      say: "Task 5: filter the Region column to show only North.",
      hints: ["A filter hides rows; it doesn't delete them.", "Data, Filter. Click the arrow on Region, untick Select All, tick North, OK."],
      didIt: "I turned on the filter and showed only North in Region.",
      done: "Only the North orders on show; the rest are hidden, not gone.",
      showMe: "excel.tab.data",
      perform: [{ action: "filter", arg: { col: "C", values: ["North"] } }],
      commit: "auto",
      check: C.filterStep13,
    },
    {
      kind: "sim",
      id: "m13-tests-save",
      say: `Task 6: save it in Documents as "${EXCEL_SAVE_NAME}", exactly as the test asks.`,
      hints: ["The agency finds your test by its name. A name that's nearly right is a name they can't find.", `Press F12 (Save As), choose Documents, type ${EXCEL_SAVE_NAME} and press Save.`],
      didIt: `I saved the workbook in Documents as ${EXCEL_SAVE_NAME}.`,
      done: "All six tasks, saved where and as they asked.",
      showMe: "excel.qat.save",
      perform: [{ action: "excelSaveAs", arg: { folder: "Documents", name: EXCEL_SAVE_NAME } }],
      commit: "auto",
      check: C.excelSaveStep,
      keyNote: "F12 is Save As. If your browser grabs it, use File, Save As.",
    },
  ],
};

/* ── 5. Video interviews ───────────────────────────────────────────── */

const accepted = (e: CalEvent): CalEvent => ({ ...e, response: "accepted" });
const meeting = (state: "none" | "left") => ({ eventId: D.INTERVIEW.id, title: D.INTERVIEW.title, script: INTERVIEW_SCRIPT, state, part: "interview", camera: true, mic: true });
const LOG_FILE = { path: D.LOG_PATH, content: D.LOG_CONTENT(), modified: NOW - 10 * 86_400_000 };

const inviteSeed: SimSeed = { open: ["outlook"], clock: "09:10", closeExcel: true, closeWord: true, closeEdge: true, needs: { events: [D.INTERVIEW], messages: [D.INVITE_MSG], contacts: D.CONTACTS } };
const joinSeed: SimSeed = {
  open: [`excel:${D.LOG_PATH}`, "outlook"],
  clock: "16:24",
  closeWord: true,
  closeEdge: true,
  needs: { folders: ["Documents/My work"], files: [LOG_FILE], events: [accepted(D.INTERVIEW)], remind: [D.INTERVIEW.id], contacts: D.CONTACTS, teams: { meeting: meeting("none") } },
};
const afterSeed: SimSeed = { open: ["outlook"], clock: "17:05", closeExcel: true, closeWord: true, closeEdge: true, needs: { events: [accepted(D.INTERVIEW)], contacts: D.CONTACTS, teams: { meeting: meeting("left") } } };

const THANKS_BODY = "Dear Neil,\n\nThank you for interviewing me this afternoon for the Office Administrator job. I enjoyed hearing about how your office looks after tenants, and I'd be glad to bring my experience with customers and Excel to the team.\n\nKind regards,\nJordan Miles";

const answer = (n: number, say: string, done: string): SimStep => ({
  kind: "sim",
  id: `m13-int-q${n + 1}`,
  say,
  hints: ["A strong answer answers the question asked, with a real example and how it turned out. The weaker ones leave something out.", "When Neil asks, press Mic to unmute, then choose the answer with a real example and how it turned out, and press Say this."],
  didIt: `I unmuted and gave the answer with a real example: "${INTERVIEW_QS[n].strong.slice(0, 60)}..."`,
  done,
  showMe: "meeting.talk",
  perform: [{ action: "talk" }],
  commit: "auto",
  check: C.answerStep(n),
});

export const INTERVIEW_DO: DoIt = {
  format: "The video interview",
  intro: "Marlowe Property Services has invited Jordan to a Teams interview with Neil Barton, their office manager. Accept it, join properly and a few minutes early, answer his questions well, and send a thank-you after.",
  steps: [
    {
      kind: "sim",
      id: "m13-int-accept",
      say: "Neil's invitation is in your Inbox: an interview at 16:30 today. Open it and press Accept, so it goes in your calendar with its Join button.",
      hints: ["Accepting puts it in your calendar, and the calendar reminds you before it starts.", "Open Neil Barton's email in the Inbox and press Accept."],
      didIt: "I opened Neil's invitation and pressed Accept. It's in my calendar at 16:30.",
      done: "In the calendar, with a reminder and a Join button.",
      seed: inviteSeed,
      showMe: `outlook.msg.${D.INVITE_MSG.id}`,
      perform: [{ action: "respondInvite", arg: { msgId: D.INVITE_MSG.id, answer: "accepted" } }],
      commit: "auto",
      check: inviteStep({ eventId: D.INTERVIEW.id, title: D.INTERVIEW.title, organiser: "Neil", want: "accept" }),
    },
    {
      kind: "sim",
      id: "m13-int-join",
      say: "It's 16:24: six minutes to go. Your delivery log is open in Excel, ready to show. Join now, from the reminder at the bottom right (or open the meeting in your calendar and press Join).",
      hints: ["Join five minutes early: it gives you time to check your camera and sound before Neil arrives.", "Press Join on the reminder at the bottom right."],
      didIt: "I pressed Join on the reminder, six minutes early.",
      done: "On the screen before the meeting. Nobody can see or hear you yet.",
      seed: joinSeed,
      showMe: "toast.reminder.join",
      perform: [{ action: "joinMeeting", arg: { eventId: D.INTERVIEW.id, from: "reminder" } }],
      commit: "auto",
      check: prejoinStep(D.INTERVIEW.id, D.INTERVIEW.title),
    },
    {
      kind: "sim",
      id: "m13-int-set",
      say: "You're joining as a guest, so type your full name. Neil asked for camera and microphone on. Blur your background (Effects and avatars, then Standard blur), then press Join now.",
      hints: ["Your name is what Neil sees. Blur hides the room behind you, so he looks at you.", "Type Jordan Miles. Check the camera and microphone switches are on. Effects and avatars, Standard blur, then Join now."],
      didIt: "I typed Jordan Miles, kept the camera and microphone on, blurred my background and pressed Join now.",
      done: "In, on time, looking and sounding ready.",
      showMe: "meeting.prejoin.name",
      perform: [{ action: "prejoin", arg: { name: "Jordan Miles", camera: true, mic: true, bg: "blur" } }, { action: "joinNow" }],
      commit: "auto",
      check: C.joinInterviewStep,
    },
    {
      kind: "sim",
      id: "m13-int-hello",
      say: "Neil asks if you can hear him: press Talk to answer. Then he asks you to mute while he talks about the job: press Mic at the top.",
      hints: ["Talk only works with your microphone on. Muting while someone else talks stops your room's noise getting in.", "Press Talk on the card. When Neil asks, press Mic at the top so it shows a line through it."],
      didIt: "I pressed Talk to say hello, then pressed Mic to mute when Neil asked.",
      done: "Heard, then muted while Neil talks.",
      showMe: "meeting.talk",
      perform: [{ action: "talk" }, { action: "waitAsk", arg: { kind: "mic" } }, { action: "setMic", arg: false }],
      commit: "auto",
      check: C.helloMuteStep,
    },
    answer(0, "Neil's first question: a time you dealt with an unhappy customer. Unmute (Mic), then choose the strongest of the four answers and press Say this.", "A real example, and how it turned out."),
    answer(1, "Next: how you keep track of lots of jobs. Unmute if you need to, and choose the strongest answer.", "A method, a number and a result: that's what interviewers listen for."),
    {
      kind: "sim",
      id: "m13-int-share",
      say: "Neil asks to see your delivery log. Press Share, and under Window choose the Excel window with the Delivery log (not Screen, which shows your inbox). When he's seen it, press Stop sharing.",
      hints: ["Screen shows everything, emails included. A window shows only that window.", "Press Share, then under Window click the Delivery log example picture. When Neil says so, press Stop sharing at the top."],
      didIt: "I shared just the Delivery log window, then pressed Stop sharing when Neil said so.",
      done: "Neil saw your work, and nothing else.",
      showMe: "meeting.share",
      perform: [{ action: "shareWindow", arg: { match: "Delivery log" } }, { action: "waitAsk", arg: { kind: "stopShare" } }, { action: "stopShare" }],
      commit: "auto",
      check: C.shareLogStep,
    },
    {
      kind: "sim",
      id: "m13-int-leave",
      say: "Last question: why you want this job. Choose the strongest answer. When Neil says goodbye, press Leave at the top right.",
      hints: ["Say what suits you about the work, not just that you need a job. Leave once he's finished, not before.", "Unmute, choose the answer about the placement and the advert, press Say this. When Neil says goodbye, press Leave."],
      didIt: "I gave the answer about the placement and the advert, waited for Neil's goodbye, and pressed Leave.",
      done: "A good finish, and left properly.",
      showMe: "meeting.talk",
      perform: [{ action: "talk" }, { action: "waitAsk", arg: { kind: "leave" } }, { action: "leaveMeeting" }],
      commit: "auto",
      check: C.lastThenLeaveStep,
    },
    {
      kind: "sim",
      id: "m13-int-thanks",
      say: "Same afternoon: send Neil a short thank-you email from Outlook. Thank him for the interview, say you'd like the job, and sign it with your name.",
      hints: ["A short thank-you the same day is polite, and it puts your name in front of him once more.", "New mail, To: Neil Barton, Subject: Thank you for the interview. Thank him for today's interview for the Office Administrator job, and sign it Jordan Miles."],
      didIt: "I emailed Neil a short thank-you for the interview, signed Jordan Miles.",
      done: "Sent the same day. Now you wait for Friday.",
      seed: afterSeed,
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "neil", field: "to", address: NEIL } },
        { action: "typeSubject", arg: "Thank you for the interview" },
        { action: "typeBody", arg: THANKS_BODY },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.thanksStep,
      holdSend: C.thanksHold,
    },
  ],
};

export const M13_DO = [WORDS_DO, CV_DO, JOBS_DO, TESTS_DO, INTERVIEW_DO];
export const M13_SIM_STEPS: SimStep[] = M13_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
