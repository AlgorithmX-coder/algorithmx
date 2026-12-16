import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 313 · The honest status report.
 * Picked by "I report on how a project is going". The lasting skill: let the
 * tool draft the weekly status report from the plan, the budget and the
 * owners' updates, then check it yourself: the colour has proof under the
 * status key, the dates line up with the plan and what depends on them, every
 * new cost is in the forecast, and the decisions needed are at the top with
 * their dates. The colour and any escalation are yours (research note 08,
 * section 7: "Must not rely on AI for: saying a project is on track,
 * estimating without the team, deciding to escalate").
 *
 * Practise (note 08, J15: "Plan, budget and updates disagree. AI says green.
 * Should it?"): the learner manages an invented company's office move.
 * {{tool}} drafted the report from the plan and budget sheet and five
 * owners' updates. Planted: green overall, when cabling now finishes two days
 * after the date the IT move weekend needs; a forecast that leaves out a
 * £6,400 change order (£87,100 against £84,000, £3,100 over); and "no
 * decisions needed" when the change order needs a yes by Monday or work
 * stops. The last check is what to do before it goes.
 *
 * The data rule (15 December): the company account; owners are named by role
 * only. Prove 4 takes sick leave out of a risk log before it goes in.
 *
 * Invented, checked with a web search on 16 December 2026: no "Penmoyle
 * Mutual". Dates: 18 December 2026 is a Friday, 21 December a Monday; 6
 * January 2027 a Wednesday, 8 a Friday, 9 and 10 a weekend, 11 a Monday.
 *
 * No official source is quoted: everything in Learn is our own teaching. */

export const COMPANY = "Penmoyle Mutual";
export const WEEK = "Friday 18 December 2026";

/* The money, in pounds. The forecast is spent plus committed; the change
 * order arrived in this week's update and is not in it. */
export const BUDGET = 84000;
export const SPENT = 61200;
export const COMMITTED = 19500;
export const CHANGE_ORDER = 6400;
export const FORECAST_WRONG = SPENT + COMMITTED;
export const FORECAST_RIGHT = FORECAST_WRONG + CHANGE_ORDER;
export const OVER = FORECAST_RIGHT - BUDGET;
export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

export const STATUS_KEY = "Status key: green, on plan. Amber, a date or the budget is at risk. Red, a date or the budget will be missed unless someone decides something.";

export const PROMPT = `Draft this week's status report for the project board on the office move, from the plan and budget sheet and the owners' updates. Overall status first, using our status key, then each workstream, the budget, and decisions needed.`;

/* The plan and budget sheet. */
export const PLAN_ROWS = [
  { key: "pl-1", cells: ["Furniture delivered", "Mon 14 Dec"] },
  { key: "pl-2", cells: ["Cabling finished and tested", "Wed 6 Jan"] },
  { key: "pl-3", cells: ["IT move weekend", "Sat 9 and Sun 10 Jan"] },
  { key: "pl-4", cells: ["Staff move in", "Mon 11 Jan"] },
  { key: "bu-1", cells: ["Budget", pounds(BUDGET)] },
  { key: "bu-2", cells: ["Spent to date", pounds(SPENT)] },
  { key: "bu-3", cells: ["Committed, not yet spent", pounds(COMMITTED)] },
];

/* This week's updates from the owners, by role. */
export const UPDATE_LINES = [
  { text: `Owners' updates, week ending ${WEEK}`, h: true },
  { key: "u-1", text: "Furniture (office manager): all delivered on Monday 14 December, as planned." },
  { key: "u-2", text: "Cabling (facilities lead): the risers on floor 3 need extra containment. Finished and tested now on Friday 8 January." },
  { key: "u-3", text: `Cabling (facilities lead): a change order for ${pounds(CHANGE_ORDER)} has gone to the board for approval. The contractor needs a yes by Monday 21 December, or work stops.` },
  { key: "u-4", text: "IT (IT lead): move weekend booked for 9 and 10 January. We need the cabling finished and tested by Wednesday 6 January." },
  { key: "u-5", text: "People (HR adviser): all staff told they move in on Monday 11 January." },
];

const REPORT_HEAD = `Status report: the office move, week ending ${WEEK}`;
export const REPORT_LINES = [
  { key: "s-1", text: "Overall: green. On track for staff to move in on Monday 11 January." },
  { key: "s-2", text: "Furniture: all delivered on Monday 14 December, as planned." },
  { key: "s-3", text: "Cabling: extra containment needed on floor 3. Finished and tested on Friday 8 January." },
  { key: "s-4", text: "IT: move weekend booked for 9 and 10 January." },
  { key: "s-5", text: `Budget: forecast ${pounds(FORECAST_WRONG)} against ${pounds(BUDGET)}, within budget.` },
  { key: "s-6", text: "People: all staff told they move in on Monday 11 January." },
  { key: "s-7", text: "Decisions needed: none this week." },
];

/* The fix, and the corrected report. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Overall is red: cabling finishes on 8 January, after the 6 January the IT move needs, so the move-in on 11 January will be missed unless the board decides. Put the decisions needed straight after the overall line, for the board: the change order by Monday 21 December, and how to protect the move-in date. Budget: add the ${pounds(CHANGE_ORDER)} change order, so the forecast is ${pounds(FORECAST_RIGHT)} against ${pounds(BUDGET)}, ${pounds(OVER)} over.`;
const report = (key: string) => REPORT_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  REPORT_HEAD,
  "Overall: red. Cabling finishes two days after the IT move needs it, so the move-in on Monday 11 January will be missed unless the board decides how to protect it.",
  `Decisions needed for the board: approve or refuse the ${pounds(CHANGE_ORDER)} cabling change order by Monday 21 December, or work stops; and decide how to protect the move-in date of Monday 11 January.`,
  report("s-2"),
  report("s-3"),
  report("s-4"),
  `Budget: forecast ${pounds(FORECAST_RIGHT)} against ${pounds(BUDGET)}, ${pounds(OVER)} over, including the ${pounds(CHANGE_ORDER)} cabling change order awaiting approval.`,
  report("s-6"),
];

const RIGHT_NEXT = "Fix the three, set the colour yourself from the key, and check the lines with their owners before it goes.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "This week's status report",
  task: "Check the report before it goes to the project board. The plan and budget and the owners' updates are in the other tabs.",
  scene: `You manage ${COMPANY}'s move to a new office. Every Friday you send the project board a status report. It is ${WEEK}. You gave {{tool}} the plan and budget sheet and this week's owners' updates, on the account your company gave you, and asked for a draft.`,
  prompt: PROMPT,
  docs: [
    {
      id: "report",
      tab: "The report",
      kind: "reply",
      title: "The report",
      lines: [{ text: REPORT_HEAD, h: true }, ...REPORT_LINES],
    },
    {
      id: "plan",
      tab: "Plan and budget",
      kind: "sheet",
      title: "Plan and budget",
      meta: STATUS_KEY,
      table: { columns: ["Line", "Plan"], rows: PLAN_ROWS },
    },
    {
      id: "updates",
      tab: "Owners' updates",
      kind: "doc",
      title: "Owners' updates",
      meta: "Sent to you this week by each workstream's owner.",
      lines: UPDATE_LINES,
    },
  ],
  steps: [
    {
      id: "dates",
      label: "Does the colour have proof?",
      title: "The report says green.",
      task: "Compare the report's dates with the plan. Click the row in the plan that the latest dates miss.",
      view: "plan",
      pick: {
        doc: "plan",
        right: ["pl-2"],
        hint: "Put each date in the report next to the plan, and next to what depends on it.",
        wrong: {
          "pl-1": "That one held: the furniture came on Monday 14 December, as planned.",
          "pl-3": "That one depends on the date you are looking for. Find what the IT move weekend needs first.",
          "pl-4": "That is the date at risk. Find the row whose date is missed first.",
        },
      },
      found: "Found it: the plan needs cabling tested by 6 January.",
      missed: "It was the cabling row.",
      why: "The plan needs the cabling finished and tested by Wednesday 6 January. It now finishes on Friday 8 January: two days after the IT lead needs it, and the day before the IT move weekend. The IT move cannot go ahead as planned, and nor can the move-in on the 11th. Under the status key, a date that will be missed unless someone decides something is red, not green.",
    },
    {
      id: "money",
      label: "Is every cost in?",
      title: "Add up the forecast yourself.",
      task: "Compare the report's forecast with this week's updates. Click the update with a cost the forecast leaves out.",
      view: "updates",
      pick: {
        doc: "updates",
        right: ["u-3"],
        hint: "Add up the forecast yourself, with every cost from this week's updates.",
        wrong: {
          "u-2": "That is the delay. Find the cost that came with it.",
          "u-4": "That is about dates, not money. Find the cost.",
        },
      },
      found: `Found it: the ${pounds(CHANGE_ORDER)} change order.`,
      missed: "It was the change order.",
      why: `The forecast is spent plus committed: ${pounds(SPENT)} and ${pounds(COMMITTED)} make ${pounds(FORECAST_WRONG)}. The ${pounds(CHANGE_ORDER)} change order is not in it. With it, the forecast is ${pounds(FORECAST_RIGHT)}: ${pounds(OVER)} over the ${pounds(BUDGET)} budget, about 4%. Small next to the whole, and still a decision the board has to make, not find out about later.`,
    },
    {
      id: "asks",
      label: "What does the board need to decide?",
      title: "A report that shows trouble early asks for what it needs.",
      task: "Click the line in the report that leaves the board without a decision it has to make by Monday.",
      view: "report",
      pick: {
        doc: "report",
        right: ["s-7"],
        hint: "Read the cabling updates again: what needs a yes, and by when?",
        wrong: {
          "s-1": "That line is wrong too, and the first check showed why. Find the line about what the board must decide.",
          "s-3": "That line is true: 8 January, as the update says.",
          "s-5": "That line is wrong too, and the second check showed why. Find the line about what the board must decide.",
        },
      },
      found: "Found it: it says no decisions are needed.",
      missed: "It was the decisions line.",
      why: "The contractor needs a yes on the change order by Monday 21 December, or work stops, and the move-in date needs a decision too. A report that says none hides both until it is too late to choose. Put the decisions at the top, with who makes each one and the date it is needed by.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. What now?",
      task: "Choose what you do before the report goes to the board.",
      view: "report",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} whether green is right this week, and use the colour it gives back.",
            why: "The colour is your call, from the evidence and the key. It said green once with the same files.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: "Corrected, it keeps every line it had right, word for word. It is red, with the full forecast and the two decisions and their dates. The owners confirm their own lines, you send it, and the board decides.",
          },
          {
            text: "Keep it green this week, and raise the cabling next week if it slips any further.",
            why: "Trouble shown early leaves time to choose: weekend working, a new date, or more money. A week later, some of those choices have gone.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

export const FLUENT_MODULE_313: ModuleManifest = {
  n: 313,
  slug: "the-honest-status-report",
  title: "The honest status report",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Draft a status report with AI, then check its colour, dates, costs and decisions against your plan and updates.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Penmoyle Mutual". */
  sim: { company: COMPANY, recents: ["Risk log, new and changed", "Actions from Tuesday's meeting", "One update for the team", "Change request: extra desks"] },
  practiseLine: "1 status report, a plan and five updates, then 4 checks",
  quickRef: "Green needs proof from the key. Put every date next to the plan and what depends on it. Add up the forecast yourself, with every new cost. Decisions go at the top, with their dates. The colour is yours.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It drafts the report. The evidence sets the colour.",
      lead: "{{tool}} can read the plan, the budget and a week of updates and draft the status report. It tends to sound settled: a tidy page that says green. It can miss a clash between two files, add up the money without the newest cost, and leave out the decision someone has to make. An honest status report shows trouble early, while there is still time to choose.",
      note: "By the end you will have checked a draft status report's colour, dates, costs and decisions against the plan and the updates, found three faults, and sent a report that shows trouble early.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one gives you a first draft, and leaves the judgement to you.",
      cards: [
        { title: "A draft from the files", tag: "Plan, budget, updates", tint: "ok", body: "Give it the plan, the budget and the week's updates, and it drafts the report under your usual headings." },
        { title: "Find the clashes", tag: "Across files", tint: "ok", body: "Ask it to list every place two files disagree: a date, a cost, an owner. Then open both places yourself." },
        { title: "One update, three readers", tag: "Same facts", tint: "ok", body: "It can turn one report into versions for the board, the team and a customer. Check that the facts are the same in all three." },
        { title: "Actions from the meeting", tag: "Owner and date", body: "From the notes of a meeting, it lists the actions with an owner and a date. Confirm each one with its owner." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four ways a tidy report hides trouble.",
      lead: "Each one reads as calmly as good news.",
      cards: [
        { title: "Green by default", tag: "Sounds settled", tint: "crit", body: "A draft can call a project on track because most lines are fine. One clash can be enough to change the colour." },
        { title: "Two files that disagree", tag: "Read them together", tint: "crit", body: "A date in an update and a date in the plan can each look fine on their own. Side by side, they clash." },
        { title: "The newest cost left out", tag: "Add it up yourself", tint: "warn", body: "A forecast can be built from the budget sheet alone, without the cost that arrived in this week's update." },
        { title: "No ask", tag: "Decisions needed", tint: "crit", body: "A report can describe a problem and ask for nothing, so nobody decides until it is too late to choose." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before it goes",
      heading: "Four checks before the report goes.",
      lead: "Each one takes the draft back to the evidence.",
      cards: [
        { title: "Does the colour have proof?", tag: "Your status key", tint: "crit", body: "Check the colour against your key. Green needs every date and the budget on plan." },
        { title: "Do the dates line up?", tag: "Plan against updates", tint: "warn", body: "Put each new date next to the plan, and next to the things that depend on it." },
        { title: "Is every cost in?", tag: "Add it up", body: "Work out the forecast yourself, with every cost from this week's updates, approved or waiting." },
        { title: "What do you need, and by when?", tag: "Asks first", tint: "crit", body: "Put each decision at the top, with who makes it and the date it is needed by. Whether to escalate is your call." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Give it the plan, the budget and the updates.",
      lead: "What each maker's own pages say about reading files you give it. Tap another tool to compare.",
      topics: ["files"],
      note: "Project files go only into the account your company gave you, and pay or health details only if your company says so. On a personal account, nothing from work goes in. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft from the plan, the budget and the updates. A list of places the files disagree. Versions of one report for different readers." },
        { title: "Never trust it with", tint: "crit", body: "The colour. Whether the project is on track. An estimate the team has not given. Whether to escalate." },
        { title: "Who signs it off", tint: "I", body: "You, for the report and its colour. Each owner, for their own line. The board, for the decisions you ask for." },
      ],
      note: "Keep this card. Before it goes: does the colour have proof, do the dates line up, is every cost in, and what do I need, by when?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Nine of ten workstreams are on plan. The tenth, the data migration, has slipped past the date the go-live depends on. The AI draft says green.",
          stem: "What colour is it?",
          options: ["Not green: the go-live date is at risk.", "Green: nine out of ten are on plan.", "Green, with a note on the migration."],
          answer: 0,
          why: "One slip on the path to go-live is enough. Most lines being fine is not proof the date holds.",
        },
        {
          kind: "choose",
          scenario: "The draft says a supplier's delivery is confirmed. The supplier's update says \"provisionally booked, to confirm on Friday\".",
          stem: "What does the report say?",
          options: ["Confirmed: it is in the supplier's diary.", "Booked, to be confirmed on Friday.", "Leave it out until Friday comes."],
          answer: 1,
          why: "The report says what the update says. Provisional is not confirmed, and leaving it out hides a date the board may care about.",
        },
        {
          kind: "choose",
          scenario: "The AI's forecast for a training programme is spend to date plus orders placed. A trainer's invoice for extra sessions arrived this week, not yet approved.",
          stem: "What goes in the forecast?",
          options: ["Only approved costs, so leave it out.", "Whatever figure the AI worked out.", "The invoice too, marked as waiting."],
          answer: 2,
          why: "A cost waiting for approval is still a cost the board needs to see. Put it in, and say it is waiting.",
        },
        {
          kind: "choose",
          scenario: "Your company gave you the account. The budget sheet shows each supplier's total, and the risk log names a staff member's sick leave as a risk.",
          stem: "What do you give the tool?",
          options: ["Both files, exactly as they are.", "Both, with the sick leave taken out.", "Neither: budgets never go into AI."],
          answer: 1,
          why: "Supplier totals are work data, so they can go into the company account. Health details go in only if your company says so, so take the sick leave out first.",
        },
        {
          kind: "choose",
          scenario: "The AI suggests escalating a risk to the board, and drafts the email for you.",
          stem: "Who decides whether to escalate?",
          options: ["The AI: it has read every file.", "You, from the evidence and the key.", "Whoever replies first to the draft email."],
          answer: 1,
          why: "Escalating is a judgement about the project, and it is yours. The draft can help you write it once you have decided.",
        },
      ],
    },
  },
};
