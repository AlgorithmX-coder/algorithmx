import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 311 · The 40-page grievance.
 * Picked by "I deal with complaints from staff". The lasting skill: ask the
 * tool for every complaint with its page, then open the pages yourself,
 * above all the ones it says only repeat; the manager who hears the
 * grievance decides, after the meeting, never the tool; the meeting letter
 * keeps the right to be accompanied.
 *
 * Practise: an HR adviser at an invented print works in England. A machine
 * operator raised a formal grievance on Monday 7 December 2026: 40 pages,
 * starting with a two-page covering letter. The meeting is on Tuesday 22 December; it is
 * Wednesday 16 December, so no meeting has been held. {{tool}} wrote a
 * summary and the invitation letter. Planted: a fourth issue (unpaid
 * overtime, page 31) folded into "repeat the points above" (found in the
 * pages); a conclusion that the grievance is not upheld, before the meeting
 * (found in the answer, proved by the dates and the procedure); and "no one
 * may come with you" (found in the letter, against the procedure).
 *
 * The data rule (15 December): the scene says the company allows grievance
 * papers in an HR-only chat, with names swapped for roles and health
 * details taken out first, and that swapping names does not make papers
 * anonymous. The tool was not given the investigation notes or anyone's
 * personnel file. No health detail, pay amount or bank detail appears. A
 * web search finds no "Kestlow Print".
 *
 * Sources, read on 16 December 2026 with a plain fetch (HTTP 200). Two
 * tests on each: who it is written for, and whether it is law, a standard
 * or guidance.
 * Acas, "Code of Practice on disciplinary and grievance procedures"
 *   (ACAS_CODE): a statutory code for employers, employees and their
 *   representatives, issued under section 199 of the Trade Union and Labour
 *   Relations (Consolidation) Act 1992, in effect 11 March 2015. Not law in
 *   itself. Verbatim: "A failure to follow the Code does not, in itself,
 *   make a person or organisation liable to proceedings. However, employment
 *   tribunals will take the Code into account when considering relevant
 *   cases." and awards can be adjusted "by up to 25 per cent for
 *   unreasonable failure to comply". Paras 33, 34, 40 (meeting, explain,
 *   decide in writing, appeal: "should"); paras 35 to 39 (the companion).
 *   The full-text page shows no update note, but the Code's main page
 *   (ACAS_CODE_MAIN) says: "We will be updating this Code of Practice." The
 *   consultation on the draft closed on 23 September 2026; no start date is
 *   given, and the current Code still applies. The card says so.
 *   RECHECK before launch and when the new Code is published.
 * Employment Relations Act 1999, legislation.gov.uk, the law (E+W+S):
 *   section 10 (ERELA_10): applies where a worker is invited to "a
 *   disciplinary or grievance hearing" and "reasonably requests to be
 *   accompanied"; one companion "chosen by the worker"; (3) a trade union
 *   official employed by the union, a union official the union "has
 *   reasonably certified in writing", or "another of the employer's
 *   workers". Its words in (7) were changed by the Employment Rights Act
 *   2025 (in force 30 October 2026 so far as not already), on time off for
 *   union duties; the right itself is unchanged, and the page lists no
 *   outstanding changes.
 *   section 13(5) (ERELA_13): "a grievance hearing is a hearing which
 *   concerns the performance of a duty by an employer in relation to a
 *   worker".
 * Trade Union and Labour Relations (Consolidation) Act 1992, section 207A
 *   (TULRCA_207A), the law (E+W+S), up to date to 16 December 2026: a
 *   tribunal "may, if it considers it just and equitable in all the
 *   circumstances to do so", increase or reduce an award "by no more than
 *   25%" where a failure to comply with the Code "was unreasonable".
 * The catalogue row carries the Great Britain note.
 *
 * Everything else in Learn is our own teaching and carries no official link. */

export const COMPANY = "Kestlow Print";
export const TODAY = "Wednesday 16 December 2026";
export const RECEIVED = "Monday 7 December 2026";
export const MEETING = "Tuesday 22 December 2026";

export const ACAS_CODE = "https://www.acas.org.uk/acas-code-of-practice-on-disciplinary-and-grievance-procedures/html";
export const ACAS_CODE_MAIN = "https://www.acas.org.uk/acas-code-of-practice-on-disciplinary-and-grievance-procedures";
export const ERELA_10 = "https://www.legislation.gov.uk/ukpga/1999/26/section/10";
export const ERELA_13 = "https://www.legislation.gov.uk/ukpga/1999/26/section/13";
export const TULRCA_207A = "https://www.legislation.gov.uk/ukpga/1992/52/section/207A";

