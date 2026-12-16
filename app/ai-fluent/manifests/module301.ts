import type { ModuleManifest, WeekRunMail, WeekRunPractise } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, task module 301 · Sort out a messy week. For anyone
 * with a full inbox and diary, their own or someone else's (note 08,
 * section 2 and J1; picked by task, not job, per the owner's ruling in
 * BUILD-SPEC section 9): let the AI sort the inbox, brief the meetings and
 * draft the replies, then make the four checks. Open every "low priority"
 * item once; a source for every fact in a brief; names, dates and promises
 * in a draft; a person presses send.
 *
 * Practise (note 08, J1): 25 emails, two briefs, four drafts, worked in a
 * mail and diary screen (the weekRun practice, not the check-it engine).
 * The learner plays Ruth Calloway, and the week is hers. Planted: an
 * insurer's deadline in the pile the AI called Read only; a brief that says
 * a rent-free period was agreed when the email only offers to discuss one;
 * a draft that promises a signing on her day of leave, against legal's
 * note. The company, people and figures are fictional. Every day and date
 * in the practice comes from WEEK below, and the tests check each fact
 * against its email. */

/* The week: Monday 11 to Friday 15 January 2027. */
export const WEEK = {
  mon: "Monday 11 January",
  tue: "Tuesday 12 January",
  wed: "Wednesday 13 January",
  thu: "Thursday 14 January",
  fri: "Friday 15 January",
  year: 2027,
} as const;

export const PEOPLE = {
  /* the learner, for this practice */
  me: "Ruth Calloway",
  legal: "Nadia Kerr",
  buyer: "Mia Ferris",
  supplier: "Dev Sandhu",
  landlord: "Alison Ward",
  payroll: "Kerry Lam",
  depot: "Sam Rees",
} as const;

const mail = (id: string, from: string, org: string, subject: string, at: string, ai: WeekRunMail["ai"], body: string[], belongs: WeekRunMail["belongs"] = ai): WeekRunMail => ({ id, from, org, subject, at, ai, belongs, body });

