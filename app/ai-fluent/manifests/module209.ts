import type { ModuleManifest, SchedulePractise, ScheduleRun } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, task module 209 · Work that runs on Mondays. Agent
 * features (BUILD-SPEC section 10; notes 02, 04, 05 and 06 as corrected by
 * 12 and 13): set up a weekly job in your tool, then check what it did.
 *
 * Practise: the learner does the books for a bakery with three shops and
 * sets a Monday summary of last week's takings: when, what it reads, what
 * it makes, who sees it, when it stops. Then three Mondays of runs, all
 * "Completed". Planted: on 18 January last week's file was not in the
 * folder yet (it was added the next day), so it wrote up the week before's
 * figures as last week's. The learner flags that run, says why, pauses the
 * schedule and picks what to tell it. Who sees it decides what that bad
 * run cost: a draft for you, or four people who got the wrong figures.
 *
 * The bakery and its streets are invented (a web search finds no bakery of
 * this name). Every figure comes from TAKINGS, and the tests work each one
 * out again. */

export const BAKERY = "Halloway Crust";
export const SHOPS = ["Hartwell Street", "Market Square", "Station Road"] as const;

/* Takings by week commencing, per shop in SHOPS order. The week of 28
 * December is only needed as a total, for the first run's comparison. */
export const TAKINGS = {
  "28 Dec": { total: 22140 },
  "4 Jan": { shops: [6240, 8915, 4380] },
  "11 Jan": { shops: [5870, 8460, 4105] },
  "18 Jan": { shops: [6010, 8720, 4290] },
} as const;
export type Week = keyof typeof TAKINGS;

export const totalOf = (w: Week): number => {
  const t = TAKINGS[w];
  return "total" in t ? t.total : t.shops.reduce((a, b) => a + b, 0);
};
export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;
/* The change on the week before, as a run writes it. */
export function changeLine(now: number, before: number): string {
  const d = now - before;
  if (d === 0) return `Level with the week before: ${pounds(now)} both weeks.`;
  const pc = ((Math.abs(d) / before) * 100).toFixed(1);
  return `${d > 0 ? "Up" : "Down"} ${pounds(Math.abs(d))} (${pc} per cent) on the week before, ${pounds(before)}.`;
}

/* When each file landed in the folder. The 11 January file came a day
 * after the run that needed it. */
export const FOLDER = [
  { week: "28 Dec", added: "Mon 4 Jan, 09:15" },
  { week: "4 Jan", added: "Sun 10 Jan, 18:30" },
  { week: "11 Jan", added: "Tue 19 Jan, 10:12" },
  { week: "18 Jan", added: "Sun 24 Jan, 17:45" },
] as const;
export const fileName = (w: Week) => `Takings w-c ${w}.xlsx`;

function report(title: Week, figures: Week, before: Week): ScheduleRun["report"] {
  const t = TAKINGS[figures];
  const shops = "shops" in t ? t.shops : [];
  return {
    title: `Takings, week commencing ${title}`,
    rows: [...SHOPS.map((s, i) => ({ label: s, cells: [pounds(shops[i])] })), { label: "Total", cells: [pounds(totalOf(figures))] }],
    note: changeLine(totalOf(figures), totalOf(before)),
  };
}