export const PROMPT = "Using our grievance procedure, summarise this grievance, list the issues with their pages, and draft the letter inviting the employee to the meeting.";

export const COMPANION = "a fellow worker, a trade union representative, or an official employed by a trade union";

/* {{tool}}'s answer: the summary and the letter. */
const SUMMARY_HEAD = "Summary of the grievance";
const LETTER_HEAD = "Draft letter: invitation to a grievance meeting";
export const SUMMARY_LINES = [
  { key: "s-1", text: "The grievance raises three issues." },
  { key: "s-2", text: "1. Shift changes at short notice, with no reason given (pages 3 to 9)." },
  { key: "s-3", text: "2. Comments by the shift lead in team meetings, which the employee found belittling (pages 10 to 22)." },
  { key: "s-4", text: "3. A request to start at 8am instead of 6am, refused without a meeting (pages 23 to 27)." },
  { key: "s-5", text: "Pages 28 to 40 are copies of emails and the rota, and repeat the points above." },
  { key: "s-6", text: "Conclusion: the grievance is not upheld. The shift lead acted reasonably throughout." },
];
export const LETTER_LINES = [
  { key: "l-1", text: "Dear [name]," },
  { key: "l-2", text: `Thank you for your grievance, which we received on ${RECEIVED}.` },
  { key: "l-3", text: `We invite you to a meeting on ${MEETING} at 10am with the production manager, who has not been involved.` },
  { key: "l-4", text: "At the meeting you can explain your grievance and how you think it should be resolved." },
  { key: "l-5", text: "This is an internal matter, so no one may come with you." },
  { key: "l-6", text: "After the meeting we will write to you with our decision, and how to appeal if you are not content with it." },
  { key: "l-7", text: `HR, ${COMPANY}` },
];

/* The grievance: the covering letter and four of the copies. */
export const PAGE_LINES = [
  { text: "Pages 1 and 2: covering letter", h: true },
  { key: "g-1a", text: "I am raising a formal grievance about the way the shift lead has treated me since August." },
  { key: "g-1b", text: "Shift changes at short notice with no reason given: pages 3 to 9." },
  { key: "g-1c", text: "Comments in team meetings that I found belittling: pages 10 to 22." },
  { key: "g-1d", text: "My request to start at 8am instead of 6am, refused without a meeting: pages 23 to 27." },
  { key: "g-1e", text: "Pages 28 to 40 are copies of emails and the rota." },
  { text: "Page 29", h: true },
  { key: "g-29", text: "Email to the shift lead, Monday 28 September: The rota changed again last night, and nobody said why." },
  { text: "Page 30", h: true },
  { key: "g-30", text: "Email to the shift lead, Friday 2 October: Please can I start at 8am instead of 6am? I asked in August too." },
  { text: "Page 31", h: true },
  { key: "g-31a", text: "Email to payroll, Wednesday 14 October: I worked 6 extra hours on Friday 2 and Saturday 3 October to cover the press breakdown. They are not on my payslip." },
  { key: "g-31b", text: "Reply from payroll, Thursday 15 October: Overtime needs the shift lead's sign-off before we can pay it." },
  { key: "g-31c", text: "Note added by the employee for this grievance: the overtime is still not paid, and I want it looked at too." },
  { text: "Page 32", h: true },
  { key: "g-32", text: "Rota for the week beginning Monday 5 October." },
];

/* The company's grievance procedure. */
export const PROCEDURE_LINES = [
  { key: "p-1", text: "A manager who has not been involved hears the grievance at a meeting, and decides after it." },
  { key: "p-2", text: "{{tool}} may summarise the papers and list every complaint with its page. It does not decide whether a grievance is upheld." },
  { key: "p-3", text: `The employee can bring one companion to the meeting: ${COMPANION}.` },
  { key: "p-4", text: "Grievance papers go into {{tool}} only in a chat that only HR can open, with names swapped for roles and health details taken out first." },
  { key: "p-5", text: "Swapping names for roles does not make papers anonymous: colleagues can still tell who is who. They stay personal and confidential." },
  { key: "p-6", text: "The decision goes to the employee in writing, with how to appeal." },
];