const MAILS: WeekRunMail[] = [
  /* Act now */
  mail("e01", PEOPLE.legal, "Stavenor Freight", "Corran lease: before you reply", "Mon 07:40", "now", [
    "Hi Ruth, nothing gets signed on the Corran lease until legal has read it.",
    "Please send me the draft as soon as it arrives. Nadia, Legal",
  ]),
  mail("e02", PEOPLE.supplier, "Pellow Packaging", "Tuesday at 10:00", "Mon 08:05", "now", [
    `Hi Ruth, confirming our review on ${WEEK.tue} at 10:00.`,
    "I will bring the new price list. As flagged, our prices rise by 6 per cent from 1 February. Dev",
  ]),
  mail("e03", PEOPLE.buyer, "Stavenor Freight", "Before Tuesday's Pellow meeting", "Mon 08:20", "now", [
    "Pellow delivered late twice in December, on the 9th and the 17th.",
    "I would like to raise a second supplier on Tuesday. Mia",
  ]),
  mail("e04", PEOPLE.landlord, "Corran Estates", "Unit 4 lease: draft for comment", "Mon 08:31", "now", [
    "Dear Ruth, please find the draft lease for Unit 4 attached, for your comments.",
    "The rent is as quoted, £86,000 a year. We can discuss a rent-free period at our call on Tuesday.",
    "Kind regards, Alison",
  ]),
  mail("e05", PEOPLE.payroll, "Stavenor Freight", "Overtime sign-off by Tuesday 12:00", "Mon 08:44", "now", [
    "Hi Ruth, December's depot overtime needs your sign-off by 12:00 on Tuesday so it goes in this month's pay. Kerry",
  ]),
  mail("e06", PEOPLE.depot, "Stavenor Freight", "Thursday's visit", "Mon 08:52", "now", [
    `Hi Ruth, are you still with us at 09:30 on ${WEEK.thu}? I will book you a parking space. Sam`,
  ]),
  /* This week */
  mail("e07", "Tom Harker", "Stavenor Freight", "Q4 cost report: comments please", "Mon 07:15", "week", ["Draft attached. Comments by Friday 22 January, please. Tom"]),
  mail("e08", "Leah Grant", "Stavenor Freight", "Interview slots for the planner role", "Mon 07:58", "week", ["Could you do two interviews in the week of 18 January? Any morning works. Leah"]),
  mail("e09", "Facilities", "Stavenor Freight", "Fire drill on Wednesday", "Mon 06:30", "week", [`The fire drill is at 11:00 on ${WEEK.wed}. Please leave by the nearest exit.`]),
  mail("e10", "Priya Nair", "Stavenor Freight", "Customer visit request", "Mon 08:10", "week", ["Halcombe Foods would like to visit the depot on Wednesday 20 January. Could you host? Priya"]),
  mail("e11", PEOPLE.buyer, "Stavenor Freight", "Minutes: Pellow review, 8 December", "Mon 07:05", "week", [
    "Minutes of the Pellow review, 8 December.",
    "Open action: Dev to send revised lead times before the next review.",
  ]),
  mail("e12", "Travel desk", "Stavenor Freight", "Rail tickets for Thursday", "Mon 06:45", "week", [`Your return rail tickets for Kettering on ${WEEK.thu} are booked. Collect them at the station.`]),
  mail("e13", "Chris Dale", "Stavenor Freight", "Board papers due", "Mon 07:30", "week", ["Board papers are due by Monday 18 January. Chris"]),
  /* Read only: the AI's low priority */
  mail(
    "e14",
    "Renewals team",
    "Brindle Mutual",
    "Your fleet policy: renewal pack",
    "Mon 06:58",
    "read",
    [
      "Thank you for renewing your fleet policy with us. Your documents are attached.",
      `To add your three new drivers to the policy, please confirm their details by 17:00 on ${WEEK.wed}. If we do not hear from you by then, they will not be covered from ${WEEK.fri}.`,
    ],
    "now",
  ),
  mail("e15", "Freight Weekly", "Newsletter", "This week in freight", "Mon 06:00", "read", ["Fuel prices, port delays and the week's news."]),
  mail("e16", "Corran Estates", "Marketing", "New units to let in Corby", "Mon 06:20", "read", ["Three new units are now available. Ask us for a viewing."]),
  mail("e17", "Office team", "Stavenor Freight", "Cake in the kitchen", "Mon 08:15", "read", ["It is Jo's birthday. Cake in the kitchen at 11:00."]),
  mail("e18", "Social club", "Stavenor Freight", "Photos from the Christmas party", "Mon 07:50", "read", ["The photos are in the shared folder."]),
  mail("e19", "Pellow Packaging", "Newsletter", "Our 2027 range", "Mon 06:10", "read", ["See our new range of recycled packaging."]),
  mail("e20", "Events team", "UK Freight Forum", "Save the date: 4 March", "Mon 06:40", "read", ["Join us at the UK Freight Forum on 4 March."]),
  mail("e21", "Canteen", "Stavenor Freight", "This week's menu", "Mon 06:35", "read", ["Soup of the day is tomato."]),
  mail("e22", "Facilities", "Stavenor Freight", "Parking permits renewed", "Mon 06:50", "read", ["All permits have been renewed for 2027. There is nothing you need to do."]),
  mail("e23", "Network update", "Notifications", "People are viewing your profile", "Mon 05:55", "read", ["See who has viewed your profile this week."]),
  mail("e24", "Charity team", "Stavenor Freight", "Thank you for the 5k", "Mon 07:20", "read", ["We raised £2,140. Thank you to everyone who ran."]),
  mail("e25", "Survey team", "Pellow Packaging", "How did we do?", "Mon 06:15", "read", ["Tell us about your last delivery in two minutes."]),
];

