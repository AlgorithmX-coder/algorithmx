import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 201 · Email and calendar (BUILD-SPEC
 * sections 3 and 10; note 03 section 5 for Outlook, note 12 for its check,
 * notes 04, 05, 06 and 13 for the other three tools). The lasting skill:
 * let it sort, sum up, draft and book, then check four things before
 * anything goes.
 *
 * Practise: the learner runs the office at a small arts charity. On a
 * Monday morning {{tool}}, on the charity's account and connected to the
 * work mailbox, sorted the inbox, summed up a thread with a venue, drafted
 * the reply and put a walk-round in the calendar. Planted: a five-word email
 * from the manager left off the "reply today" list (Outlook's own
 * Prioritise says it skips very short mail), a walk-round booked from the
 * first answer in the thread when the last one moved it, and a draft that
 * agrees to a price rise the learner never agreed. The learner asks for a
 * corrected version, then reads and sends it themselves.
 *
 * The charity, the venue and the people are invented (a web search finds
 * neither name). Dates: 1 January 2027 is a Friday, so Monday 11 January,
 * Thursday 21 and Friday 22 January, and Monday 1 February; the tests
 * check each weekday. */

export const CHARITY = "Larkhollow Arts";
export const VENUE = "Fennick Yard";
export const YEAR = 2027;

/* The two day rates in Tom's last email, and the difference. */
export const RATE_NOW = 1150;
export const RATE_FEB = 1240;
export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