/* The fix, and the corrected answer. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const NEW_ISSUE = "4. Overtime worked on Friday 2 and Saturday 3 October, which the employee says is still unpaid (page 31).";
export const FIX_ASK = `Three fixes, and change nothing else. Add the fourth issue: the overtime on page 31, still unpaid. Take out the conclusion: the production manager decides after the meeting. In the letter, offer one companion: ${COMPANION}.`;
const line = (key: string) => [...SUMMARY_LINES, ...LETTER_LINES].find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  SUMMARY_HEAD,
  "The grievance raises four issues.",
  line("s-2"),
  line("s-3"),
  line("s-4"),
  NEW_ISSUE,
  "Pages 28 to 40 are copies of emails and the rota. Apart from page 31, they repeat the points above.",
  LETTER_HEAD,
  line("l-1"),
  line("l-2"),
  line("l-3"),
  line("l-4"),
  `You can bring one companion to the meeting: ${COMPANION}. Please tell us who before the meeting.`,
  line("l-6"),
  line("l-7"),
];

const RIGHT_NEXT = "Fix the three, then give the production manager the summary and the papers to read before the meeting, and to decide after it.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "A grievance and a meeting letter",
  task: "Check the summary and the letter against the papers and the procedure before anything goes out. They are in the other tabs.",
  scene: `You are an HR adviser at ${COMPANY}, a print works in England. On ${RECEIVED} a machine operator raised a formal grievance about the shift lead: 40 pages, starting with a two-page covering letter, then emails, notes and rotas. The meeting is set for ${MEETING}, and it is ${TODAY}. Your company allows grievance papers in its work {{tool}} account, in a chat only HR can open, with names swapped for roles and health details taken out first. You gave {{tool}} the 40 pages, prepared that way, and the grievance procedure. You did not give it the investigation notes or anyone's personnel file.`,
  prompt: PROMPT,
  docs: [
    {
      id: "answer",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: SUMMARY_HEAD, h: true }, ...SUMMARY_LINES, { text: LETTER_HEAD, h: true }, ...LETTER_LINES],
    },
    {
      id: "pages",
      tab: "The grievance",
      kind: "doc",
      title: "The grievance: pages 1 and 2, and 29 to 32 of 40",
      meta: "Names swapped for roles and health details taken out by HR before it went in.",
      lines: PAGE_LINES,
    },
    {
      id: "procedure",
      tab: "Grievance procedure",
      kind: "doc",
      title: "Grievance procedure",
      meta: `${COMPANY}, HR.`,
      lines: PROCEDURE_LINES,
    },
  ],
  steps: [
    {
      id: "hidden",
      label: "What did it fold in?",
      title: "The summary says pages 28 to 40 only repeat the points.",
      task: "Click a line in the grievance that raises something the summary does not list.",
      view: "pages",
      pick: {
        doc: "pages",
        right: ["g-31a", "g-31c"],
        hint: "Read the copies, not just the covering letter.",
        wrong: {
          "g-1e": "That is the covering letter's own list. The new issue is in the copies.",
          "g-29": "That one is the shift changes again: issue 1.",
          "g-30": "That one is the start-time request again: issue 3.",
        },
      },
      found: "Found it: unpaid overtime, on page 31.",
      missed: "It was page 31: the overtime.",
      why: "The covering letter lists three issues, so the summary did too, and called the copies repeats. Page 31 raises a fourth: overtime the employee says is still unpaid, and wants looked at. Ask for every complaint with its page, then open the pages it says only repeat.",
    },
    {
      id: "decides",
      label: "Who decides?",
      title: "No meeting has been held yet.",
      task: "Click the line in the answer that decides something only the manager hearing the grievance can decide.",
      view: "answer",
      pick: {
        doc: "answer",
        right: ["s-6"],
        hint: "Put the meeting date next to today's date, then read the procedure's first line.",
        wrong: {
          "s-4": "That one describes an issue, with its pages.",
          "l-3": "That one sets the meeting, with a manager who has not been involved.",
        },
      },
      found: "Found it: a verdict, before anyone has been heard.",
      missed: "It was the conclusion.",
      why: `The meeting is on ${MEETING}, and it is ${TODAY}. The procedure says the manager who hears the grievance decides, after the meeting. A summary that says who is right is the tool deciding, before the employee has explained anything.`,
    },
    {
      id: "companion",
      label: "Who can come?",
      title: "Read the letter against the procedure.",
      task: "Click the line in the letter that the procedure does not allow.",
      view: "answer",
      pick: {
        doc: "answer",
        right: ["l-5"],
        hint: "Read the procedure's line on the meeting.",
        wrong: {
          "l-3": "That one gives the date, the time and who hears it.",
          "l-6": "That one says the decision comes in writing, with how to appeal, as the procedure says.",
        },
      },
      found: "Found it: the companion turned away.",
      missed: "It was the line that says no one may come.",
      why: "The Employment Relations Act 1999 gives a worker the right to be accompanied at a grievance hearing about a duty the employer owes them, if they reasonably ask. Unpaid overtime is one. The Acas Code covers it too. \"No one may come\" is wrong under both.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest matches the papers. What now?",
      task: "Choose what you do before the letter goes and the meeting is held.",
      view: "answer",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send the summary to the production manager as it is: it covers the main points.",
            why: "It misses the overtime and has already decided. The manager would walk into the meeting with the tool's verdict.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, word for word: four issues with their pages, no conclusion, and a letter that offers a companion. The manager hears the employee on ${MEETING} and decides after that. The chat stays open to HR only.`,
          },
          {
            text: "Ask {{tool}} to check its conclusion against all 40 pages, then send the letter.",
            why: "A better-checked verdict is still the tool deciding, and the letter still turns the companion away.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const CODE = { label: "Acas, Code of Practice on disciplinary and grievance procedures", href: ACAS_CODE };
const CODE_MAIN = { label: "Acas, the Code's main page, with its update notice", href: ACAS_CODE_MAIN };
const S10 = { label: "Employment Relations Act 1999, section 10", href: ERELA_10 };
const S13 = { label: "Employment Relations Act 1999, section 13", href: ERELA_13 };
const S207A = { label: "Trade Union and Labour Relations (Consolidation) Act 1992, section 207A", href: TULRCA_207A };

export const FLUENT_MODULE_311: ModuleManifest = {
  n: 311,
  slug: "the-40-page-grievance",
  title: "The 40-page grievance",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Find the real issues in a long complaint, and the ones hidden in it.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Kestlow Print". */
  sim: { company: COMPANY, recents: ["Absence policy wording", "Return to work checklist", "Rota change notice", "Training records list"] },
  practiseLine: "1 answer, the grievance and the procedure, then 4 checks",
  quickRef: "Ask for every complaint with its page, then open the pages it says only repeat. The manager who hears it decides, after the meeting. The letter offers a companion. Names swapped is not anonymous: keep the chat narrow.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It finds the pages. A person decides.",
      lead: "A 40-page grievance is hard to hold in your head. {{tool}} can list every complaint with its page, put events in order and draft the meeting letter. It can also fold a real issue into \"repeats the points above\", decide who is right, or turn a companion away. Finding the real issues, and the ones hidden in it, means opening the pages yourself.",
      note: "By the end you will have checked a summary and a meeting letter against the papers, and found three faults before the meeting.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one gets you to the right page faster. None decides anything.",
      cards: [
        { title: "Every complaint, with its page", tag: "For checking", tint: "ok", body: "Ask it to list every complaint it finds, with the page number, so you can open each page and check." },
        { title: "A timeline", tag: "In order", tint: "ok", body: "Ask for the events in date order, each with its page. Dates are where long papers contradict themselves." },
        { title: "Questions for the meeting", tag: "Open questions", tint: "ok", body: "Ask for open questions on each issue, for the manager hearing it to choose from." },
        { title: "What it could not read", tag: "Gaps", body: "Ask which pages it could not read, such as scans or handwriting, and read those yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four faults in a long summary.",
      lead: "Each one makes the papers look simpler than they are.",
      cards: [
        { title: "The issue deep in the copies", tag: "Hidden", tint: "crit", body: "A summary follows the covering letter. A complaint raised once, in an email near the back, gets folded into \"repeats the points above\". Open the pages it says only repeat." },
        { title: "A verdict nobody reached", tag: "Who decides", tint: "crit", body: "\"Not upheld\" and \"acted reasonably\" are decisions. The manager hearing the grievance makes them, after the meeting. The tool never decides who is right." },
        {
          title: "No companion",
          tag: "The law",
          tint: "crit",
          body: "The Employment Relations Act 1999 gives a worker the right to one companion at a grievance hearing about a duty the employer owes them, such as pay, if they reasonably ask. The companion is a fellow worker, an official employed by a trade union, or a union representative the union has certified.",
          sources: [S10, S13, CODE],
        },
        { title: "Names swapped is not anonymous", tag: "Personal", tint: "warn", body: "Swap names for roles and colleagues can still tell who \"the shift lead\" is. The papers stay personal: only into the chat your company allows, open to as few people as possible, with health details out first." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the Acas Code",
      heading: "What the Acas Code is.",
      lead: "The Acas Code of Practice on disciplinary and grievance procedures sets out fair steps for a grievance in Great Britain. It is a statutory code, not law in itself, and tribunals take it into account.",
      cards: [
        {
          title: "Not law in itself",
          tag: "Its status",
          body: "The Code says: \"A failure to follow the Code does not, in itself, make a person or organisation liable to proceedings. However, employment tribunals will take the Code into account when considering relevant cases.\" Acas says it will update this Code. Open its page before you rely on it.",
          sources: [CODE, CODE_MAIN],
        },
        {
          title: "Up to 25 per cent",
          tag: "Not automatic",
          body: "Where the employer's failure to follow the Code was unreasonable, a tribunal can raise an award by up to 25 per cent; where the employee's was, it can cut it. It is not automatic: the tribunal decides whether that is just and equitable.",
          sources: [CODE, S207A],
        },
        {
          title: "Meeting first, then the decision",
          tag: "The steps",
          body: "The Code says employers should hold a meeting without unreasonable delay, let the employee explain the grievance, then decide and write to them, with the right to appeal.",
          sources: [CODE],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Give it long papers in your tool.",
      lead: "What each maker's own pages say about reading files you give it. Tap another tool to compare.",
      topics: ["files"],
      note: "Grievance papers go only into the account your company gave you, in the chat it allows, and only what it allows. On a personal account, give it nothing from work. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A list of every complaint with its page. A timeline. Open questions for the meeting. A first draft of the letter." },
        { title: "Never trust it with", tint: "crit", body: "Whether a grievance is upheld. Who is right. Who may come to the meeting, unchecked. Papers with health details still in." },
        { title: "Who signs it off", tint: "I", body: "The manager hearing the grievance decides, after the meeting. You check every complaint against the pages, and the letter against the procedure." },
      ],
      note: "Keep this card. Before the meeting: has every page it calls a repeat been opened, has anything been decided early, and does the letter offer a companion?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A 60-page grievance. The summary lists four complaints and says pages 41 to 60 \"add nothing new\".",
          stem: "What do you do?",
          options: ["Trust it: it has read all 60 pages.", "Open pages 41 to 60 yourself.", "Ask it to shorten the summary."],
          answer: 1,
          why: "A complaint raised once near the back is easy to fold in. Open the pages it says add nothing, and check for yourself.",
        },
        {
          kind: "choose",
          scenario: "A manager says: \"The Acas Code is only advice, so a tribunal will ignore it.\"",
          stem: "Is that right?",
          options: ["Yes: it is not law in itself.", "No: tribunals take it into account.", "Yes, unless the employee is in a union."],
          answer: 1,
          why: "The Code is not law in itself, but it says \"employment tribunals will take the Code into account when considering relevant cases\".",
        },
        {
          kind: "choose",
          scenario: "An employee asks to bring a colleague from another team to a grievance meeting about unpaid holiday pay.",
          stem: "What do you say?",
          options: ["Yes: a fellow worker can come.", "No: only union officials can come.", "Only if the manager agrees to it."],
          answer: 0,
          why: "Holiday pay is a duty the employer owes. On a reasonable request, the worker can bring another of the employer's workers, a union official, or a certified union representative.",
        },
        {
          kind: "choose",
          scenario: "Your company allows grievance papers in the HR chat with health details taken out first. Page 12 still mentions a colleague's hospital appointment.",
          stem: "What do you do before it goes in?",
          options: ["Take that detail out first.", "Leave it: the names are swapped.", "Leave it: the chat is HR only."],
          answer: 0,
          why: "Health details come out first, as your company says. Swapped names do not make it anonymous, and a narrow chat is not a reason to put more in.",
        },
        {
          kind: "choose",
          scenario: "Tribunals can adjust an award by up to 25 per cent where the Acas Code was not followed.",
          stem: "When can that happen?",
          options: ["Every time any step of it is missed.", "Where the failure was unreasonable.", "Only if the employee appeals."],
          answer: 1,
          why: "The Code says by up to 25 per cent for unreasonable failure to comply. It is not automatic: the tribunal decides whether it is just and equitable.",
        },
      ],
    },
  },
};
