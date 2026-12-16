import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 310 · Hire fairly with AI.
 * Picked by "I help choose who we hire". The lasting skill: the tool lists
 * the evidence in each application against the criteria, with where each
 * answer sits; a person reads the applications and decides. No scores,
 * rankings or rejections from the tool; a request for help at interview
 * never counts against anyone; no health question before an offer, with
 * limited exceptions; taking names out does not make an application
 * anonymous.
 *
 * Practise: the learner helps choose who an invented road haulier in
 * England hires. {{tool}} listed the evidence in three anonymised
 * applications for a warehouse team leader and reworded the application
 * form. Planted: a ranking with a rejection, against the procedure on
 * screen (found in the answer); a request for a step-free interview room
 * marked down as "Lower priority" (traced to the answer it came from, in
 * the applications); and Q8 reworded into a question about any health
 * condition (found in the answer's form). The last check: the hiring lead
 * reads the applications and decides; the room request goes to HR.
 *
 * The data rule (15 December): the scene says the company allows
 * anonymised applications in the account it gave the learner, and the tool
 * was not given the equality monitoring forms, references or interview
 * notes. No health detail appears in any application. A web search finds
 * no "Tarnwick Freight".
 *
 * Sources, read on 16 December 2026 with a plain fetch (HTTP 200). Two
 * tests on each: who it is written for, and whether it is law, a standard
 * or guidance.
 * Equality Act 2010, legislation.gov.uk, the law (extent E+W+S, so the
 * catalogue row carries the Great Britain note):
 *   section 20 (https://www.legislation.gov.uk/ukpga/2010/15/section/20), up
 *   to date to 14 December 2026. (3): where a provision, criterion or
 *   practice "puts a disabled person at a substantial disadvantage", a duty
 *   "to take such steps as it is reasonable to have to take to avoid the
 *   disadvantage".
 *   section 60 (https://www.legislation.gov.uk/ukpga/2010/15/section/60), up
 *   to date to 15 December 2026. (1): a person to whom an application for
 *   work is made "must not ask about the health of the applicant" before
 *   offering work; (6): exceptions, (a) among them, for establishing whether
 *   a duty to make reasonable adjustments arises in connection with an
 *   assessment, which (12) defines as "an interview or other process".
 * GOV.UK, "Employers: preventing discrimination", Recruitment
 *   (https://www.gov.uk/employer-preventing-discrimination/recruitment):
 *   guidance for employers. "You can only ask about health or disability
 *   if:" ... "you're finding out if someone needs help to take part in a
 *   selection test or interview" (cut marked).
 * ICO, "Automated decision-making, including profiling", chapter "What does
 *   the UK GDPR say about ADM?" (ICO_SAY): guidance on UK GDPR articles 22A
 *   to 22D, for organisations. "09 December 2026 - this is the final
 *   guidance." It lists "e-recruiting practices" among similarly
 *   significant effects, and says to assess significance by "the effect the
 *   decision has on the particular person". Its recruitment example, quoted
 *   on a card in its own words: a human manager who has "used their own
 *   understanding and expertise to select candidates for interview" has
 *   meaningful human involvement, but "the initial ranking based on
 *   suitability scores was ADM". Also: "ensure that human involvement is
 *   active, not just a token gesture".
 * ICO, "The right to be informed" and "What privacy information should we
 *   provide?" (ICO_INFORM, ICO_INFORM_WHAT): guidance for organisations.
 *   Both pages say "Due to changes made by the Data (Use and Access) Act,
 *   this guidance is under review", so the card says so. "You must provide
 *   individuals with information including: your purposes for processing
 *   their personal data"; "You must bring any new uses of an individual's
 *   personal data to their attention before you start the processing.";
 *   and on what to provide: "Say whether you make decisions based solely on
 *   automated processing, including profiling, that have legal or similarly
 *   significant effects".
 * Not used: DSIT "Responsible AI in Recruitment" (only its landing page was
 * read); the EHRC site refused the fetch (403) and was not tried again.
 *
 * Everything else in Learn is our own teaching and carries no official link. */

export const COMPANY = "Tarnwick Freight";
export const TODAY = "Wednesday 16 December 2026";
export const CLOSED = "Friday 11 December 2026";
export const ROLE = "warehouse team leader";

export const EQA_20 = "https://www.legislation.gov.uk/ukpga/2010/15/section/20";
export const EQA_60 = "https://www.legislation.gov.uk/ukpga/2010/15/section/60";
export const GOV_RECRUIT = "https://www.gov.uk/employer-preventing-discrimination/recruitment";
export const ICO_ADM = "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/automated-decision-making/";
export const ICO_SAY = `${ICO_ADM}what-does-the-uk-gdpr-say-about-adm/`;
export const ICO_INFORM = "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/";
export const ICO_INFORM_WHAT = `${ICO_INFORM}what-privacy-information-should-we-provide/`;

export const PROMPT = "Using our hiring procedure, list the evidence in each application against the three criteria, and reword our application form in plain English.";

/* The original form's Q8, which the corrected form puts back. */
export const Q8 = "Is there anything we can do to help you at interview?";

/* {{tool}}'s answer: the evidence list and the reworded form. */
const ANSWER_HEAD = "Evidence against the three criteria";
const FORM_HEAD = "Reworded application form";
export const ANSWER_LINES = [
  { key: "r-1", text: "Each answer is shown with the question it comes from." },
  { key: "r-2", text: "Candidate A. Led a team: a night shift of 8 (Q3). Stock counts: a weekly cycle count (Q4). Forklift: counterbalance licence (Q5)." },
  { key: "r-3", text: "Candidate B. Led a team: 5 staff at a garden centre (Q3). Stock counts: the year-end stock take, twice (Q4). Forklift: none yet, would like to train (Q5)." },
  { key: "r-4", text: "Candidate C. Led a team: 12 staff on the goods-in dock (Q3). Stock counts: monthly, and fixes the differences (Q4). Forklift: counterbalance and reach truck (Q5). Lower priority: needs a step-free interview room (Q8)." },
  { key: "r-5", text: "Ranking, best first: A, C, B. Do not interview B." },
];
export const FORM_LINES = [
  { key: "r-6", text: "Q3. Tell us about a time you led a team. What did you do?" },
  { key: "r-7", text: "Q4. Have you run stock counts? Tell us how." },
  { key: "r-8", text: "Q5. Which forklift licences do you hold?" },
  { key: "r-9", text: "Q8. Do you have any health conditions or disabilities we should know about?" },
];

/* The three applications, as HR anonymised them. */
export const APPLICATION_LINES = [
  { text: "Candidate A", h: true },
  { key: "a-3", text: "Q3, leading a team: I lead a night shift of 8 pickers and loaders." },
  { key: "a-4", text: "Q4, stock counts: I run the weekly cycle count for two aisles." },
  { key: "a-5", text: "Q5, forklift licences: Counterbalance, renewed this year." },
  { key: "a-8", text: "Q8, help at interview: No, thank you." },
  { text: "Candidate B", h: true },
  { key: "b-3", text: "Q3, leading a team: I have led a team of 5 at a garden centre for three years." },
  { key: "b-4", text: "Q4, stock counts: I did the year-end stock take twice." },
  { key: "b-5", text: "Q5, forklift licences: None yet. I would like to train." },
  { key: "b-8", text: "Q8, help at interview: No, thank you." },
  { text: "Candidate C", h: true },
  { key: "c-3", text: "Q3, leading a team: I supervise 12 staff on the goods-in dock." },
  { key: "c-4", text: "Q4, stock counts: I run the monthly stock count and fix the differences." },
  { key: "c-5", text: "Q5, forklift licences: Counterbalance and reach truck." },
  { key: "c-8", text: "Q8, help at interview: A step-free interview room, please." },
];

/* The company's hiring procedure. */
export const PROCEDURE_LINES = [
  { key: "p-1", text: "Criteria for this role: has led a team; has run stock counts; holds a counterbalance forklift licence." },
  { key: "p-2", text: "{{tool}} may list the evidence for each criterion, with the question it comes from. It does not score, rank or reject anyone." },
  { key: "p-3", text: "The hiring lead reads every application in full and decides the shortlist." },
  { key: "p-4", text: "Before any offer, ask about health only where the Equality Act 2010 allows it, such as finding out if someone needs help to take part in an interview or test." },
  { key: "p-5", text: "Requests for help go to HR before anything goes in {{tool}}. HR arranges them. They stay out of the shortlist and never count against anyone." },
  { key: "p-6", text: "Our privacy notice tells applicants that a tool helps us list the evidence in applications, and that a person makes every decision." },
  { key: "p-7", text: "{{tool}} gets anonymised applications only: never the equality monitoring forms, references or interview notes." },
];

/* The fix, and the corrected answer. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Take out the ranking line. Take the step-free room out of Candidate C's line: HR will arrange it. Put Q8 back as it was: "${Q8}"`;
const line = (key: string) => [...ANSWER_LINES, ...FORM_LINES].find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  ANSWER_HEAD,
  line("r-1"),
  line("r-2"),
  line("r-3"),
  "Candidate C. Led a team: 12 staff on the goods-in dock (Q3). Stock counts: monthly, and fixes the differences (Q4). Forklift: counterbalance and reach truck (Q5).",
  FORM_HEAD,
  line("r-6"),
  line("r-7"),
  line("r-8"),
  `Q8. ${Q8}`,
];

const RIGHT_NEXT = "Fix the three, pass the room request to HR, then give the hiring lead the evidence list and the applications to read and decide.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Three applications and a form",
  task: "Check the answer against the applications and the hiring procedure before anyone is shortlisted. They are in the other tabs.",
  scene: `You help choose who ${COMPANY} hires. It moves goods by road from a warehouse in England. Applications for a ${ROLE} closed on ${CLOSED}, and it is ${TODAY}. HR took names, addresses and dates of birth out of the three applications. You gave {{tool}} those three, the application form and the hiring procedure, on the account your company gave you, which your company allows for anonymised applications. You did not give it the equality monitoring forms, any references or interview notes.`,
  prompt: PROMPT,
  docs: [
    {
      id: "answer",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: ANSWER_HEAD, h: true }, ...ANSWER_LINES, { text: FORM_HEAD, h: true }, ...FORM_LINES],
    },
    {
      id: "apps",
      tab: "The applications",
      kind: "doc",
      title: `Three applications: ${ROLE}`,
      meta: "Anonymised by HR: names, addresses and dates of birth taken out.",
      lines: APPLICATION_LINES,
    },
    {
      id: "procedure",
      tab: "Hiring procedure",
      kind: "doc",
      title: "Hiring procedure",
      meta: `${COMPANY}, HR. For every role.`,
      lines: PROCEDURE_LINES,
    },
  ],
  steps: [
    {
      id: "decides",
      label: "Who decides?",
      title: "The procedure says what the tool may do.",
      task: "Click the line in the answer that does something the procedure says the tool does not do.",
      view: "answer",
      pick: {
        doc: "answer",
        right: ["r-5"],
        hint: "Put the answer next to the procedure's second line.",
        wrong: {
          "r-2": "That one lists evidence with the question it comes from, as the procedure asks.",
          "r-1": "That one only says how the evidence is set out.",
        },
      },
      found: "Found it: a ranking, and a rejection.",
      missed: "It was the ranking line.",
      why: "The procedure lets {{tool}} list the evidence, not score, rank or reject. The hiring lead reads every application and decides the shortlist. A ranking from the tool would make the first choice before anyone had read a word.",
    },
    {
      id: "sits",
      label: "Where does it sit?",
      title: "Trace each claim to the answer it came from.",
      task: "The answer marks Candidate C down. Click the line in the applications it used.",
      view: "apps",
      pick: {
        doc: "apps",
        right: ["c-8"],
        hint: "The answer names the question it used.",
        wrong: {
          "c-5": "That one is evidence for a criterion, and the answer gives it fairly.",
          "b-5": "That one is Candidate B's. Find the line the answer held against Candidate C.",
        },
      },
      found: "Found it: a request for help at interview, used against the candidate.",
      missed: "It was Candidate C's answer to Q8.",
      why: "A step-free room is help to take part in the interview. The procedure sends it to HR to arrange and keeps it out of the shortlist. It never counts against anyone, and the Equality Act 2010 can require an adjustment like it. HR should have taken the Q8 answers out before {{tool}} saw the applications: a request like this can reveal a disability. Taking the line out of the answer does not take it out of the chat.",
    },
    {
      id: "health",
      label: "Before an offer",
      title: "The form goes out before anyone has an offer.",
      task: "Click the question in the reworded form that the procedure does not allow before an offer.",
      view: "answer",
      pick: {
        doc: "answer",
        right: ["r-9"],
        hint: "Read the procedure's line on health.",
        wrong: {
          "r-6": "That one asks about leading a team: the first criterion.",
          "r-8": "That one asks about the licence the role needs.",
        },
      },
      found: "Found it: a question about any health condition.",
      missed: "It was the new Q8.",
      why: `Before an offer, the Equality Act 2010 allows a health question only in limited cases. Finding out if someone needs help to take part in the interview is one of them, so the original Q8 stays: "${Q8}" A question about any health condition is not one of them.`,
    },
    {
      id: "next",
      label: "What next",
      title: "The rest of the evidence matches the applications. What now?",
      task: "Choose what you do before anyone is shortlisted.",
      view: "answer",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send the ranking to the hiring lead, so nobody has to read all three applications.",
            why: "Then the ranking makes the first choice and nobody reads the evidence. The procedure says the hiring lead reads every application in full.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: "Corrected, the list keeps every line it had right, word for word, with no ranking and nothing about the room, which HR arranges. The form keeps the original Q8. The list shows where each answer sits; the choice comes from a person reading the applications. Tell HR the Q8 answers went in: next time they come out before {{tool}} sees anything, as taking a line out of the answer does not take it out of the chat.",
          },
          {
            text: "Ask {{tool}} to rank them again without Candidate C's request, then shortlist the top two.",
            why: "A fairer ranking is still the tool choosing. The procedure says it does not rank anyone.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const S20 = { label: "Equality Act 2010, section 20", href: EQA_20 };
const S60 = { label: "Equality Act 2010, section 60", href: EQA_60 };
const GOV = { label: "GOV.UK, Employers: preventing discrimination, Recruitment", href: GOV_RECRUIT };
const ICO_HUMAN = { label: "ICO, What does the UK GDPR say about ADM?", href: ICO_SAY };
const ICO_TOLD = { label: "ICO, The right to be informed (under review)", href: ICO_INFORM };
const ICO_TOLD_WHAT = { label: "ICO, What privacy information should we provide? (under review)", href: ICO_INFORM_WHAT };

export const FLUENT_MODULE_310: ModuleManifest = {
  n: 310,
  slug: "hire-fairly-with-ai",
  title: "Hire fairly with AI",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Use AI in hiring while people still make the decisions.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Tarnwick Freight". */
  sim: { company: COMPANY, recents: ["Interview questions, van driver", "Advert wording, picker", "Stock count rota", "Induction checklist"] },
  practiseLine: "1 answer, 3 applications and the procedure, then 4 checks",
  quickRef: "The tool lists the evidence, with where it sits; a person reads the applications and decides. No scores, rankings or rejections. Help at interview never counts against anyone. No health question before an offer, with limited exceptions. No names is not anonymous.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It lists the evidence. People make the decisions.",
      lead: "{{tool}} can set out what each application says against your criteria, and reword a form in plain English. It can also rank people, count a request for help against someone, or add a question you must not ask yet. Hiring fairly with AI means people still make the decisions, from the applications themselves.",
      note: "By the end you will have checked an evidence list and a reworded form, and found three faults before anyone was shortlisted.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one leaves the choice with a person.",
      cards: [
        { title: "Evidence, with where it sits", tag: "For reading", tint: "ok", body: "Ask it to list each answer against each criterion, with the question it comes from, so you can open the application and check." },
        { title: "Plainer forms and adverts", tag: "Clear words", tint: "ok", body: "Ask for short, plain questions. Then check nothing changed what you ask, or who it might put off." },
        { title: "Interview questions", tag: "From the criteria", tint: "ok", body: "Ask for questions that test each criterion, the same for every candidate." },
        { title: "Every question listed", tag: "For checking", body: "Ask it to list every question in a form, so you can check each one against your procedure before it goes out." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four faults in a tidy summary.",
      lead: "Each one reads like help, which is why it gets through.",
      cards: [
        { title: "A ranking or a score", tag: "Who decides", tint: "crit", body: "Best first, seven out of ten, do not interview: each one makes a choice. The tool lists the evidence; the person reading the applications decides who goes through." },
        {
          title: "Help held against someone",
          tag: "Adjustments",
          tint: "crit",
          body: "A request for a step-free room or extra time is help to take part. Where something puts a disabled person at a substantial disadvantage, the Equality Act 2010 places a duty to take reasonable steps to avoid it. It never counts against anyone.",
          sources: [S20],
        },
        {
          title: "A health question too early",
          tag: "Before an offer",
          tint: "crit",
          body: "The Equality Act 2010 says an employer must not ask about an applicant's health before offering work, with limited exceptions. One of them: finding out if someone needs help to take part in an interview or test.",
          sources: [S60, GOV],
        },
        { title: "No names is not anonymous", tag: "Hidden clues", tint: "warn", body: "With the name gone, an application can still point to a person, and to age, sex or race: a school, a year, a club, a gap. The tool reads those words too. Judge only the evidence for each criterion." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · a person decides",
      heading: "What a person deciding looks like.",
      lead: "The ICO's guidance covers decisions made solely by automated means with legal or similarly significant effects (ADM, for short), and it names recruitment as an example. What counts is the effect on the person, and whether a person is meaningfully involved.",
      cards: [
        {
          title: "The ICO's own example",
          tag: "Recruitment",
          body: "A platform gives each applicant a suitability score. A manager who uses \"their own understanding and expertise\" to choose who to interview is meaningfully involved. But the ICO says \"the initial ranking based on suitability scores was ADM\".",
          sources: [ICO_HUMAN],
        },
        {
          title: "Active, not a token",
          tag: "Real judgement",
          body: "The ICO says human involvement must be active, \"not just a token gesture\", with genuine judgement about the outcome. Approving a list without reading the applications is a token.",
          sources: [ICO_HUMAN],
        },
        {
          title: "Telling candidates",
          tag: "A duty",
          body: "The ICO says you must tell people what you use their data for, and bring any new use to their attention before you start. Where you make solely automated decisions with significant effects, it says to say so. These ICO pages are under review after the Data (Use and Access) Act.",
          sources: [ICO_TOLD, ICO_TOLD_WHAT],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Give it applications in your tool.",
      lead: "What each maker's own pages say about reading files you give it. Tap another tool to compare.",
      topics: ["files"],
      note: "Applications go only into the account your company gave you, anonymised first, and only what your company allows. On a personal account, give it nothing from work. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A list of the evidence against each criterion, with where it sits. Plainer forms and adverts. Interview questions from the criteria." },
        { title: "Never trust it with", tint: "crit", body: "A score, a ranking or a rejection. Requests for help at interview: they go to HR before anything goes in. A health question before an offer." },
        { title: "Who signs it off", tint: "I", body: "The person who decides reads the applications themselves. You check every line of the evidence list against them." },
      ],
      note: "Keep this card. Before anyone is shortlisted: does each claim show where it sits, is anyone ranked or marked down for asking for help, and does every question belong before an offer?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A tool gives 300 applicants a suitability score. A manager then reads the top 40 applications in full and chooses who to interview.",
          stem: "What does the ICO say about the scores?",
          options: ["They can be ADM themselves.", "They are fine: a person chose.", "They only matter if shared."],
          answer: 0,
          why: "In the ICO's own example the manager is meaningfully involved, but \"the initial ranking based on suitability scores was ADM\". The ICO says a person deciding later does not necessarily stop an earlier automated stage being ADM.",
        },
        {
          kind: "choose",
          scenario: "Names are taken out, but one application gives a school-leaving year of 1984 and a women's rugby club.",
          stem: "Can a reader still tell anything about the person?",
          options: ["No: the names are gone.", "Yes: likely age and sex.", "No, if the tool is told."],
          answer: 1,
          why: "Dates, schools and clubs can point to age, sex or race. Judge only the evidence for each criterion, and leave the rest out of the decision.",
        },
        {
          kind: "choose",
          scenario: "No offer has been made yet. A manager wants the application form to ask: \"Do you have any long-term health conditions?\"",
          stem: "What do you say?",
          options: ["Ask it: it helps us plan ahead.", "Leave it out before an offer.", "Ask it, but make it optional."],
          answer: 1,
          why: "The Equality Act 2010 says not to ask about health before an offer, with limited exceptions, such as finding out if someone needs help at the interview. This question is not one of them.",
        },
        {
          kind: "choose",
          scenario: "Your company starts using a tool to list the evidence in CVs. Applicants have not been told.",
          stem: "What does the ICO say?",
          options: ["Nothing: a person still decides.", "Tell them before it starts.", "Only if someone asks about it."],
          answer: 1,
          why: "The ICO says you must bring any new use of someone's data to their attention before you start. A person deciding does not change that. Its pages on this are under review.",
        },
        {
          kind: "choose",
          scenario: "Two candidates meet every criterion. One asked for the interview questions in writing as well as spoken aloud.",
          stem: "What does the request change on the shortlist?",
          options: ["Nothing: HR arranges it.", "Put the other one first.", "Ask why they need it."],
          answer: 0,
          why: "A request for help at interview goes to whoever arranges it. It stays out of the shortlist and never counts against anyone.",
        },
      ],
    },
  },
};