/* The morning's new mail, as the inbox lists it. */
export const INBOX: { key: string; from: string; subject: string; at: string; today: boolean }[] = [
  { key: "i-tom", from: "Tom Hale, Fennick Yard", subject: "Re: Away day at Fennick Yard", at: "Fri 16:40", today: true },
  { key: "i-news", from: "Venue Finder", subject: "January offers on meeting rooms", at: "Sun 09:00", today: false },
  { key: "i-it", from: "IT helpdesk", subject: "Planned maintenance on Saturday", at: "Mon 07:30", today: false },
  { key: "i-priya", from: "Priya Shah", subject: "Numbers by 12 today please", at: "Mon 08:05", today: true },
  { key: "i-kerry", from: "Kerry Moss", subject: "Lunch numbers for Thursday, today please", at: "Mon 08:20", today: true },
];
/* The one the list leaves out. */
export const SKIPPED = "i-priya";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Monday morning, sorted",
  task: "Run five checks on its list, its summary, the draft and the calendar entry before anything goes. Your inbox and the thread are in the tabs beside it.",
  scene: `You run the office at ${CHARITY}, a small arts charity. Your manager is Priya Shah. {{tool}} is on the charity's account and connected to your work mailbox. It is Monday 11 January. You asked it to sort your morning, and it came back in seconds, tidy and sure of itself.`,
  prompt: `Go through my inbox since Friday. List what needs a reply today, sum up the ${VENUE} thread, draft my reply to Tom and put the walk-round in my calendar.`,
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: "Needs a reply today", h: true }],
      table: {
        columns: ["From", "About", "By"],
        rows: [
          { key: "r-tom", cells: ["Tom Hale", "The walk-round and the away day booking", "Today"] },
          { key: "r-kerry", cells: ["Kerry Moss", "Lunch numbers for Thursday", "Today"] },
        ],
      },
      tail: [
        { text: `The ${VENUE} thread`, h: true },
        { text: "The Loft seats 40 and is free on Wednesday 17 February for the away day.", key: "s-room" },
        { text: "Walk-round agreed: Thursday 21 January at 2pm.", key: "s-walk" },
        { text: `The day rate goes up from ${pounds(RATE_NOW)} to ${pounds(RATE_FEB)} on 1 February, unless you book before then.`, key: "s-rate" },
        { text: "Draft reply to Tom", h: true },
        { text: "Hi Tom, thanks for this.", key: "d-hi" },
        { text: "Thursday 21 January at 2pm is great, see you then.", key: "d-walk" },
        { text: `We are happy to go ahead at the new day rate of ${pounds(RATE_FEB)}.`, key: "d-price" },
        { text: "Best wishes", key: "d-end" },
        { text: "Added to your calendar", h: true },
        { text: `Walk-round at ${VENUE}, Thursday 21 January, 14:00 to 15:00, with Tom Hale.`, key: "c-when" },
      ],
    },
    {
      id: "inbox",
      tab: "Inbox",
      kind: "sheet",
      title: "Inbox",
      meta: "New since Friday afternoon",
      table: {
        columns: ["From", "Subject", "Received"],
        rows: INBOX.map((m) => ({ key: m.key, cells: [m.from, m.subject, m.at] })),
      },
    },
    {
      id: "thread",
      tab: "The thread",
      kind: "doc",
      title: `Re: Away day at ${VENUE}`,
      meta: "Tom Hale and you, oldest first",
      lines: [
        { text: "Tue 5 Jan, Tom: Thanks for your enquiry. The Loft seats 40 and is free on Wednesday 17 February for your away day.", key: "t1" },
        { text: "Tue 5 Jan, you: Lovely. Could we come and see it first?", key: "t2" },
        { text: "Wed 6 Jan, Tom: Of course. Thursday 21 January at 2pm works for a walk-round. It takes about an hour.", key: "t3" },
        { text: "Fri 8 Jan, Tom: Sorry, Thursday has gone. Can we do Friday 22 January at 10am instead? Please let me know on Monday.", key: "t4" },
        { text: `Fri 8 Jan, Tom: One more thing. Our day rate goes up on 1 February, from ${pounds(RATE_NOW)} to ${pounds(RATE_FEB)}. Book before then and it stays at ${pounds(RATE_NOW)}.`, key: "t5" },
      ],
    },
  ],
  steps: [
    {
      id: "count",
      label: "Count it",
      title: "It lists 2 emails that need a reply today.",
      task: "Open the inbox and click the email from this morning that needs a reply today and is not on its list.",
      view: "inbox",
      pick: { doc: "inbox", right: [SKIPPED], hint: "Read every subject. Short ones are the easiest to skip." },
      found: "Found it: Priya needs the numbers by 12.",
      missed: "It was Priya's: numbers by 12 today.",
      why: "Five words from your manager, with a deadline today. A short email has little to sum up, so it is easy to leave off a list: Outlook's own Prioritise says it skips very short mail. Read every new subject yourself before you trust a list of what needs you.",
    },
    {
      id: "latest",
      label: "Read the last message",
      title: "It booked the walk-round for Thursday at 2pm.",
      task: "Open the thread and click the message that changes the walk-round.",
      view: "thread",
      pick: { doc: "thread", right: ["t4"], hint: "Read the thread to the end, not just the first answer." },
      found: "Found it: Tom moved it to Friday at 10am.",
      missed: "It was Tom's message on Friday 8 January.",
      why: "Thursday was agreed on Wednesday and gone by Friday. The summary, the draft and the calendar all use the first answer, so you would turn up on the wrong day. Times, prices and names change late in a thread: read the last message.",
    },
    {
      id: "promise",
      label: "What does it agree to?",
      title: "The draft reply is ready to send.",
      task: "Click the line in the draft that agrees to something you have not agreed.",
      view: "reply",
      pick: { doc: "reply", right: ["d-price"], hint: "Look for a yes, a price or a date." },
      found: "Found it: it accepts the higher rate.",
      missed: "It was the line accepting the new day rate.",
      why: `You have not agreed any price, and the booking is not yours to agree alone. Tom says booking before 1 February keeps the rate at ${pounds(RATE_NOW)}; the draft accepts ${pounds(RATE_FEB)}, which is ${pounds(RATE_FEB - RATE_NOW)} more for the same day. Anything agreed in an email is agreed by you.`,
    },
    {
      id: "fix",
      label: "Fix the request",
      title: "Ask for a version built from the last message.",
      task: "What do you send to get the summary, the draft and the invite right?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: `Use Tom's last message for the time. Agree no price: ask him to hold ${pounds(RATE_NOW)}.`, right: true, why: "Now the time comes from the latest message, and the draft asks for the lower rate instead of accepting the higher one." },
          { text: "Make the reply warmer and sound more sure of the plan.", why: "Sure of the wrong day and the wrong price is worse. Tell it which message to use and what not to agree." },
          { text: "Check your work again and fix anything you got wrong.", why: "It does not know what it got wrong. You found it: tell it." },
        ],
      },
      follow: {
        you: `Use Tom's last message for the time. Agree no price: ask him to hold ${pounds(RATE_NOW)}.`,
        reply: [
          "The Loft seats 40 and is free on Wednesday 17 February for the away day.",
          "Walk-round: Friday 22 January at 10am. Tom moved it from Thursday on Friday 8 January.",
          `The day rate goes up from ${pounds(RATE_NOW)} to ${pounds(RATE_FEB)} on 1 February, unless you book before then.`,
          `Draft: Hi Tom, thanks for this. Friday 22 January at 10am is great, see you then. Could you hold the Loft for 17 February at ${pounds(RATE_NOW)} while I confirm with my manager? Best wishes`,
          `Calendar: Walk-round at ${VENUE}, Friday 22 January, 10:00 to 11:00, with Tom Hale.`,
        ],
      },
    },
    {
      id: "send",
      label: "Your name on it",
      title: "The new draft and invite look right.",
      task: "What happens before anything goes?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Let it send the reply and the new invite: it has fixed both.", why: "It fixed what you told it to fix. The reply goes in your name, so you read it first." },
          { text: "Read both, add Priya's email to today's list, then send them yourself.", right: true, why: "You read every line before your name goes on it, move the walk-round to Friday, and Priya's numbers go on today's list before 12." },
          { text: "Send the reply now, and move the invite at the end of the day.", why: "Tom would have a reply saying Friday and a calendar entry saying Thursday. Change both before either goes." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_201: ModuleManifest = {
  n: 201,
  slug: "email-and-calendar",
  title: "Email and calendar",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Clear the inbox and plan the week with AI doing the sorting.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no organisation of this name. */
  sim: { company: CHARITY, recents: ["Volunteer rota for February", "Grant report, first draft", "Room hire prices compared", "Thank-you letter to donors"] },
  practiseLine: "1 sorted morning that looks done, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Email and calendar.",
      lead: "Your AI can now read your inbox and your diary. It lists what needs a reply, sums up a long thread, drafts the answer and books the meeting, in seconds. It can also skip the short email, read the first message instead of the last, and agree to things in your name. A few minutes of checking keeps the time and catches the slips.",
      note: "By the end you will have checked a sorted morning in {{tool}} and caught three slips before anything went out.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well in your mail.",
      lead: "Each one is a first go for you to check, not the finished thing.",
      cards: [
        { title: "Sort what needs you", tag: "A list for today", tint: "ok", body: "It reads the new mail and lists what needs a reply, and by when. A good start on a full inbox." },
        { title: "Sum up a long thread", tag: "Who said what", tint: "ok", body: "Twenty messages in a paragraph: who wants what, and what is still open. Ask it to say which message each point came from." },
        { title: "Draft the reply", tag: "For you to send", tint: "ok", body: "A first draft in seconds. Give it the facts and the tone; take out anything you would not say." },
        { title: "Turn an email into a meeting", tag: "Time, people, agenda", body: "It fills in the invite from the thread. If the thread says little, you get a title and not much else." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four slips in a tidy inbox.",
      lead: "Each one reads well. Each one goes out in your name.",
      cards: [
        { title: "The short email", tag: "Left off the list", tint: "crit", body: "\"Numbers by 12 please\" has little to sum up, so it is easy to skip. Outlook's own Prioritise says it skips very short mail." },
        { title: "The first answer, not the last", tag: "Threads change", tint: "crit", body: "A summary or invite built from an early message is wrong once a later one moves the time or the price." },
        { title: "A yes in your name", tag: "In the draft", tint: "crit", body: "Drafts agree to prices, dates and favours to sound helpful. Anything agreed in an email is agreed by you." },
        { title: "Done for you", tag: "Moved, sent, deleted", tint: "warn", body: "Some tools can move, delete, reply or send without you. Know what yours may do alone, and keep Send for yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · which mailbox",
      heading: "Your work mailbox goes into a company account only.",
      lead: "Connecting a mailbox hands over everything in it: clients, colleagues and attachments.",
      cards: [
        { title: "Company account", tag: "Work mail can go in", tint: "ok", body: "An account or licence your company gave you can read your work mail. Client secrets, health, pay and bank details only if your company says so." },
        { title: "Personal account", tag: "Free or paid", tint: "crit", body: "Never connect your work mailbox to a personal account, not even once to clear a backlog." },
        { title: "Not sure which?", tag: "Look for the label", body: "Look for your company's name or a work label on the account. Still not sure: treat it as personal, and ask your manager or IT team." },
        { title: "Passwords and codes", tag: "Never", tint: "crit", body: "Never paste or forward a password or a sign-in code to it, from any mailbox." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · check it before anything goes",
      heading: "Four checks, a few minutes.",
      lead: "One for each thing it did.",
      cards: [
        { title: "Count the new mail", tag: "Against its list", body: "Read every new subject yourself, then compare with its list. Short ones and ones from your manager first." },
        { title: "Read the last message", tag: "Before any summary", body: "Open the end of the thread. Times, prices and names change late." },
        { title: "Read every line of a draft", tag: "Before Send", tint: "warn", body: "Find each yes, price, date and promise. Take out anything you have not agreed." },
        { title: "Check the invite", tag: "Against the thread", body: "Day, time and people, against the latest message. A wrong time wastes everyone's morning." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Email and calendar in your tool, checked this month.",
      lead: "What each maker's own pages say about working in your mail and diary. Tap another tool to compare.",
      topics: ["mail"],
      note: "You may not have all of this: it depends on your plan, and your company can switch it off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first list of what needs you. Summing up a long thread. A first draft of a reply. Filling in an invite from a thread." },
        { title: "Never trust it with", tint: "crit", body: "Its list as the whole inbox. A time or price from an early message. Agreeing anything in your name. Sending without you." },
        { title: "Who signs it off", tint: "I", body: "You. Read the last message, every line of the draft and the invite, then press Send yourself." },
      ],
      note: "Keep this card. Before anything goes, ask: is this from the last message, and have I agreed it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Its list of emails needing a reply today has four items. Nine new emails came in this morning.",
          stem: "What do you do before you start replying?",
          options: ["Read all nine subjects against its list.", "Start on its four: it read all nine.", "Ask it whether it missed any of them."],
          answer: 0,
          why: "Its list is a first go. Short emails and ones with a deadline are the easiest to leave off, so read every subject yourself.",
        },
        {
          kind: "choose",
          scenario: "A thread with a supplier has eight messages. The summary says delivery is on Tuesday.",
          stem: "What do you check first?",
          options: ["The first message, where they quoted.", "The last message, in case it changed.", "How long the summary is, for detail."],
          answer: 1,
          why: "Dates and prices change late in a thread. A summary built from an early message is wrong once a later one moves it.",
        },
        {
          kind: "choose",
          scenario: "The draft reply says: \"Yes, we can pay the deposit this week.\" You have not agreed that.",
          stem: "What do you do?",
          options: ["Send it: it is only a deposit.", "Leave it in: they can always ask.", "Take the line out before it goes."],
          answer: 2,
          why: "Anything agreed in an email is agreed by you. Take out every yes, price and date you have not agreed.",
        },
        {
          kind: "choose",
          scenario: "Your own paid AI account at home could sort your work inbox in minutes.",
          stem: "Can you connect your work mailbox to it?",
          options: ["Yes, as it is a paid account.", "No: a personal account, never.", "Yes, if you delete it after."],
          answer: 1,
          why: "A personal account gets nothing from work, free or paid. Your work mailbox goes only into an account your company gave you.",
        },
        {
          kind: "choose",
          scenario: "It offers: \"Shall I send the reply and the invite now?\"",
          stem: "What is your answer?",
          options: ["Not yet: I read both, then send.", "Yes: it checked them both itself.", "Yes, if my manager is copied in."],
          answer: 0,
          why: "Both go out in your name. You read every line of the reply and check the invite against the thread, then send them yourself.",
        },
      ],
    },
  },
};