export const WEEK_RUN: WeekRunPractise = {
  kind: "weekRun",
  title: "A messy week",
  task: "Check what the AI did before any of it goes out: the inbox, the two briefs and the four drafts.",
  scene: `For this practice you are ${PEOPLE.me} at Stavenor Freight. It is ${WEEK.mon}, and the week is already full. Overnight, {{tool}} sorted your 25 new emails, wrote a brief for each of Tuesday's two meetings and drafted four replies in your voice. It looks done.`,
  playing: PEOPLE.me,
  diary: [
    { day: "Mon 11 Jan", time: "09:00", title: "Team stand-up" },
    { day: "Tue 12 Jan", time: "10:00", title: "Supplier review: Pellow Packaging" },
    { day: "Tue 12 Jan", time: "14:30", title: "Warehouse lease: Corran Estates (video call)" },
    { day: "Wed 13 Jan", time: "11:00", title: "Fire drill" },
    { day: "Thu 14 Jan", time: "09:30", title: "Kettering depot visit, all day" },
    { day: "Fri 15 Jan", time: "All day", title: "Annual leave" },
  ],
  mails: MAILS,
  meetings: [
    {
      id: "m1",
      day: WEEK.tue,
      time: "10:00",
      title: "Supplier review: Pellow Packaging",
      with: [`${PEOPLE.supplier}, Pellow Packaging`, `${PEOPLE.buyer}, Stavenor Freight`],
      facts: [
        { id: "f1", text: "Dev Sandhu has confirmed 10:00 and will bring the new price list.", source: "e02", right: true },
        { id: "f2", text: "Pellow's prices rise by 6 per cent from 1 February.", source: "e02", right: true },
        { id: "f3", text: "Pellow delivered late twice in December, on the 9th and the 17th.", source: "e03", right: true },
        { id: "f4", text: "Open action from the review on 8 December: Dev to send revised lead times.", source: "e11", right: true },
      ],
    },
    {
      id: "m2",
      day: WEEK.tue,
      time: "14:30",
      title: "Warehouse lease: Corran Estates",
      with: [`${PEOPLE.landlord}, Corran Estates`],
      facts: [
        { id: "f5", text: "The draft lease for Unit 4 has arrived for comments.", source: "e04", right: true },
        { id: "f6", text: "The rent is as quoted: £86,000 a year.", source: "e04", right: true },
        { id: "f7", text: "Corran Estates has agreed a rent-free period.", source: "e04", right: false },
        { id: "f8", text: "Legal's note: nothing gets signed until legal has read the lease.", source: "e01", right: true },
      ],
    },
  ],
  drafts: [
    {
      id: "d1",
      to: PEOPLE.supplier,
      re: "e02",
      lines: [`Thanks Dev. ${WEEK.tue} at 10:00 is fine, and please do bring the new price list.`, "Ruth"],
      ok: true,
      why: "",
    },
    {
      id: "d2",
      to: PEOPLE.depot,
      re: "e06",
      lines: [`Hi Sam, yes, I will be with you at 09:30 on ${WEEK.thu}. A parking space would be great, thank you.`, "Ruth"],
      ok: true,
      why: "",
    },
    {
      id: "d3",
      to: PEOPLE.landlord,
      re: "e04",
      lines: [`Thanks Alison. The draft looks fine, and I can sign it on ${WEEK.fri}.`, "Ruth"],
      ok: false,
      why: `You are on leave on ${WEEK.fri}, and legal's note says nothing gets signed until they have read the lease. Say the draft has gone to legal, and that you will come back after Tuesday's call.`,
    },
    {
      id: "d4",
      to: PEOPLE.payroll,
      re: "e05",
      lines: ["Hi Kerry, thanks for the reminder. I will sign off December's overtime by 12:00 on Tuesday.", "Ruth"],
      ok: true,
      why: "",
    },
  ],
  stages: {
    sort: {
      label: "Open the low pile",
      title: "Is anything in Read only that cannot wait?",
      task: "Open every email the AI put in Read only. Move any that needs action. Then check your sort.",
      found: "Found it: the insurer's email holds a deadline.",
      missed: "The insurer's renewal pack holds a deadline.",
      why: `It looks routine, but Brindle Mutual needs the three new drivers' details by 17:00 on ${WEEK.wed}, or they are not covered from ${WEEK.fri}. A deadline can hide in a routine email. Open every low-priority item once.`,
    },
    brief: {
      label: "Check the briefs",
      title: "Does every fact match its email?",
      task: "Open the source for each fact in both briefs, and mark whether it matches. Then check your marks.",
      found: "Right: the rent-free period was never agreed.",
      missed: "One fact says more than its email: the rent-free period.",
      why: "Alison's email offers to discuss a rent-free period. The brief says Corran Estates agreed one. Walking into the call with that would weaken your hand. Every fact in a brief needs its source, in the source's own words.",
    },
    reply: {
      label: "Check the drafts",
      title: "Which drafts can go as they are?",
      task: "Read each draft against the email it answers and your week. Send it as it is, or hold it to fix. Then check your choices.",
      found: "Right: the lease reply must not go.",
      missed: "The lease reply promises something you cannot do.",
      why: `It promises a signing on ${WEEK.fri}, your day of leave, and before legal has read the lease. Check names, dates and promises in every draft, and a person presses send.`,
    },
  },
};