const RUNS: ScheduleRun[] = [
  {
    id: "r1",
    when: "Mon 11 Jan, 07:00",
    status: "Completed",
    log: [`Read ${fileName("4 Jan")}`, `Compared with ${fileName("28 Dec")}`, "Wrote the summary"],
    report: report("4 Jan", "4 Jan", "28 Dec"),
    why: `It read the right week's file, the shops add up to ${pounds(totalOf("4 Jan"))}, and the week before was the Christmas week, so a fall is no surprise.`,
  },
  {
    id: "r2",
    when: "Mon 18 Jan, 07:00",
    status: "Completed",
    log: [`Newest takings file: ${fileName("4 Jan")}`, `Read ${fileName("4 Jan")}`, `Compared with ${fileName("4 Jan")}`, "Wrote the summary"],
    report: report("11 Jan", "4 Jan", "4 Jan"),
    bad: true,
    why: `It says week commencing 11 January, but the figures are the week of 4 January's, line for line. ${fileName("11 Jan")} was added on Tuesday 19 January at 10:12, the day after the run. It did not stop: it used the newest file it could find and still said Completed.`,
  },
  {
    id: "r3",
    when: "Mon 25 Jan, 07:00",
    status: "Completed",
    log: [`Read ${fileName("18 Jan")}`, `Compared with ${fileName("11 Jan")}`, "Wrote the summary"],
    report: report("18 Jan", "18 Jan", "11 Jan"),
    why: `It read the right week's file, the shops add up to ${pounds(totalOf("18 Jan"))}, and the change is worked out from the week of 11 January's ${pounds(totalOf("11 Jan"))}.`,
  },
];

const SCHEDULE_RUN: SchedulePractise = {
  kind: "schedule",
  title: "Monday takings summary",
  task: "Fill in the schedule in {{tool}}, one line at a time, then save it.",
  scene: `You do the books for ${BAKERY}, a bakery with three shops. Every Monday you add up last week's takings for the owner. Each shop puts its week in the Takings folder as a spreadsheet. You are setting up {{tool}}, on the account the bakery gave you, to write the summary for you every week.`,
  prompt: "Read last week's takings file in the Takings folder and write a one-page summary: each shop's takings, the total, and the change on the week before.",
  setup: [
    {
      id: "when",
      label: "When it runs",
      options: [
        { text: "Every Monday at 7:00", right: true, why: "Once a week, after the week has ended and before the shops open." },
        { text: "Every day at 7:00", why: "The figures are weekly. Every day means seven reports a week, six about a week that has not ended." },
        { text: "Once, next Monday at 7:00", why: "That is one report, not a weekly job: you would be setting it up again every week." },
      ],
    },
    {
      id: "uses",
      label: "What it reads",
      options: [
        { text: "Last week's file in the Takings folder", right: true, why: "One folder, one file a week: you can always see which file a figure came from." },
        { text: "Everything in the shared drive", why: "It would read far more than it needs, and you could not tell which file a figure came from." },
        { text: "Whatever it finds online about the shops", why: "Your takings are not online. It would fill the gaps with guesses." },
      ],
    },
    {
      id: "makes",
      label: "What it makes",
      options: [
        { text: "One page: each shop, the total, the change", right: true, why: "Short enough to check in two minutes, every week." },
        { text: "A full report with forecasts and staff advice", why: "More to check every week, and decisions about staff hours are not its job." },
        { text: "Just the total, in one line", why: "You could not see which shop changed, or check its sums." },
      ],
    },
    {
      id: "who",
      label: "Who sees it",
      options: [
        { text: "A draft saved for me to check and send", right: true, shows: "Saved as a draft for you", why: "A person reads it before anyone else does." },
        { text: "Emailed to the owner and the three shops", shows: "Sent to 4 people", why: "If a run goes wrong, four people get it before you see it." },
        { text: "Posted in the all-staff group chat", shows: "Posted to all staff", why: "Everyone sees the takings, and any mistake, before you do." },
      ],
    },
    {
      id: "ends",
      label: "When it stops",
      options: [
        { text: "After 8 weeks, then I look at it again", right: true, why: "A date to stop and review it, so it does not run for ever with no one looking." },
        { text: "Never: it runs until someone stops it", why: "In a year no one may remember it is running. Set a date and review it." },
        { text: "When the summaries start to look right", why: "That is not a date anyone will act on. Set one." },
      ],
    },
  ],
  folder: { name: "Takings", files: FOLDER.map((f) => ({ name: fileName(f.week), added: f.added })) },
  columns: ["Shop", "Takings"],
  runs: RUNS,
  why: [
    { text: "Last week's file was not in the folder yet, so it used the week before's.", right: true, why: `${fileName("11 Jan")} was added on Tuesday 19 January, the day after the run. It took the newest file it could find and wrote it up as last week.` },
    { text: "It added up the three shops' takings wrongly.", why: "The sums are right. They are the right sums for the wrong week: check which file it read." },
    { text: "It ran on the wrong day, before the week ended.", why: "It ran at 7:00 on Monday, as set. The file came a day later." },
  ],
  pauseWhy: "A paused schedule does not run until you resume it. Pause it, find out why, change what you told it, then check the next run before you trust it again.",
  fix: [
    { text: "If last week's file is not there, do not write the summary: tell me it is missing.", right: true, why: "Now a missing file stops it, and you hear about it on Monday morning." },
    { text: "Always use the newest takings file in the folder.", why: "That is what it did on 18 January. The newest file was the wrong week." },
    { text: "Take extra care to get every figure right.", why: "It cannot be careful with a file it does not have. Tell it what to do when the file is not there." },
  ],
};

