import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 318 · Every reference opened.
 * Picked by "I use sources and references in client work". The lasting
 * skill: let the tool draft client work with a numbered reference on every
 * line, then open every reference and check each line against its page: the
 * edition in force, the line on the page, the same strength, the right place.
 *
 * Practise: the learner advises clients at an invented HR consultancy. A
 * client, an invented joinery company in England, has an employee's
 * statutory request for flexible working. {{tool}} drafted a briefing with
 * three numbered references. Planted: the reference list names the Acas code
 * of 2014, which the 2024 Code replaced; a decision period of three months
 * where the Code says two; and a companion called a legal duty where the Code
 * calls it good practice. The last check is what to do before it goes.
 *
 * The data rule (15 December): the learner gives the tool the client's
 * question only, not the employee's letter or any staff records, and the
 * scene says so. A web search finds no "Quillmere HR" and no "Brackenvale
 * Joinery".
 *
 * Sources, read in full on 16 December 2026 with a plain fetch (HTTP 200),
 * quoted on the practice's second tab as they read that day. Two tests on
 * each: who it is written for, and whether it is law, a standard or guidance.
 * [1] GOV.UK, "Flexible working: Applying for flexible working":
 *     https://www.gov.uk/flexible-working/applying-for-flexible-working.
 *     A GOV.UK guide for employers and employees; guidance on the law.
 *     Quoted: "Employees can apply for flexible working from their first day
 *     in a job."; "The employer discusses the employee's request with them
 *     and makes a decision on it within 2 months - or longer if agreed with
 *     the employee."; "Employees can make 2 applications for flexible
 *     working in any 12-month period."
 * [2] Acas, "Acas Code of Practice on requests for flexible working":
 *     https://www.acas.org.uk/acas-code-of-practice-on-flexible-working-requests
 *     (full text at /html). A statutory Code of Practice for employers and
 *     employees, issued under sections 199 and 200 of the Trade Union and
 *     Labour Relations (Consolidation) Act 1992. Not law in itself: "A
 *     failure to follow the Code does not, in itself, make a person or
 *     organisation liable to legal proceedings. However, employment
 *     tribunals will take the Code into account when considering relevant
 *     cases." The landing page says "Published 6 April 2024" and, under
 *     "Updates to this Code": "We will be updating this Code of Practice.
 *     This is to reflect law changes expected in 2027." Quoted: the notes
 *     (in effect 6 April 2024, replaces the 2014 code); "'Must' and
 *     'should'"; paragraphs 9, 12, 31 and 37 as the Code gives them.
 *     Acas's consultation page on the draft updated Code
 *     (https://www.acas.org.uk/about-us/acas-consultations/code-of-practice-flexible-working-requests-2026)
 *     says "employers should continue to follow the current Code of
 *     Practice" until the changes come into force; it is not quoted on
 *     screen.
 * [3] GOV.UK, "Flexible working: After the application":
 *     https://www.gov.uk/flexible-working/after-the-application. A GOV.UK
 *     guide for employers and employees; guidance. Quoted: the 28 days
 *     sentence and "Before refusing it, they must have discussed the
 *     employee's request with them."
 * GOV.UK's overview, https://www.gov.uk/flexible-working, says the rules are
 * different in Northern Ireland and links to nidirect
 * (https://www.nidirect.gov.uk/information-and-services/working-hours/flexible-working),
 * which says it is "the official government website for Northern Ireland".
 *
 * Everything else in Learn is our own teaching and carries no official link. */

export const COMPANY = "Quillmere HR";
export const CLIENT = "Brackenvale Joinery";
export const TODAY = "Wednesday 16 December 2026";

export const GOV_FLEX = "https://www.gov.uk/flexible-working";
export const GOV_APPLY = "https://www.gov.uk/flexible-working/applying-for-flexible-working";
export const GOV_AFTER = "https://www.gov.uk/flexible-working/after-the-application";
export const ACAS_CODE = "https://www.acas.org.uk/acas-code-of-practice-on-flexible-working-requests";
export const NIDIRECT = "https://www.nidirect.gov.uk/information-and-services/working-hours/flexible-working";

/* The decision period: two months in the Code and on GOV.UK; three in the draft. */
export const MONTHS_RIGHT = "two months";
export const MONTHS_WRONG = "three months";

/* Said in the last reason, so a learner after the 2027 changes opens today's Code. */
export const CODE_NOTE = `Acas says it will update this Code for law changes expected in 2027. Before advising after that, open the Acas page again: ${ACAS_CODE}.`;

export const PROMPT = "It is 16 December 2026. Write a short briefing for a client, a joinery company in England. An employee has made a statutory request for flexible working. What must the employer do, and by when? Give a numbered reference for every line and list the references at the end.";

const BRIEF_HEAD = `Briefing for ${CLIENT}: a flexible working request`;
const REFS_HEAD = "References";
export const BRIEF_LINES = [
  { key: "b-1", text: "Employees can apply for flexible working from their first day in a job [1]." },
  { key: "b-2", text: "Employees can make 2 applications for flexible working in any 12-month period [1]." },
  { key: "b-3", text: "Employers must not reject a request without first consulting the employee [2]." },
  { key: "b-4", text: `Employers must decide every request, including any appeal, and tell the employee within ${MONTHS_WRONG} [2].` },
  { key: "b-5", text: "A refusal must be for one or more of the business reasons set out in the Employment Rights Act 1996 [2]." },
  { key: "b-6", text: "Employers must let the employee bring a companion to the meeting about the request [2]." },
  { key: "b-7", text: "If the request is agreed, the contract should be changed as soon as possible, and no later than 28 days after it was approved [3]." },
];
export const REF_LINES = [
  { key: "r-1", text: `[1] GOV.UK, Flexible working: Applying for flexible working. ${GOV_APPLY}` },
  { key: "r-2", text: "[2] Acas, Code of Practice on handling in a reasonable manner requests to work flexibly, 2014." },
  { key: "r-3", text: `[3] GOV.UK, Flexible working: After the application. ${GOV_AFTER}` },
];

/* What each reference showed when the learner opened it. */
export const SOURCE_LINES = [
  { text: "[1] GOV.UK, Flexible working: Applying for flexible working", h: true },
  { key: "s1-a", text: "Employees can apply for flexible working from their first day in a job." },
  { key: "s1-b", text: "The employer discusses the employee's request with them and makes a decision on it within 2 months - or longer if agreed with the employee." },
  { key: "s1-c", text: "Employees can make 2 applications for flexible working in any 12-month period." },
  { text: "[2] Acas, Code of Practice on requests for flexible working", h: true },
  { key: "s2-a", text: "Published 6 April 2024." },
  { key: "s2-b", text: "Updates to this Code: We will be updating this Code of Practice. This is to reflect law changes expected in 2027." },
  { key: "s2-c", text: "It comes into effect by order of the Secretary of State on 6 April 2024. It replaces the 'Acas Code of Practice on handling in a reasonable manner requests to work flexibly' which was issued in 2014." },
  { key: "s2-d", text: "Throughout this Code the word 'should' is used to indicate what Acas considers to be good employment practice, rather than legal requirements. The word 'must' is used to indicate where something is a legal requirement." },
  { key: "s2-e", text: "9. Employers must agree to a flexible working request unless there is a genuine business reason not to. A decision to reject a request must be for one or more of the following business reasons which are set out in the Employment Rights Act 1996." },
  { key: "s2-f", text: "12. Employers must not reject a request without first consulting the employee." },
  { key: "s2-g", text: "31. There is no statutory right of accompaniment at meetings held to discuss a request for flexible working. However, allowing an employee to be accompanied is good practice." },
  { key: "s2-h", text: "37. All requests, including any appeals, must be decided and communicated to the employee within a period of two months from when the employer first receives the request. The employer and employee may agree to extend this period." },
  { text: "[3] GOV.UK, Flexible working: After the application", h: true },
  { key: "s3-a", text: "The employer should also change the employee's contract to include the new terms and conditions. This should be done as soon as possible but no later than 28 days after the request was approved." },
  { key: "s3-b", text: "Before refusing it, they must have discussed the employee's request with them." },
];

/* The fix, and the corrected briefing. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = "Three fixes, and change nothing else. Reference [2] is the Acas Code of Practice on requests for flexible working, in effect from 6 April 2024, not the 2014 code it replaced; note that Acas will update it. The decision period is two months, including any appeal, unless both agree to extend it. A companion is good practice, not a legal right.";
const brief = (key: string) => BRIEF_LINES.find((l) => l.key === key)!.text;
const ref = (key: string) => REF_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  BRIEF_HEAD,
  brief("b-1"),
  brief("b-2"),
  brief("b-3"),
  `Employers must decide every request, including any appeal, and tell the employee within ${MONTHS_RIGHT}, unless they both agree to extend it [2].`,
  brief("b-5"),
  "There is no statutory right to bring a companion to the meeting about the request, but allowing one is good practice [2].",
  brief("b-7"),
  REFS_HEAD,
  ref("r-1"),
  `[2] Acas, Code of Practice on requests for flexible working, in effect from 6 April 2024. Acas will update it for law changes expected in 2027. ${ACAS_CODE}`,
  ref("r-3"),
];

const RIGHT_NEXT = "Fix the three, tick every line against the page it cites, then send it to the client with the links.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Briefing: a flexible working request",
  task: "Check the briefing before it goes to the client. What each reference showed is in the other tab.",
  scene: `You are an adviser at ${COMPANY}. A client, ${CLIENT} in England, has a statutory request for flexible working from an employee and wants a short briefing on what it must do. The decision on the request is the client's. It is ${TODAY}. You asked {{tool}} on the account your company gave you, and gave it the question only: not the employee's letter and no staff records.`,
  prompt: PROMPT,
  docs: [
    {
      id: "brief",
      tab: "The briefing",
      kind: "reply",
      title: "The briefing",
      lines: [{ text: BRIEF_HEAD, h: true }, ...BRIEF_LINES, { text: REFS_HEAD, h: true }, ...REF_LINES],
    },
    {
      id: "sources",
      tab: "What each reference showed",
      kind: "doc",
      title: "What each reference showed",
      meta: `Opened by you on ${TODAY}: real pages, quoted as they read that day. [2] had no link, so you found the Acas Code of Practice on flexible working requests on the Acas site. Numbers in [2] are the Code's paragraphs.`,
      lines: SOURCE_LINES,
    },
  ],
  steps: [
    {
      id: "edition",
      label: "Is it the one in force?",
      title: "Reference [2] is a code from 2014.",
      task: "Click the line on the Acas page that shows [2] is not the code in force.",
      view: "sources",
      pick: {
        doc: "sources",
        right: ["s2-c"],
        hint: "Read the dates on the Acas page, and what it says about the 2014 code.",
        wrong: {
          "s2-a": "That is when this Code was published. Find what it says about the 2014 code.",
          "s2-b": "That says Acas will update the current Code. It is still the one in force today. Find what happened to the 2014 code.",
        },
      },
      found: "Found it: the 2014 code was replaced on 6 April 2024.",
      missed: "It was the line saying the Code replaces the 2014 one.",
      why: "The Code in effect since 6 April 2024 replaced the 2014 code, so the reference list must name the 2024 Code, and every line citing it must match that Code. Acas also says it will update this Code for law changes expected in 2027: say so beside the reference, so the client knows.",
    },
    {
      id: "figure",
      label: "Is the line on the page?",
      title: "Check each figure against the page it cites.",
      task: "Click the line in the briefing with a figure its reference does not give.",
      view: "brief",
      pick: {
        doc: "brief",
        right: ["b-4"],
        hint: "Put each figure next to the paragraph it relies on.",
        wrong: {
          "b-2": "That one is right: 2 applications in any 12-month period, as [1] says.",
          "b-7": "That one is right: no later than 28 days, as [3] says.",
        },
      },
      found: "Found it: the Code says two months, not three.",
      missed: "It was the line on the decision period.",
      why: "Paragraph 37 says every request, including any appeal, must be decided and told to the employee within two months, unless both agree to extend it. GOV.UK says 2 months too. A client working to three months would have a whole extra month it does not have.",
    },
    {
      id: "strength",
      label: "Same strength?",
      title: "The briefing says employers must let the employee bring a companion.",
      task: "Click the line in the Code that says what employers have to do about a companion.",
      view: "sources",
      pick: {
        doc: "sources",
        right: ["s2-g"],
        hint: "Find the paragraph about being accompanied.",
        wrong: { "s2-d": "That line tells you how to read 'must' and 'should'. Now find what the Code says about a companion." },
      },
      found: "Found it: no statutory right, but good practice.",
      missed: "It was paragraph 31.",
      why: "Paragraph 31 says there is no statutory right to be accompanied at these meetings, but allowing it is good practice. In this Code 'must' marks a legal requirement and 'should' good practice. A client told the law requires a companion has advice that cannot be defended.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. What now?",
      task: "Choose what you do before the briefing goes to the client.",
      view: "brief",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} to check every reference again, and send the briefing once it says they all match.",
            why: "Asking it again is not a check. It named the 2014 code once, and only opening the pages showed it.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, word for word. It cites the 2024 Code and notes the update, gives two months, and calls a companion good practice. Your name goes on it, so every line is one you can show on its page. The decision stays with the client. ${CODE_NOTE}`,
          },
          {
            text: "Send it now with a note that AI helped to write it, so the client knows to check the references.",
            why: "A note hands your check to the client. The client is paying for advice that has been checked already.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const ACAS = { label: "Acas, Code of Practice on requests for flexible working", href: ACAS_CODE };
const GOVUK_NI = { label: "GOV.UK, Flexible working", href: GOV_FLEX };
const NI = { label: "nidirect, Flexible working", href: NIDIRECT };

export const FLUENT_MODULE_318: ModuleManifest = {
  n: 318,
  slug: "every-reference-opened",
  title: "Every reference opened",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Send client work you can defend, line by line.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Quillmere HR" and no "Brackenvale Joinery". */
  sim: { company: COMPANY, recents: ["Client newsletter, January", "Holiday pay note for a client", "Notes from a client call", "Absence policy redraft"] },
  practiseLine: "1 client briefing with 3 references, then 4 checks",
  quickRef: "Open every reference. For each line: the edition in force, the words on the page, the same strength, the right place. Note the paragraph, so you can defend it.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It writes the reference list. You open every reference.",
      lead: "{{tool}} can draft client work with a numbered reference on every line and a tidy list at the end. A neat list is not a checked one. It can name a replaced edition, give a figure the page does not, or turn 'should' into 'must'. Your name goes on the work, so you need to defend every line from a page you have opened.",
      note: "By the end you will have checked a client briefing against its references, line by line, and found three faults before it reached the client.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one gives you a first draft, and leaves the opening to you.",
      cards: [
        { title: "A draft with references", tag: "A first go", tint: "ok", body: "Ask for a numbered reference on every line and it writes them as it goes, so you can see where each line came from." },
        { title: "A tidy reference list", tag: "One style", tint: "ok", body: "It puts titles, dates and links in one style, ready for you to check against the pages." },
        { title: "A check sheet", tag: "Line, reference, paragraph", tint: "ok", body: "Ask for a table: each line, its reference, and the paragraph it relies on. Then tick each row yourself." },
        { title: "Find the paragraph", tag: "In a file you give it", body: "Give it the document and ask where it says something. Then read that paragraph yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four faults a neat reference list can hide.",
      lead: "Each one looks like any other reference until you open it.",
      cards: [
        { title: "A replaced edition", tag: "Old title, old year", tint: "crit", body: "Codes, standards and guides get replaced. The tool can cite the old one by name, and it looks just as official." },
        { title: "A figure the page does not give", tag: "Open it", tint: "crit", body: "The reference is real, but the figure on the line is not on the page. The page wins." },
        { title: "Stronger than the source", tag: "'Should' is not 'must'", tint: "crit", body: "Good practice written up as a legal duty is advice the client cannot rely on." },
        { title: "The right page, the wrong line", tag: "Cited for something else", tint: "warn", body: "A real reference sits beside a line it does not support. Each line needs a page that says it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · line by line",
      heading: "Four checks on every line before it goes.",
      lead: "For each line: open its reference, find the words, and tick it on your check sheet.",
      cards: [
        { title: "Is it the edition in force?", tag: "Dates", tint: "crit", body: "Read the date, and any note that it replaces an older one or is being updated. If it is being updated, say so in the work." },
        { title: "Is the line on the page?", tag: "Find the paragraph", tint: "warn", body: "Find the words or the figure itself, and note the paragraph. A client may ask where it says that." },
        {
          title: "Same strength?",
          tag: "Must and should",
          body: "Some official codes say what their words mean. The Acas Code on flexible working uses 'must' for a legal requirement and 'should' for good practice.",
          sources: [ACAS],
        },
        {
          title: "Is it about where the client works?",
          tag: "Place",
          body: "GOV.UK's flexible working guide says Northern Ireland is different, and points to nidirect, the official government website for Northern Ireland.",
          sources: [GOVUK_NI, NI],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Give it the documents you cite.",
      lead: "What each maker's own pages say about reading files you give it. Tap another tool to compare.",
      topics: ["files"],
      note: "Client documents go only into the account your company gave you, and only if your company allows them. On a personal account, give it nothing from work. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft with a reference on every line. A tidy reference list. Finding the paragraph in a document you give it." },
        { title: "Never trust it with", tint: "crit", body: "A reference you have not opened. Which edition is in force. A figure or a 'must' you have not found on the page." },
        { title: "Who signs it off", tint: "I", body: "You, for every line of client work with your name on it. The decision the work informs: the client." },
      ],
      note: "Keep this card. Before it goes: have I opened every reference, and does each line say what its page says, at the same strength?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A report for a client cites a safety standard from 2018. The publisher's page says a 2025 edition replaced it.",
          stem: "What do you cite?",
          options: ["The 2025 edition, checked line by line.", "The 2018 one, since the tool chose it.", "Both, and let the client pick one."],
          answer: 0,
          why: "The 2025 edition replaced it, so cite that one, and check each line against it: wording and figures can change between editions.",
        },
        {
          kind: "choose",
          scenario: "A line in a client letter says a reply is due within 14 days. You open its reference and it says 21 days.",
          stem: "What do you do?",
          options: ["Keep 14 days: a shorter wait is safer.", "Change it to 21 days, as the page says.", "Ask the tool which of the two figures is right."],
          answer: 1,
          why: "The page wins. A figure the reference does not give is not referenced, and a deadline that is too short is still wrong advice.",
        },
        {
          kind: "choose",
          scenario: "A line about carrying over holiday cites reference [4]. You open it: a real official page, about sick pay, with nothing on holiday.",
          stem: "Is that line referenced?",
          options: ["Yes: the page is real and official.", "Yes, as long as the page is recent.", "No: find a page that says it."],
          answer: 2,
          why: "A real page is not enough. The line needs a page that says it, or it comes out.",
        },
        {
          kind: "choose",
          scenario: "A client with sites in Leeds and Belfast asks about flexible working. GOV.UK says Northern Ireland is different.",
          stem: "What do you do for Belfast?",
          options: ["Use the same GOV.UK pages for both sites.", "Find Northern Ireland's own guidance.", "Leave Belfast out and say nothing."],
          answer: 1,
          why: "GOV.UK's guide points Northern Ireland elsewhere. Advise on Belfast from Northern Ireland's own official guidance, or say the briefing covers Leeds only.",
        },
        {
          kind: "choose",
          scenario: "Your company gave you the account and allows client documents in it, but not health details. A client's letter about a request mentions an employee's illness.",
          stem: "What goes into the tool?",
          options: ["The whole letter: client papers are allowed.", "Nothing: client letters never go in at all.", "The letter, with the health detail taken out."],
          answer: 2,
          why: "Client documents are allowed here; health details are not. Take the illness out first, and give it the rest.",
        },
      ],
    },
  },
};