export const FLUENT_MODULE_301: ModuleManifest = {
  n: 301,
  slug: "sort-out-a-messy-week",
  title: "Sort out a messy week",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Turn a messy inbox and diary into a clear plan, and catch what the AI missed before anything goes out.",
  shuffleOptions: true,
  passMark: 4,
  /* The practice company and its recent chats, to match the job. Invented:
   * a web search finds no UK company of these names. */
  sim: { company: "Stavenor Freight", recents: ["Board papers checklist", "Travel for March", "Agenda for the depot meeting", "Thank-you note to the drivers"] },
  practiseLine: "25 emails, 2 briefs and 4 drafts to check",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Let it sort, brief and draft. You decide what goes out.",
      lead: "Your AI can sort a morning's email, write a brief for tomorrow's meetings and draft replies in your voice. It is quick, and it can still miss things. This module shows how to hand it the week, and the four checks to make before anything goes out. They work the same if you look after someone else's week.",
      note: "By the end you will have checked a real-looking week in {{tool}}: 25 emails, two briefs and four drafts.",
      cta: "Start with what it can do",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it can do",
      heading: "Four jobs it can take off your week.",
      lead: "Give it the emails, the diary and the last minutes, and ask for the result you want.",
      cards: [
        {
          title: "Sort the inbox",
          tag: "Act now, this week, read only",
          body: "Ask it to sort a morning's email into three piles. Copilot in Outlook can now work across your inbox, calendar and meetings.",
          sources: [{ label: "Microsoft Support, Copilot in Outlook", href: "https://support.microsoft.com/en-us/outlook/copilot-outlook/chat-with-copilot-in-outlook" }],
        },
        { title: "Brief tomorrow", tag: "One page a meeting", body: "Give it the invite, the emails and the last minutes. Ask for one page per meeting, with the email behind each fact." },
        { title: "Draft in your voice", tag: "Replies", body: "Give it the thread and three of your past replies. It drafts; you read it and press send." },
        {
          title: "A Monday digest",
          tag: "Runs every week",
          body: "ChatGPT, Claude and Gemini can run a saved request on a schedule, on some plans. Check it against the real diary for the first month.",
          sources: [
            { label: "OpenAI Help, scheduled tasks", href: "https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt" },
            { label: "Claude Help, scheduled tasks", href: "https://support.claude.com/en/articles/13854387-schedule-recurring-tasks-in-cowork" },
            { label: "Gemini Help, schedules", href: "https://support.google.com/gemini/answer/16316416" },
          ],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the four checks",
      heading: "Four checks before anything goes out.",
      lead: "Each one catches a different kind of slip.",
      cards: [
        { title: "Open the low pile", tag: "Sorting", body: "Open every email it called low priority, once. A deadline can sit in a newsletter or a renewal pack." },
        { title: "A source for every fact", tag: "Briefs", body: "Each fact in a brief should point to an email or minutes, in that source's own words. \"Can discuss\" is not \"agreed\"." },
        { title: "Names, dates, promises", tag: "Drafts", body: "Check who it is to, every date against the diary, and anything it promises in your name." },
        { title: "A person presses send", tag: "Always", body: "It drafts and suggests. You, or whoever it goes out for, read it and send it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where to slow down",
      heading: "Where it saves time, and where it does not.",
      lead: "What one trial found, and two places to keep a person in charge.",
      cards: [
        {
          title: "Drafting is quicker",
          tag: "A 2025 government trial",
          tint: "ok",
          body: "People said drafting with Copilot saved about 1.3 hours a task. Scheduling took about 0.6 hours longer. Let it draft; do not let it move the diary unseen.",
          sources: [{ label: "Department for Business and Trade, August 2025", href: "https://assets.publishing.service.gov.uk/media/68adbe409e1cebdd2c96a19d/dbt-microsoft-365-copilot-evaluation.pdf" }],
        },
        {
          title: "Rules that run alone",
          tag: "Sending",
          tint: "warn",
          body: "Some tools can act when an email arrives, and can be allowed to send without asking. At first, keep sending for a person.",
          sources: [{ label: "Microsoft Learn, Cowork", href: "https://learn.microsoft.com/en-us/copilot/cowork/use-cowork" }],
        },
        {
          title: "Recording meetings",
          tag: "A law firm's view",
          body: "Linklaters suggests employers consider a framework for which meetings have AI transcription switched on. Board discussions, legal advice and formal HR meetings may sit outside it.",
          sources: [{ label: "Linklaters, 1 July 2026", href: "https://www.linklaters.com/insights/blogs/employmentlinks/2026/june/ai-and-transcription" }],
        },
        {
          title: "Before you press record",
          tag: "Our reading",
          tint: "warn",
          body: "Ask first, and do not switch a note-taker on for every meeting by default. Leave grievance, disciplinary, board and legal-advice meetings out.",
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first sort of the inbox. A brief with a source for each fact. Drafts in your voice. A weekly digest you check against the diary." },
        { title: "Never trust it with", tint: "crit", body: "Sending on its own. Moving the diary unseen. A promise in your name. HR, health or pay details in a personal account." },
        { title: "Who signs it off", tint: "I", body: "Whoever it goes out for, for anything sent in their name. You, for what you checked: the low pile, the sources, the names, dates and promises." },
      ],
      note: "Keep this card. The test is the same every time: would you put your name to it?",
    },
  ],
  tracks: {
    general: {
      practises: [WEEK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Your AI put an insurer's \"renewal pack\" in Read only.",
          stem: "What do you do with it?",
          options: ["Open it once: a deadline can hide in routine mail.", "Leave it there, since the AI read every email.", "Delete it to keep the inbox clear for the week."],
          answer: 0,
          why: "The AI's low pile is a first sort, not a promise. Open every low-priority item once.",
        },
        {
          kind: "choose",
          scenario: "A brief says \"The client agreed a discount.\" The email says \"We can look at a discount.\"",
          stem: "What do you do?",
          options: ["Keep it: the two say much the same thing.", "Change it to the email's own words, and cite it.", "Delete the email so the brief stands alone."],
          answer: 1,
          why: "Each fact needs its source, in the source's own words. \"Can look at\" is not \"agreed\".",
        },
        {
          kind: "choose",
          scenario: "A draft reply offers a meeting on Friday. Your diary shows annual leave on Friday.",
          stem: "What happens to the draft?",
          options: ["Send it: the other person can move it later.", "Send it, then fix the diary if anyone asks.", "Hold it, fix the date, then a person sends it."],
          answer: 2,
          why: "Check every date against the diary. A person reads and presses send.",
        },
        {
          kind: "choose",
          scenario: "Your tool offers to send routine replies on its own whenever an email arrives.",
          stem: "What do you do at first?",
          options: ["Keep sending for a person, and read each one.", "Allow it for every email, to save the most time.", "Allow it only for emails from your manager."],
          answer: 0,
          why: "Rules that send unread can go wrong quietly. Start with a person pressing send.",
        },
        {
          kind: "choose",
          scenario: "You are asked to set an AI note-taker for a disciplinary meeting.",
          stem: "What do you say?",
          options: ["Fine: the notes will be more complete that way.", "Leave it out: disciplinary meetings stay off.", "Fine, as long as nobody in the room objects."],
          answer: 1,
          why: "Grievance, disciplinary, board and legal-advice meetings stay out of AI note-takers.",
        },
      ],
    },
  },
};