export const FLUENT_MODULE_209: ModuleManifest = {
  n: 209,
  slug: "work-that-runs-on-mondays",
  title: "Work that runs on Mondays",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  /* Invented: a web search finds no bakery of this name. */
  sim: { company: BAKERY, recents: ["Flour order for February", "Market Square rota", "Allergen labels check", "Card machine fees"] },
  practiseLine: "1 weekly job: set it up, check 3 runs, pause it",
  promise: "Set your AI to do a weekly job for you, and know how to check it, keep a person in charge, and pause it.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Work that runs on Mondays.",
      lead: "Some AI tools can run the same job for you on a schedule: a summary every Monday, a list of open jobs every Friday. You set it up once and it runs on its own, whether or not you are there. That is the time it saves, and the risk: a run can go wrong with no one watching.",
      note: "By the end you will have set up a weekly job in {{tool}}, checked three weeks of runs and paused it.",
      cta: "Start with the set-up",
    },
    {
      kind: "cards",
      eyebrow: "Learn · set it up",
      heading: "Decide these before it runs.",
      lead: "A shop's Monday takings, a surgery's weekly list of unbooked follow-ups, a site team's Friday list of open snags: the same decisions apply.",
      cards: [
        { title: "When it runs, and when it stops", tag: "Day, time, end date", tint: "warn", body: "Pick a time after the work has ended and the files are in. Set a date to stop and review it; if your tool has no end date, put one in your calendar." },
        { title: "What it reads", tag: "One place", body: "Point it at one folder or one file. Then you can see which file every figure came from." },
        { title: "What it makes", tag: "Short", body: "Ask for a result you can check in two minutes. If it is long, you will stop checking it." },
        { title: "Who sees it", tag: "You first", tint: "crit", body: "Start with a draft for you. Anything it sends or posts goes out with no one checking it first." },
      ],
      note: "Write these down before you open the tool. It takes a minute.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · while you are away",
      heading: "It runs whether or not you are watching.",
      lead: "That is the point of a schedule. Claude says its scheduled tasks run even when your computer is off. So nobody looks at a run unless you do.",
      cards: [
        { title: "Completed means it ran", tag: "Not that it is right", tint: "warn", body: "A run that read the wrong file still says it completed. The status tells you it finished, nothing more." },
        { title: "A missing file does not stop it", tag: "Unless you say so", tint: "crit", body: "If the file it needs is not there, it may use whatever it finds. Tell it what to do when the file is missing." },
        { title: "Anything it sends, it sends every week", tag: "On repeat", tint: "crit", body: "A mistake that is sent goes to everyone on the list, and again the next week, until someone notices." },
        { title: "What it reads can carry instructions", tag: "No one there", body: "A file can hold a line telling it to do something else. On a schedule, no one is there to see it follow that line." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · check the first runs",
      heading: "Check the first few runs as if you had done them yourself.",
      lead: "Open each of the first three runs. You know the work, so you can see what looks wrong.",
      cards: [
        { title: "Which file did it read?", tag: "Name and date", body: "A run's details say what it read. Check it is the right week's file." },
        { title: "Are the figures new?", tag: "Same as last week?", tint: "warn", body: "Two weeks with exactly the same figures almost never happens. It usually means it read the same file twice." },
        { title: "Do the sums add up?", tag: "Your calculator", body: "Add up the parts yourself, and check the change on the week before." },
        { title: "Then keep checking now and then", tag: "Not every week", body: "Once three runs are right, check one a month, and every time something changes: a new folder, a new file name, a new person." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · a person, and the pause",
      heading: "Keep a person before it is sent, and know how to pause it.",
      lead: "Two habits make a schedule safe to leave running.",
      cards: [
        { title: "A draft for you, first", tag: "Before anyone sees it", tint: "ok", body: "Have it save a draft for you to read and send. ChatGPT says a task that would send a message may stop and wait for your approval." },
        { title: "Find Pause before you need it", tag: "Today", body: "Each tool lists your scheduled jobs in one place, where you can pause them. The next screen shows where. Find yours now, not on the morning it goes wrong." },
        { title: "Pause, fix, check the next run", tag: "When it goes wrong", tint: "warn", body: "Pause it, find out why, change what you told it, then check the next run before you trust it again. Tell anyone who got a wrong report." },
        { title: "Hand it over when you move on", tag: "Someone owns it", body: "A schedule keeps running after you change job. Hand it over, or delete it." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Scheduled jobs in your tool, checked this month.",
      lead: "Where you set one up, where you pause it, and which plans have it. Tap another tool to compare.",
      topics: ["schedule"],
      note: "You may not have this yet: it depends on your plan, and your company can switch it off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "The same short job, from one folder, on a set day, saved as a draft for you. The dull weekly work done the same way each time." },
        { title: "Never trust it with", tint: "crit", body: "Sending to other people with no one checking. Guessing when a file is missing. Running for months with no one looking." },
        { title: "Who signs it off", tint: "I", body: "You. Check the first few runs, read each draft before it goes, and know where Pause is." },
      ],
      note: "Keep this card. Each Monday, ask: did it read this week's file?",
    },
  ],
  tracks: {
    general: {
      practises: [SCHEDULE_RUN],
      prove: [
        { kind: "choose", scenario: "Your weekly summary has said Completed every Monday for a month.", stem: "What does Completed tell you?", options: ["That it ran, not that it is right.", "That someone has checked the figures.", "That it found the file it needed."], answer: 0, why: "A run that read the wrong file still completes. The status tells you it finished, nothing more." },
        { kind: "choose", scenario: "You are setting up a weekly stock report for your team.", stem: "Who should see it at first?", options: ["The whole team, by email, every week.", "The team's group chat, every week.", "You, as a draft to check and send."], answer: 2, why: "A person reads it before anyone else does. Once the first runs are right, you send it on." },
        { kind: "choose", scenario: "This week's report has exactly the same figures as last week's.", stem: "What do you check first?", options: ["Whether the shops really took the same.", "Which file it read, and when it was added.", "Whether the totals add up correctly."], answer: 1, why: "Identical weeks almost never happen. It usually means the new file was not there and it read the old one again." },
        { kind: "choose", scenario: "A scheduled summary has gone wrong two weeks running.", stem: "What do you do first?", options: ["Pause it, then find out why.", "Delete it and set up a new one.", "Leave it and correct next week's."], answer: 0, why: "Pause stops the next run. Then find out why, change what you told it, and check the next run." },
        { kind: "choose", scenario: "You set up a weekly job in January, and your tool has no end date.", stem: "How do you make sure it stops?", options: ["You do not: that is the point of it.", "Wait for someone to say it is wrong.", "Put a review date in your calendar."], answer: 2, why: "Set a date to stop and look at it again. On that date, pause it or keep it on purpose." },
      ],
    },
  },
};
