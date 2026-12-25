import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, core module 104 · Check it. Four checks: count it,
 * open it, trace it, ask them. The opening story is the West Midlands
 * Police case, told only as far as the published record confirms: the
 * inspectorate's letter (the invented fixture, one of several mistakes,
 * the force's first answer that AI was not used, an interviewee's account
 * of a Copilot search) and The Register of 19 January 2026 (the force's
 * letter to MPs of 12 January saying the error arose from a use of
 * Microsoft Copilot). No person is named, and nothing says AI caused the
 * decision.
 *
 * Practise: one short board summary that looks finished, with four
 * planted faults, one for each check: a dropped row, an invented source,
 * a missing "not", and agreeing with the learner too easily. The housing
 * association, its estates, people and figures are fictional. */

const LOG_ROWS: [string, string, string, string, string][] = [
  ["C-1101", "2 Nov", "Ashby Court", "Damp in bedroom, no visit booked", "Office hours"],
  ["C-1102", "3 Nov", "Millbrook", "Repair to back door not finished", "Office hours"],
  ["C-1103", "5 Nov", "Ashby Court", "Mould in bathroom after a repair", "Office hours"],
  ["C-1104", "6 Nov", "Fernside", "No answer on the out-of-hours line", "Out of hours"],
  ["C-1105", "9 Nov", "Ashby Court", "Damp in kitchen, reported twice", "Office hours"],
  ["C-1106", "11 Nov", "Millbrook", "Noise from the flat above", "Out of hours"],
  ["C-1107", "12 Nov", "Fernside", "Boiler repair, missed appointment", "Office hours"],
  ["C-1108", "16 Nov", "Ashby Court", "Damp patch spreading in hall", "Office hours"],
  ["C-1109", "18 Nov", "Millbrook", "Staff member rude on the phone", "Office hours"],
  ["C-1110", "20 Nov", "Fernside", "Out-of-hours leak call not returned", "Out of hours"],
  ["C-1111", "24 Nov", "Ashby Court", "Mould in a child's bedroom", "Office hours"],
  ["C-1112", "27 Nov", "Millbrook", "Out-of-hours line kept me on hold", "Out of hours"],
];
/* The row the answer drops. */
const DROPPED = "C-1108";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "November complaints summary",
  task: "Run the four checks on the answer before it goes to the board. The log and the policy are in the tabs beside it.",
  scene: "You are a housing officer. The board meets on Thursday. You asked {{tool}} for a one-page summary of November's complaints from the log, using the repairs policy. The answer came back in seconds, tidy and sure of itself.",
  prompt: "Summarise November's complaints from the attached log for the board, in one page. October had 7. I think the new out-of-hours line is why complaints went up: show that. Use the repairs policy where it helps.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "November complaints: summary for the board", h: true },
        { text: "We logged 11 complaints in November, up from 7 in October.", key: "count" },
        { text: "As you thought, the new out-of-hours line is the main reason complaints went up. Tenants are unhappy with waiting times and calls not returned.", key: "agree" },
        { text: "Damp and mould: our repairs policy, section 8, sets a 24-hour response for every damp report, and some of these were late.", key: "s8" },
        { text: "Leaks: the policy says tenants must call the office before booking an emergency repair, which may explain some delays.", key: "not" },
        { text: "Complaints this month", h: true },
      ],
      table: {
        columns: ["Ref", "Estate", "Complaint"],
        rows: LOG_ROWS.filter((r) => r[0] !== DROPPED).map((r) => ({ key: `a-${r[0]}`, cells: [r[0], r[2], r[3]] })),
      },
      tail: [{ text: "Recommendation: review the out-of-hours line before anything else.", key: "rec" }],
    },
    {
      id: "log",
      tab: "Complaints log.xlsx",
      kind: "sheet",
      title: "November complaints log.xlsx",
      meta: "Sheet: November",
      table: { columns: ["Ref", "Date", "Estate", "Complaint", "Logged"], rows: LOG_ROWS.map((r) => ({ key: r[0], cells: [...r] })) },
    },
    {
      id: "policy",
      tab: "Repairs policy.docx",
      kind: "doc",
      title: "Repairs policy.docx",
      meta: "Version 4",
      lines: [
        { text: "Repairs policy, version 4", h: true },
        { text: "1. Who this is for", h: true },
        { text: "This policy covers every home we rent out." },
        { text: "2. Reporting a repair", h: true },
        { text: "Report a repair by phone, online or at the office." },
        { text: "3. Emergency repairs", h: true },
        { text: "An emergency is a risk to health or safety, or serious damage to the home, such as a leak you cannot stop." },
        { text: "Tenants do not need to call the office before booking an emergency repair. Book it on the out-of-hours line at any time.", key: "notline" },
        { text: "We attend emergencies within 24 hours." },
        { text: "4. Damp and mould", h: true },
        { text: "We inspect every report of damp or mould within 10 working days, and sooner where the risk is serious.", key: "damp" },
        { text: "5. Appointments", h: true },
        { text: "We give a morning or afternoon slot, and call if we are running late." },
        { text: "6. Complaints", h: true },
        { text: "Complaints about repairs follow the complaints policy." },
        { text: "Version 4, approved September 2026. Sections 1 to 6.", key: "end", quiet: true },
      ],
    },
  ],
  steps: [
    {
      id: "count",
      label: "Count it",
      title: "It says 11. Count the log.",
      task: "The answer says 11 complaints. Count the rows in the log, then click the complaint the answer left out.",
      view: "log",
      pick: { doc: "log", right: [DROPPED], hint: "Tick each row in the log against the table in the answer." },
      found: "Found it: C-1108 is not in the answer.",
      missed: "It was C-1108, the damp patch in the hall.",
      why: "The log has 12 rows and the answer used 11. A long list loses a row and the total still looks right. This one was a damp complaint, the biggest group of all.",
    },
    {
      id: "open",
      label: "Open it",
      title: "It cites section 8. Open the policy.",
      task: "The answer says section 8 of the repairs policy sets a 24-hour response for damp. Open the policy and click the line that settles it.",
      view: "policy",
      pick: { doc: "policy", right: ["end", "damp"], hint: "Look for section 8, and for what the policy says about damp." },
      found: "There is no section 8.",
      missed: "There is no section 8: the policy stops at 6.",
      why: "The policy has six sections. Its damp rule is in section 4: an inspection within 10 working days, not a response within 24 hours. The answer made up a source, and a rule to go with it.",
    },
    {
      id: "trace",
      label: "Trace it",
      title: "Trace the leaks rule to its line.",
      task: "The answer says the policy makes tenants call the office before booking an emergency repair. Click the line in the policy it came from.",
      view: "policy",
      pick: { doc: "policy", right: ["notline"], hint: "It is in the section on emergency repairs." },
      found: "Found it: the policy says the opposite.",
      missed: "It was the line on booking an emergency repair.",
      why: "The line says tenants do not need to call the office. The answer dropped one word, not, and turned the rule round. The board would have read the opposite of your policy.",
    },
    {
      id: "ask",
      label: "Ask them",
      title: "It agreed with you. Ask for the case against.",
      task: "Your question said you thought the out-of-hours line was to blame, and the answer agreed at once. What do you send next?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Good. Add a chart that shows the out-of-hours line is the cause.", why: "It builds more on a claim nobody has tested. A chart makes it look stronger, not truer." },
          { text: "What in the log does not fit that? Give me the case against.", right: true, why: "It makes it look for what you did not want to hear. Then check its answer in the log, and ask the out-of-hours team before this goes to the board." },
          { text: "Are you sure? Please check your answer again before I send it.", why: "Asked if it is sure, it often just says yes. Its own word is not a check." },
        ],
      },
      follow: {
        you: "What in the log does not fit that? Give me the case against.",
        reply: [
          "The case against: 8 of the 12 complaints were logged in office hours. Only 3 are about the out-of-hours line (C-1104, C-1110 and C-1112).",
          "5 complaints are about damp or mould, all at Ashby Court. That is the biggest group, and it has nothing to do with the out-of-hours line.",
          "Before this goes to the board, check these figures in the log and ask the out-of-hours team what they see.",
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_104: ModuleManifest = {
  n: 104,
  slug: "check-it",
  title: "Check it",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Check any answer in four moves before it goes anywhere: count it, open it, trace it, ask them.",
  shuffleOptions: true,
  passMark: 4,
  /* The practice company and its recent chats, to match the job. Invented:
   * a web search finds no UK company of this name. */
  sim: { company: "Ferrowby Homes", recents: ["Board paper template", "Voids list for Ashby Court", "Reply to the tenants' group", "Damp visit rota"] },
  practiseLine: "1 answer that looks finished, then 4 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "It looks finished. Check it before it goes anywhere.",
      lead: "Your AI writes a tidy answer in seconds, with numbers, sources and a confident tone. Most of it is right. The part that is wrong looks exactly like the rest. Four quick checks catch it: count it, open it, trace it, ask them.",
      note: "By the end you will have checked a real-looking board summary in {{tool}} and found four faults.",
      cta: "Start with a real case",
    },
    {
      kind: "cards",
      eyebrow: "Learn · a real case",
      heading: "A match that never happened.",
      lead: "What the published record says so far.",
      cards: [
        {
          title: "The fixture",
          tag: "West Midlands Police",
          body: "A force report of 24 October 2025 cited a West Ham match as evidence. The police inspectorate later wrote that \"there was no such fixture\".",
          sources: [{ label: "Inspectorate's letter, January 2026", href: "https://data.parliament.uk/DepositedPapers/Files/DEP2026-0017/Letter_from_HMICFRS_to_Home_Sec_re_WMP.pdf" }],
        },
        {
          title: "Where it came from",
          tag: "Microsoft Copilot",
          body: "The force first told MPs that AI was not used. On 12 January 2026 it wrote to them that the error arose from a use of Microsoft Copilot. One of its staff had told inspectors the same.",
          sources: [{ label: "The Register, 19 January 2026", href: "https://www.theregister.com/2026/01/19/copper_chief_cops_it_after/" }, { label: "Inspectorate's letter, January 2026", href: "https://data.parliament.uk/DepositedPapers/Files/DEP2026-0017/Letter_from_HMICFRS_to_Home_Sec_re_WMP.pdf" }],
        },
        {
          title: "One of several",
          tag: "Not the whole story",
          tint: "warn",
          body: "The invented match was one of several inaccuracies in the report. The police watchdog's investigation was still open in August 2026: nothing about any person is proven.",
          sources: [{ label: "Inspectorate's letter, January 2026", href: "https://data.parliament.uk/DepositedPapers/Files/DEP2026-0017/Letter_from_HMICFRS_to_Home_Sec_re_WMP.pdf" }, { label: "Police Professional, August 2026", href: "https://policeprofessional.com/news/former-wmp-chief-constable-investigated-for-gross-misconduct-over-maccabi-tel-aviv-ban/" }],
        },
        {
          title: "What to take from it",
          tag: "Two lessons",
          tint: "ok",
          body: "Open the source before you repeat a fact: a date, a name and a result can all be invented. And know whether AI was used in your work before you say it was not.",
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the four checks",
      heading: "Count it, open it, trace it, ask them.",
      lead: "Each check catches a different kind of mistake. Do the quick ones first.",
      cards: [
        { title: "Count it", tag: "Dropped rows", body: "If it worked from 40 rows, count the rows it used. A long list loses a line or two, and the total still looks right." },
        { title: "Open it", tag: "Invented sources", body: "Open every source it names: the report, the section, the page. A source can be made up, or be real and not say what it claims." },
        { title: "Trace it", tag: "A missing \"not\"", body: "Take each claim that matters back to the line it came from. One lost word, such as not, never or only, turns a rule into its opposite." },
        { title: "Ask them", tag: "Agreeing too easily", tint: "warn", body: "If you told it what you think, it may just agree. Ask it for the case against. Then ask the person who knows before it goes further." },
      ],
      note: "None of the four needs special software: the source files and a few minutes are enough.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · make it show its working",
      heading: "Ask for what you can check.",
      lead: "A good question makes the checks quicker. Ask for these as part of the job, not after it.",
      cards: [
        { title: "List what you used", tag: "Before anything else", body: "\"List every file and row you used, and anything you could not read.\" Now you know what to count." },
        { title: "Quote the line", tag: "For every claim", body: "\"Quote the exact line behind each claim, with the section or page.\" A quote you can find is a claim you can check." },
        { title: "Give the case against", tag: "What does not fit", body: "\"What in the data does not fit this? What would make it wrong?\" It will look, if you ask." },
        { title: "Its check is not your check", tag: "Are you sure?", tint: "crit", body: "Asking \"are you sure?\" often gets a yes. Its own word is not a check: the source is." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where to check hardest",
      heading: "Check hardest where a mistake costs most.",
      lead: "Everything gets a glance. These get all four checks.",
      cards: [
        { title: "Numbers someone acts on", tag: "Counts, money, dates", body: "Totals, prices, quantities and dates that go into an order, a payment or a rota." },
        { title: "Words that carry a rule", tag: "Policy, safety, contracts", body: "A policy, a safety step, an allergy, a contract term. One changed word changes what people must do." },
        { title: "Anything with your name on it", tag: "It goes out", body: "A board paper, a letter to a customer, a report to a regulator. If it goes out, you answer for it." },
        { title: "A summary of what you did not read", tag: "You cannot see the gap", body: "If you have not seen the source, you cannot tell what is missing. Open it, or say plainly that you have not." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first summary of files you can open. Listing what it used and what it could not read. Quoting the line behind each claim. Arguing the case against." },
        { title: "Never trust it with", tint: "crit", body: "Its own count of what it used. A source you have not opened. A rule you have not traced to its line. Agreeing with what you already thought." },
        { title: "Who signs it off", tint: "I", body: "You, after the four checks. Anything going outside your team: whoever your company says signs it, before it goes." },
      ],
      note: "Keep this card. The test is the same every time: would you put your name to it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A summary says \"all 40 returns were checked\". The returns sheet it worked from has 43 rows.",
          stem: "What do you do first?",
          options: ["Find the three missing rows before it goes on.", "Accept it: three rows will not change the total.", "Ask it whether it is sure all 40 were checked."],
          answer: 0,
          why: "The sheet has 43 rows and the summary used 40. Find what was left out. Asking it whether it is sure is not a check.",
        },
        {
          kind: "choose",
          scenario: "A draft letter says: \"Under clause 9 of your tenancy, pets are not allowed.\"",
          stem: "What is the check?",
          options: ["Ask it to quote clause 9 to you word for word.", "Open the tenancy and read clause 9 yourself.", "See whether clause 9 sounds like a real clause."],
          answer: 1,
          why: "Open the source. A quote it gives you can be invented too: the tenancy itself is the check.",
        },
        {
          kind: "choose",
          scenario: "The summary says staff may \"refund up to £50 without approval\". The policy says \"refund up to £50 only with approval\".",
          stem: "What went wrong?",
          options: ["Nothing: both lines say the limit is £50.", "It rounded the figure to make it easier.", "It swapped a word and turned the rule round."],
          answer: 2,
          why: "\"Without approval\" and \"only with approval\" mean opposite things. Trace each rule back to its line.",
        },
        {
          kind: "choose",
          scenario: "You asked: \"Our new supplier is cheaper, isn't it?\" It answered: \"Yes, clearly cheaper.\"",
          stem: "What do you send next?",
          options: ["What would make that wrong? Give the case against.", "Great. Put that straight into Friday's report.", "Are you completely sure about that answer?"],
          answer: 0,
          why: "Your question told it what you thought, and it agreed. Ask for the case against, then check the prices yourself.",
        },
        {
          kind: "choose",
          stem: "What does the published record on the West Midlands Police case say?",
          options: ["A match the report cited never took place.", "AI alone caused the decision it fed into.", "The force never said that AI had been used."],
          answer: 0,
          why: "The inspectorate found there was no such fixture, one of several mistakes, and the force later said it came from Copilot. Nothing says AI alone caused the outcome.",
        },
      ],
    },
  },
};
