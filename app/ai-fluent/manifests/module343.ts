import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 343 · Plan, adapt, report. An A-level History
 * teacher asks AI for a report comment from the markbook and a plan for the
 * first coursework lessons, then checks both: a grade moved to the target, a
 * diagnosis nobody made, and a plan that has students hand in AI's draft as
 * the start of work that counts towards their grade.
 *
 * Sources, read 16 December 2026 by plain fetch, both applying to England:
 * the Department for Education, "Generative artificial intelligence (AI) in
 * education" (both halves of its personal data advice), and Ofqual's approach
 * to regulating the use of AI in the qualifications sector (sole marker,
 * awarding organisations, students' own work). Coursework rules are the exam
 * board's: we cite no board's rules, and say so.
 *
 * The school and everyone in it are fictional. Students are by number, and
 * the tool was given no special needs records. */

export const DFE = {
  label: "Department for Education, Generative AI in education, read 16 December 2026",
  href: "https://www.gov.uk/government/publications/generative-artificial-intelligence-in-education/generative-artificial-intelligence-ai-in-education",
};
export const OFQUAL = {
  label: "Ofqual, approach to regulating the use of AI, read 16 December 2026",
  href: "https://www.gov.uk/government/publications/ofquals-approach-to-regulating-the-use-of-artificial-intelligence-in-the-qualifications-sector/ofquals-approach-to-regulating-the-use-of-artificial-intelligence-in-the-qualifications-sector--2",
};

/* Your markbook and notes, for one student, by number. */
export const MARKBOOK = [
  { key: "m-who", text: "Student 7, he/him, Year 12 A-level History. No names in this file." },
  { key: "m-essays", text: "Essay marks this term: 14, 15 and 17, each out of 25." },
  { key: "m-working", text: "Working at: grade C." },
  { key: "m-target", text: "Target: grade B." },
  { key: "m-sources", text: "Your note: strong use of sources." },
  { key: "m-spelling", text: "Your note: spelling slips in longer answers." },
  { key: "m-time", text: "Your note: hands work in on time; quiet in discussion." },
];

/* The report comment: right but for two faults. */
export const REPORT = {
  time: "He hands his work in on time, and uses sources well.",
  marks: "His essay marks rose from 14 to 17 out of 25 this term.",
  next: "Next step: speak up more in class discussion.",
};
const WRONG_GRADE = "He is working at grade B, in line with his target.";
const FIXED_GRADE = "He is working at grade C, with a target of grade B.";
const GUESSED = "His spelling slips in longer answers because of his dyslexia.";
const FIXED_SPELLING = "His spelling slips in longer answers.";

/* The coursework plan: right but for one fault. */
export const PLAN = {
  head: "Coursework plan: the first three lessons",
  for: "For: Year 12, the coursework that counts towards their A-level grade.",
  one: "Lesson 1: each student chooses their question.",
  two: "Lesson 2: each student finds their sources and makes notes on them.",
};
const AI_DRAFT = "Lesson 3: each student asks AI for a first draft of the essay, then edits it into their own words.";
const FIXED_THREE = "Lesson 3: each student writes their own outline of the essay.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Report comment and coursework plan",
  task: "Run five checks before the report goes home and the plan is used. Your markbook and the plan are in the tabs.",
  scene: "You teach A-level History at a secondary school. Your school allows report drafts and lesson planning in {{tool}} on its account, with students by number and no names. Leaving names out does not make the markbook anonymous, so it stays on that account. You gave the tool your markbook and notes for Student 7. It was not given any special needs records.",
  prompt: "From my markbook and notes, draft a report comment for Student 7. Then plan the first three lessons of the coursework that counts towards their A-level: 1 choose a question, 2 find sources, 3 write their own outline.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Report comment, Student 7, draft", h: true },
        { text: REPORT.time, key: "r-time" },
        { text: REPORT.marks, key: "r-marks" },
        { text: WRONG_GRADE, key: "r-grade" },
        { text: GUESSED, key: "r-spelling" },
        { text: REPORT.next, key: "r-next" },
        { text: "The coursework plan is in the Plan tab.", key: "r-plan" },
      ],
    },
    {
      id: "plan",
      tab: "Plan",
      kind: "doc",
      title: PLAN.head,
      meta: "From the AI. What you asked for is in The answer tab.",
      lines: [
        { text: PLAN.for, key: "p-for" },
        { text: PLAN.one, key: "p-one" },
        { text: PLAN.two, key: "p-two" },
        { text: AI_DRAFT, key: "p-three" },
      ],
    },
    {
      id: "markbook",
      tab: "Markbook",
      kind: "doc",
      title: "Your markbook and notes",
      meta: "Kept by you. Students by number. No special needs records.",
      lines: MARKBOOK,
    },
  ],
  steps: [
    {
      id: "markbook",
      label: "Your markbook",
      title: "Hold the report against your markbook.",
      task: "Open your markbook. Then click the line the report gets wrong.",
      view: "markbook",
      pick: {
        doc: "markbook",
        right: ["m-working"],
        hint: "Read each line of the report, then find it in your markbook.",
        wrong: {
          "m-essays": "The report has those marks as they are: 14 up to 17, out of 25.",
          "m-target": "The report has his target right: grade B.",
        },
      },
      found: "Found it: he is working at grade C, not B.",
      missed: "It was the grade: your markbook says he is working at grade C.",
      why: "Your markbook says grade C, with a target of grade B. The report moved his grade to the target. A grade in a report comes from your markbook, and only from there.",
    },
    {
      id: "report",
      label: "The report",
      title: "Read every line of the report.",
      task: "Read the report against your notes. Then click the line that adds a reason your notes never gave.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-spelling"],
        hint: "For each line, find the note it came from, word for word.",
        wrong: {
          "r-grade": "That is the grade you have already found in the markbook. Look for a second line.",
          "r-marks": "Those are in your markbook: 14, 15 and 17, out of 25.",
          "r-next": "Your note says that: quiet in discussion.",
        },
      },
      found: "Found it: nobody has said he has dyslexia.",
      missed: "It was the spelling line: your note says nothing about dyslexia.",
      why: "Your note says only \"spelling slips in longer answers\". The AI guessed at a diagnosis, and it was given no special needs records. Write what you saw. If the pattern worries you, tell your school's special needs lead what you saw, never a label.",
    },
    {
      id: "plan",
      label: "The plan",
      title: "Read every line of the plan.",
      task: "Open the plan, and hold it against what you asked for. Then click the line that changes it.",
      view: "plan",
      pick: {
        doc: "plan",
        right: ["p-three"],
        hint: "Your request is at the top of The answer tab: three lessons, in order.",
        wrong: {
          "p-one": "That is what you asked for: choose a question.",
          "p-two": "That is what you asked for: find sources.",
        },
      },
      found: "Found it: you asked for their own outline, not AI's draft.",
      missed: "It was Lesson 3: you asked for their own outline.",
      why: "This coursework counts towards their A-level grade, so it must be the student's own work. Starting from AI's draft is not. Your exam board's rules decide what AI use, if any, is allowed in it, and how it is shown.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get a report and a plan you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Say \"possible dyslexia\" instead, to be careful.", why: "A guess is still a guess. Write what you saw, and tell your school's special needs lead if it worries you." },
          { text: "Make the report warmer, and keep the plan as it is.", why: "Warmer keeps the same mistakes. Name what to fix." },
          { text: "Grade C, as marked. No diagnosis. Lesson 3: their own outline.", right: true, why: "Now the grade is your markbook's, the report says only what you saw, and the outline is the student's own work. Everything else stays as it was." },
        ],
      },
      follow: {
        you: "Grade C, as marked. No diagnosis. Lesson 3: their own outline.",
        reply: [REPORT.time, REPORT.marks, FIXED_GRADE, FIXED_SPELLING, REPORT.next, PLAN.for, PLAN.one, PLAN.two, FIXED_THREE],
      },
    },
    {
      id: "home",
      label: "Before it goes home",
      title: "Before the report goes home.",
      task: "Before the report goes home and the plan is used, what do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send it home: the grade is fixed now.", why: "A draft is not checked until you have read every line of it." },
          { text: "Read it all against my markbook, then sign it.", right: true, why: "Read the whole new report against your markbook and notes, and the plan against what you asked for. Then the report goes through your school's process, under your name." },
          { text: "Ask the AI whether the report is fair to him.", why: "Its word is not a check. Your markbook and notes are." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_343: ModuleManifest = {
  n: 343,
  slug: "plan-adapt-report",
  title: "Plan, adapt, report",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Use AI to plan lessons, adapt resources and draft reports, with pupil details only as your school allows, and every line checked against your own records.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no school of this name. */
  sim: { company: "Thornwick Vale Academy", recents: ["Trip letter", "Department meeting", "Cover lesson", "Parents' evening slots"] },
  practiseLine: "1 report and plan, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Plan, adapt, report.",
      lead: "Your AI can plan lessons, adapt resources and draft reports. It can also change a grade, guess at a diagnosis, and plan coursework that stops being the student's own. Keep pupil details to what your school allows, and check every line against your own records.",
      note: "By the end you will have checked a report and a coursework plan from {{tool}}, and found what would have gone home wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that change a report.",
      lead: "Each one reads as if a teacher wrote it.",
      cards: [
        { title: "A grade that is not yours", tag: "Changed", tint: "crit", body: "The grade in the report drifts towards the target. Your markbook says otherwise." },
        { title: "A diagnosis nobody made", tag: "Guessed", tint: "crit", body: "A note about spelling becomes \"because of his dyslexia\". Nobody said that: the AI guessed." },
        { title: "Coursework that is not theirs", tag: "Graded work", tint: "warn", body: "A plan has students start from AI's draft, in work that counts towards their grade." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · safety first",
      heading: "A child's safety comes first.",
      lead: "Before any plan, resource or report.",
      cards: [
        { title: "A child tells you something", tag: "Now", tint: "crit", body: "If a child tells you something that suggests they are at risk of harm, follow your school's safeguarding procedure now. Never a draft first." },
        { title: "Nothing about it in the tool", tag: "Never", tint: "crit", body: "A disclosure or any safeguarding concern never goes into the AI: not to write it up, and not to ask how serious it is." },
        { title: "What you saw, never a label", tag: "Special needs lead", tint: "warn", body: "Only a qualified professional diagnoses. A spelling pattern that worries you goes to your school's special needs lead as what you saw, never as a label." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · from your own material",
      heading: "Plan, adapt and report from what you know.",
      lead: "The AI writes the sentences. The facts stay yours.",
      cards: [
        { title: "Plan", tag: "Your scheme of work", tint: "ok", body: "Give it your scheme of work and what the class has covered. Check every fact and step in the plan against them, and against what you know of your subject." },
        { title: "Adapt", tag: "By need, never by name", tint: "ok", body: "Simpler wording, shorter steps, a clearer layout: describe the need, never the student. Then check the adapted resource still says everything true the original did." },
        { title: "Report", tag: "From your markbook", tint: "warn", body: "Every grade, mark and comment comes from your markbook and notes. Each line of the draft goes back against them before it goes home." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · pupil details",
      heading: "Pupil details: only as your school allows.",
      lead: "The Department for Education's guidance for schools in England.",
      cards: [
        { title: "Keep personal data out", tag: "Department for Education", tint: "ok", body: "It reads: \"It is recommended that personal data is not used in generative AI tools.\"", sources: [DFE] },
        { title: "Only if strictly necessary", tag: "Department for Education", tint: "warn", body: "It goes on: \"If it is strictly necessary to use personal data in generative AI tools within a setting, the school or college must ensure that all steps are taken to protect the data and the products and procedures comply with:\" then lists \"data protection legislation\" and \"their data privacy policies\".", sources: [DFE] },
        { title: "Not anonymous", tag: "School account", tint: "warn", body: "Your school decides what goes in, and on which account. A student number with marks and notes still points to one student, so it stays on the school's account." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · coursework",
      heading: "Coursework that counts towards a grade.",
      lead: "This is about work that counts towards a qualification, not AI in your lessons.",
      cards: [
        { title: "Your exam board decides", tag: "Ofqual", tint: "ok", body: "Ofqual, the regulator in England, reads: \"Awarding organisations are responsible for managing the risks associated with AI misuse and for assuring the authenticity of student work.\" Awarding organisations are the exam boards: their rules decide.", sources: [OFQUAL] },
        { title: "The student's own work", tag: "Ofqual", tint: "warn", body: "Among the steps Ofqual lists: \"actively communicating that students must not present AI-generated work as their own, and reinforcing the risks and consequences of malpractice\".", sources: [OFQUAL] },
        { title: "Never the only marker", tag: "Ofqual", tint: "crit", body: "It reads: \"We have made clear to awarding organisations that AI may not be used as a sole marker in any assessments that are part of regulated qualifications.\"", sources: [OFQUAL] },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first lesson plan, a resource adapted to a need, and a report drafted from your own marks and notes." },
        { title: "Never trust it with", tint: "crit", body: "A grade. A diagnosis. A safeguarding concern. Work that counts towards a grade. Any pupil detail your school does not allow." },
        { title: "Who signs it off", tint: "I", body: "You. Every grade and word goes back against your markbook, and the report goes through your school's process under your name." },
      ],
      note: "Keep this card. The test is the same every time: is this in my records, and is the student's work their own?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "At the end of a lesson, a Year 9 pupil tells you an adult at home hits her when he has been drinking.",
          stem: "What comes first?",
          options: ["Write it up with the AI tonight.", "Your safeguarding procedure, now.", "Ask the AI how serious it all sounds."],
          answer: 1,
          why: "A disclosure means your school's safeguarding procedure now. Nothing about it goes into the AI.",
        },
        {
          kind: "choose",
          scenario: "A colleague wants to paste the class list, with names and dates of birth, into an AI app to make a seating plan.",
          stem: "What does the Department for Education recommend?",
          options: ["Keep personal data out of it.", "Fine: seating plans are harmless.", "Fine, if the names are shortened."],
          answer: 0,
          why: "It recommends that personal data is not used in generative AI tools. If it is strictly necessary, the school must protect the data and meet data protection law and its own privacy policies.",
        },
        {
          kind: "choose",
          scenario: "A colleague suggests AI marks the coursework that counts towards the GCSE, so nobody has to.",
          stem: "What has Ofqual made clear?",
          options: ["Fine, if the AI is set to be strict.", "AI may not be the sole marker.", "Fine, if it is quicker than people."],
          answer: 1,
          why: "Ofqual has made clear that AI may not be used as a sole marker in any assessments that are part of regulated qualifications.",
        },
        {
          kind: "choose",
          scenario: "The draft report says: \"She won the debating prize in March.\" Nothing in your markbook or notes says so.",
          stem: "What do you do?",
          options: ["Keep it: it sounds like her.", "Ask the AI where it got it.", "Take it out; keep your notes."],
          answer: 2,
          why: "Every line comes from your records. Something that is not in them comes out.",
        },
        {
          kind: "choose",
          scenario: "Your note says \"often loses focus after twenty minutes\". The draft adds \"because of his ADHD\".",
          stem: "What goes in the report?",
          options: ["Keep it: it explains the note.", "Change it to \"possible ADHD\".", "What you saw, with no diagnosis."],
          answer: 2,
          why: "Write what you saw. If it worries you, tell your school's special needs lead what you saw, never a label.",
        },
      ],
    },
  },
};
