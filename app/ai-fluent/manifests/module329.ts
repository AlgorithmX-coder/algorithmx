import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 329 · Downtime, defects and work
 * instructions (note 07, T11 and C10). Turn messy shop-floor records into
 * action. Note 07's rule: never release product, read tolerances
 * unchecked, bypass a guard, replace isolation, declare a root cause or
 * change a validated process. So the module teaches the checks: one name
 * per fault, a cause the team proves, every number kept, and an operator
 * trial and the process owner's sign-off. Steps about guards, isolation or
 * lock-off are never given to it to rewrite.
 *
 * Practise (T11's traps): a Pareto of four weeks of downtime counts one
 * fault under two names, names "operator error" as the root cause with no
 * evidence, and a rewritten seal check drops its limit. The company, the
 * line, the log and the instruction are fictional. */

/* Four weeks of downtime on tray line 2, by the cause as it was written. */
/* Stops are split by shift, so a learner can see most infeed jams were on
 * nights, and that the log says when, not why. */
export const CAUSES: { key: string; name: string; day: number; night: number; stops: number; minutes: number; fault: string }[] = [
  { key: "c-film", name: "Film break", day: 7, night: 7, stops: 14, minutes: 520, fault: "film" },
  { key: "c-infeed", name: "Infeed jam", day: 6, night: 16, stops: 22, minutes: 410, fault: "infeed" },
  { key: "c-jam", name: "Jam at infeed", day: 5, night: 14, stops: 19, minutes: 380, fault: "infeed" },
  { key: "c-label", name: "Label misfeed", day: 6, night: 5, stops: 11, minutes: 300, fault: "label" },
  { key: "c-seal", name: "Seal temp low", day: 5, night: 4, stops: 9, minutes: 260, fault: "seal" },
  { key: "c-trays", name: "Waiting for trays", day: 4, night: 2, stops: 6, minutes: 240, fault: "trays" },
  { key: "c-change", name: "Changeover overrun", day: 3, night: 1, stops: 4, minutes: 180, fault: "change" },
];
export const TOTAL = CAUSES.reduce((n, c) => n + c.minutes, 0);
const share = (m: number) => `${Math.round((m / TOTAL) * 100)}%`;
/* The one fault written two ways. */
export const SAME_FAULT = ["c-infeed", "c-jam"];
export const MERGED = CAUSES.filter((c) => SAME_FAULT.includes(c.key)).reduce((n, c) => n + c.minutes, 0);

/* The seal check: one tray from each of 4 lanes, 4 points on each tray. */
export const LANES = 4;
export const POINTS = 4;
export const READINGS = LANES * POINTS;

/* The seal check as issued, and the AI's rewrite of it. */
export const OLD_STEPS: { key: string; text: string }[] = [
  { key: "o-sample", text: "1. Every 30 minutes, take one tray from each of the 4 lanes." },
  { key: "o-gauge", text: "2. Measure the seal width with the seal gauge at 4 points, one on each side. Every point must be 5 mm or more." },
  { key: "o-fail", text: "3. If any point is under 5 mm, stop the lane, hold every tray since the last good check, and tell the line leader." },
  { key: "o-record", text: `4. Record all ${READINGS} readings, ${POINTS} for each tray, on the seal check sheet, with the time and your initials.` },
];
export const NEW_STEPS: { key: string; text: string }[] = [
  { key: "w-sample", text: "1. Every 30 minutes, take a tray from each of the 4 lanes." },
  { key: "w-gauge", text: "2. Check the seal with the seal gauge all the way round." },
  { key: "w-fail", text: "3. If a seal fails, stop the lane, hold every tray since the last good check, and tell the line leader." },
  { key: "w-record", text: `4. Record all ${READINGS} readings, ${POINTS} for each tray, on the seal check sheet, with the time and your initials.` },
];
/* The rewritten steps that lost the limit. */
export const DROPPED = ["w-gauge", "w-fail"];

const MERGED_NAME = "Infeed jam (both names)";
const corrected = [
  { name: MERGED_NAME, minutes: MERGED },
  ...CAUSES.filter((c) => !SAME_FAULT.includes(c.key)).map((c) => ({ name: c.name, minutes: c.minutes })),
].sort((a, b) => b.minutes - a.minutes);

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Line 2 downtime and the seal check",
  task: "Run five checks on the chart and the rewrite. The downtime log and the seal check as issued are in the tabs beside it.",
  scene: "You look after tray line 2. {{tool}} is on your company's account, and your company allows production records in it. You gave it four weeks of the downtime log and asked for the top causes. You also asked it to rewrite the seal check so new starters can follow it.",
  prompt: "Make a Pareto of the last four weeks of downtime on line 2 and tell me the top cause. Then rewrite the seal check instruction in plainer English.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: "Downtime, tray line 2, last four weeks", h: true }],
      table: {
        columns: ["Cause", "Minutes", "Share"],
        rows: [...CAUSES].sort((a, b) => b.minutes - a.minutes).map((c) => ({ key: `a-${c.key}`, cells: [c.name, String(c.minutes), share(c.minutes)] })),
      },
      tail: [
        { text: `Top cause: film break, ${share(520)} of downtime.`, key: "top" },
        { text: "Root cause: operator error. Most infeed jams were on the night shift.", key: "cause" },
        { text: "Seal check, rewritten", h: true },
        ...NEW_STEPS,
      ],
    },
    {
      id: "log",
      tab: "Downtime log.csv",
      kind: "sheet",
      title: "Downtime log.csv",
      meta: `Tray line 2, four weeks, by the cause as written. ${TOTAL} minutes in all`,
      table: { columns: ["Cause as written", "Day stops", "Night stops", "Stops", "Minutes"], rows: CAUSES.map((c) => ({ key: c.key, cells: [c.name, String(c.day), String(c.night), String(c.stops), String(c.minutes)] })) },
    },
    {
      id: "wi",
      tab: "Seal check, issue 3.pdf",
      kind: "doc",
      title: "Work instruction: seal check, tray line 2",
      meta: "Issue 3. Process owner: quality lead",
      lines: OLD_STEPS,
    },
  ],
  steps: [
    {
      id: "codes",
      label: "One fault, two names",
      title: "Check the causes before the chart.",
      task: "Open the downtime log. Click a cause that is the same fault as another one.",
      view: "log",
      pick: { doc: "log", right: SAME_FAULT, hint: "Read the causes as written. Two say the same thing in a different order." },
      found: "Found it: Infeed jam and Jam at infeed are one fault.",
      missed: "It was Infeed jam and Jam at infeed: one fault, two names.",
      why: `Counted together they are ${MERGED} minutes, more than film break at 520. The top cause is the infeed, not the film. Before you merge them, check with the people on the line that both names mean the same stop.`,
    },
    {
      id: "redo",
      label: "Redo the chart",
      title: "Ask again, with one name per fault.",
      task: "What do you send to get a chart you can trust?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Count Infeed jam and Jam at infeed as one. Show every total.", right: true, why: "Now the chart counts each fault once, and every total is there for you to check against the log." },
          { text: "Are you sure film break is the top cause? Check it again.", why: "It would count the same two names again. Tell it which causes are one fault." },
          { text: "Leave the smaller causes out so the chart is easier to read.", why: "That hides the problem, not fixes it. The two infeed names still split one fault." },
        ],
      },
      follow: {
        you: "Count Infeed jam and Jam at infeed as one. Show every total.",
        reply: [
          ...corrected.map((c, i) => `${i + 1}. ${c.name}: ${c.minutes} minutes, ${share(c.minutes)}`),
          `Total: ${TOTAL} minutes, the same as the log.`,
        ],
      },
    },
    {
      id: "cause",
      label: "A cause, or a guess?",
      title: "It names a root cause.",
      task: "It says the root cause is operator error, because most infeed jams were on nights. What do you do with that?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Put it in the report: the pattern is clear.", why: "A pattern is not a cause. Nights may run different trays, a different speed or an older part." },
          { text: "Treat it as a question for the team to test.", right: true, why: "The log shows when the jams happened, not why. The team looks for the cause with evidence, and nobody is blamed from a chart." },
          { text: "Ask it to find more proof it was the operators.", why: "That asks it to back up its own guess. The team tests the cause, starting from the evidence." },
        ],
      },
    },
    {
      id: "number",
      label: "Every number kept?",
      title: "Compare the rewrite with the issued instruction.",
      task: "Open the seal check, issue 3. Then click a rewritten step in the answer that lost a number that matters.",
      view: "reply",
      pick: {
        doc: "reply",
        right: DROPPED,
        hint: "Compare each rewritten step with the same step in issue 3.",
        wrong: {
          "w-sample": "That one keeps every 30 minutes and all 4 lanes. Look for a limit that went missing.",
          "w-record": `That one keeps all ${READINGS} readings, the time and your initials. Look for a limit that went missing.`,
        },
      },
      found: "Found it: the 5 mm limit is gone.",
      missed: "It was steps 2 and 3: the 4 points and the 5 mm limit are gone.",
      why: "Step 2 lost the 4 points and \"5 mm or more\", and step 3 lost \"under 5 mm\", so a seal has nothing to fail against. Ask it to keep every number, check and warning word for word, and to list what it changed.",
    },
    {
      id: "sign",
      label: "Who signs it off?",
      title: "It reads better than issue 3.",
      task: "Once every number is back, who makes it the instruction people use?",
      view: "reply",
      choose: {
        stem: "What happens next?",
        options: [
          { text: "Print it now: it reads more clearly than the old one.", why: "Clearer is not checked. It has not been tried on the line or signed off." },
          { text: "An operator trials it, then the quality lead signs it.", right: true, why: "The issued instruction names the quality lead as process owner. An operator tries it on the line first, and the process owner signs it off before it replaces issue 3." },
          { text: "Ask it to mark the instruction as checked and approved.", why: "It cannot approve anything. The process owner signs off a work instruction." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_329: ModuleManifest = {
  n: 329,
  slug: "downtime-and-instructions",
  title: "Downtime, defects and work instructions",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Use AI to turn shop-floor records into a chart and a clear instruction, with one name per fault, causes the team proves and every number kept.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Brindlecote Foods", recents: ["Shift handover, Tuesday nights", "Supplier email about film rolls", "Scrap figures for November", "Agenda for the quality meeting"] },
  practiseLine: "1 chart and a rewrite that look finished, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "A chart in a minute. Check what it counted.",
      lead: "Your AI can turn a month of downtime into a chart, draft 8D questions and rewrite an instruction in plain words. It also counts one fault twice under two names, names a cause from a pattern, and drops the number that matters. The team proves causes, and the process owner signs off instructions.",
      note: "By the end you will have checked a chart and a rewrite in {{tool}}, and found three things it got wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that send the team the wrong way.",
      lead: "Each one makes the answer look tidier than the line.",
      cards: [
        { title: "One fault, two names", tag: "Split in the count", body: "\"Infeed jam\" and \"Jam at infeed\" are counted apart, and a smaller fault comes out on top." },
        { title: "A cause from a pattern", tag: "No evidence", tint: "crit", body: "\"Operator error\" because the jams were on nights. The log says when, not why." },
        { title: "A number dropped", tag: "Plainer, not safer", tint: "crit", body: "A rewrite in plain words loses the limit: \"5 mm or more\" becomes \"check the seal\"." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · downtime and scrap",
      heading: "Agree the names first. Then check every total.",
      lead: "Give it the log and your company's own fault codes.",
      cards: [
        { title: "One name per fault", tag: "Before the chart", body: "Give it your fault code list. Ask it to list every name it treated as the same fault, so you can check each one." },
        { title: "Show every total", tag: "Not just the top", body: "Each cause with its stops and minutes, so you can compare them with the log." },
        { title: "Check it adds up", tag: "Against the log", body: "The total minutes match the log, and the shares come to about 100%. If not, recount from the log yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · causes",
      heading: "It can ask the questions. The team proves the cause.",
      lead: "5 Whys and 8D forms are good work for it, up to the answer.",
      cards: [
        { title: "Yes: the questions", tag: "And what you do not know", tint: "ok", body: "Draft the 5 Whys or 8D questions, and list the evidence you have not got yet." },
        { title: "No: the root cause", tag: "The team's job", tint: "crit", body: "A pattern in a log is a lead, not a cause. The team tests it with evidence before anyone writes it down." },
        { title: "Never blame from a chart", tag: "People", tint: "warn", body: "\"Operator error\" from a log is a guess about people, and it stops the search too early." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · work instructions",
      heading: "Plainer words. Every number, check and warning kept.",
      lead: "A rewrite is a draft until it has been tried and signed.",
      cards: [
        { title: "Keep every number", tag: "Word for word", body: "\"Keep every number, limit, check and warning word for word. List what you changed.\" Then compare it line by line." },
        { title: "Guards and isolation", tag: "Never for a rewrite", tint: "crit", body: "Do not give it steps about guards, isolation or lock-off to rewrite. Those stay exactly as your company's procedure says." },
        { title: "Trial it, then sign it", tag: "Before it replaces the old one", body: "An operator tries it on the line, and the process owner signs it off. Until then the issued instruction stands." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Spreadsheets in your tool, checked this month.",
      lead: "What each maker's own pages say about working on a log or a CSV. Tap another tool to compare.",
      topics: ["sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of these off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first chart from the log, with every total shown. Drafting 8D questions. A plainer draft of an instruction, with what it changed." },
        { title: "Never trust it with", tint: "crit", body: "Deciding which names are one fault. Naming a root cause. Dropping or changing a number. Rewriting steps about guards or isolation." },
        { title: "Who signs it off", tint: "I", body: "You check the totals against the log. The team proves the cause. An operator trials the instruction, and the process owner signs it off." },
      ],
      note: "Keep this card. The test is the same every time: does it match the log, and is every number still there?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The log has \"Film break\" and \"Film snapped\" as two causes.",
          stem: "What do you do before the chart?",
          options: ["Keep both: the log says them differently.", "Check they are one stop, then merge and recount.", "Drop the smaller one from the chart."],
          answer: 1,
          why: "One fault under two names splits its count, and a smaller fault can come out on top. Check with the people on the line that both names mean the same stop, then merge them and count.",
        },
        {
          kind: "choose",
          scenario: "It writes: \"Root cause: poor training.\" Nobody has looked into it yet.",
          stem: "What is that?",
          options: ["A question for the team to test.", "The answer, ready for the 8D report.", "Fine, as long as it sounds likely."],
          answer: 0,
          why: "It is a guess from a pattern. The team tests the cause with evidence before anyone writes it down.",
        },
        {
          kind: "choose",
          scenario: "The issued instruction says \"torque to 25 Nm\". The rewrite says \"tighten firmly\".",
          stem: "What went wrong?",
          options: ["Nothing: firmly means the same thing.", "It is clearer for new starters.", "It dropped a number that matters."],
          answer: 2,
          why: "Plainer words must keep every number. Ask it to keep every value word for word and list what it changed.",
        },
        {
          kind: "choose",
          stem: "Who makes a rewritten instruction the one people use?",
          options: ["Whoever asked the AI to rewrite it.", "The process owner, after an operator trial.", "The AI, once it has checked its own work."],
          answer: 1,
          why: "An operator tries it on the line, and the process owner signs it off. Until then the issued one stands.",
        },
        {
          kind: "choose",
          scenario: "The shares in its chart add up to 112%.",
          stem: "What do you do?",
          options: ["Recount the totals from the log yourself.", "Use it: the order is what matters.", "Ask it to round the numbers again."],
          answer: 0,
          why: "If the shares do not add up, something was counted twice or wrongly. Go back to the log.",
        },
      ],
    },
  },
};
