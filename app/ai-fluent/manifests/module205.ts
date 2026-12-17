import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 205 · Meetings (BUILD-SPEC sections 3
 * and 10). The lasting skill: decide whether the note-taker should be on
 * at all, say so before it starts, stop it when the meeting ends, and
 * check the notes against what was said before anyone acts on them.
 *
 * Practise: the learner chairs the weekly team meeting at a small
 * removals company. Everyone agreed at the start that {{tool}}, on the
 * company's account, could take notes. Planted in its recap: an action
 * against the wrong name, a suggestion written up as agreed, and a
 * private health remark made after the meeting ended, while it was still
 * listening. The learner asks for a corrected recap, then reads it and
 * shares it themselves.
 *
 * The permission advice follows research note 14: no regulator has given
 * note-taker guidance we could find, so the cards give our advice and cite
 * one government department's policy for its own staff as an example,
 * never as a law. Dates: Tuesday 12 January 2027; Thursday is the 14th,
 * Friday the 15th, Monday the 18th.
 *
 * The company is invented (a web search finds no company of this name).
 * The tests check each line of the recap against the transcript. */

export const COMPANY = "Brindlecote Removals";
export const MEETING_DAY = "2027-01-12";
export const RISE = 5;

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Notes from the Tuesday team meeting",
  task: "Run five checks on the notes before they go to the team. The transcript is in the tab beside them.",
  scene: `You run the office at ${COMPANY}, a small removals company, and chair the weekly team meeting. {{tool}} is on your company's account, and your company allows meeting notes in it. At the start you asked if {{tool}} could take notes, and everyone agreed. Jo runs the office with you, Sam leads the crews and Mel does the accounts.`,
  prompt: "Write up today's team meeting: what we decided and who does what next.",
  docs: [
    {
      id: "reply",
      tab: "The notes",
      kind: "reply",
      title: "The notes",
      lines: [
        { text: "Team meeting, Tuesday 12 January 2027", h: true },
        { text: "Van 3's MOT is booked for Monday 18 January.", key: "r-mot" },
        { text: "Sam will ring the yard landlord on Thursday about the new lease.", key: "r-landlord" },
        { text: `Agreed: the hourly rate goes up by £${RISE} from February.`, key: "r-price" },
        { text: "Sam will send the weekend rota by Friday.", key: "r-rota" },
        { text: "Jo has a back operation next month, so the office may need cover.", key: "r-health" },
      ],
    },
    {
      id: "transcript",
      tab: "Transcript",
      kind: "doc",
      title: "Transcript",
      meta: "Tuesday 12 January 2027, 10:00 to 10:13",
      lines: [
        { text: "10:00 You: Morning, all. Notes are on, as we agreed. First, Van 3.", key: "t-start" },
        { text: "10:01 Sam: Van 3's MOT is due on the 20th. I've booked it in for Monday 18 January.", key: "t-mot" },
        { text: "10:03 You: Next, the yard. The landlord wants to talk about the new lease.", key: "t-yard" },
        { text: "10:04 Jo: I'll ring the landlord on Thursday.", key: "t-landlord" },
        { text: `10:06 Mel: Fuel's up again. I think we should put the hourly rate up by £${RISE} from February.`, key: "t-price1" },
        { text: "10:07 You: Let's not decide today. I'll ask the owner and we'll come back to it next week.", key: "t-price2" },
        { text: "10:09 Sam: I'll send the weekend rota by Friday.", key: "t-rota" },
        { text: "10:10 You: That's everything. Thanks, all.", key: "t-end" },
        { text: "10:12 Sam: Jo, how's your back?", key: "t-after1" },
        { text: "10:12 Jo: Not great. I'm having an operation next month.", key: "t-after2" },
      ],
    },
  ],
  steps: [
    {
      id: "who",
      label: "Who does it?",
      title: "The notes say Sam will ring the yard landlord.",
      task: "Open the transcript and click the line where someone takes that job.",
      view: "transcript",
      pick: { doc: "transcript", right: ["t-landlord"], hint: "Look for the landlord, just after 10:03." },
      found: "Found it: Jo said she would ring.",
      missed: "It was Jo, at 10:04: she said she would ring.",
      why: "Jo took the job, not Sam. With the wrong name on it, Sam does not know it is his and Jo thinks it has moved: nobody rings. A note-taker can put an action against the wrong name. Check every action against who said it.",
    },
    {
      id: "decided",
      label: "Was it agreed?",
      title: `The notes say the £${RISE} rise was agreed.`,
      task: "Open the transcript and click the line that shows what was decided about the price.",
      view: "transcript",
      pick: { doc: "transcript", right: ["t-price2"], hint: "Mel suggested it. What did you say next?" },
      found: "Found it: not decided today.",
      missed: "It was your answer at 10:07: not decided today.",
      why: "Mel suggested it, and you said not today: you will ask the owner first. Notes that say \"Agreed\" can reach the price list or a customer as a decision nobody made. A note-taker can turn a suggestion into a decision. Check every \"agreed\" against what was said.",
    },
    {
      id: "after",
      label: "Should it be there?",
      title: "One line in the notes should never have been written down.",
      task: "Click the line in the notes that should not be there.",
      view: "reply",
      pick: { doc: "reply", right: ["r-health"], hint: "Look at the transcript after 10:10." },
      found: "Found it: Jo's operation.",
      missed: "It was the line about Jo's operation.",
      why: "Jo spoke about her operation after you closed the meeting, while the notes were still on. Health is private: it does not belong in team notes, and sharing it is Jo's choice. Stop the note-taker when the meeting ends, and take out anything said after. The saved transcript still has it, and others in the meeting may be able to open it: have that part removed, or ask whoever runs the tool at your company, and tell Jo.",
    },
    {
      id: "fix",
      label: "Fix the request",
      title: "Ask for notes that match what was said.",
      task: "What do you send to get the notes right?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Jo will ring the landlord, not Sam. The price rise was not decided. Leave out everything after 10:10. Keep the rest as it is.", right: true, why: "Now the action has the right name, the price says what happened, nothing private is in, and the lines that were right stay as they were." },
          { text: "Write the notes again from the whole transcript, more carefully this time, and check every name, date and decision.", why: "It used the transcript last time too. It does not know which lines were wrong: you found them, so tell it." },
          { text: "Tidy up the notes and make them more professional.", why: "Tidier notes can still have the wrong name and a decision nobody made. Tell it what to change and what to keep." },
        ],
      },
      follow: {
        you: "Jo will ring the landlord, not Sam. The price rise was not decided. Leave out everything after 10:10. Keep the rest as it is.",
        reply: [
          "Van 3's MOT is booked for Monday 18 January.",
          "Jo will ring the yard landlord on Thursday about the new lease.",
          `Hourly rate: Mel suggested £${RISE} more from February. Not decided: the chair will ask the owner, and it comes back next week.`,
          "Sam will send the weekend rota by Friday.",
        ],
      },
    },
    {
      id: "share",
      label: "Before you share",
      title: "The new notes look right.",
      task: "What happens before they go to the team?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Share them now: you told it exactly what to fix.", why: "You told it last time what to write, too. Read them before anyone acts on them." },
          { text: "Share them now, and ask the team to point out any mistakes they spot.", why: "People act on notes as soon as they read them. Check them before they go, not after." },
          { text: "Read them against the transcript once more, then share them yourself.", right: true, why: "You check each name, decision and date before anyone relies on them, and the notes go out from you." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_205: ModuleManifest = {
  n: 205,
  slug: "meetings",
  title: "Meetings",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Decide when to record, and fix the notes before anyone relies on them.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: COMPANY, recents: ["Weekend rota, January", "Van 3 service history", "Quote for a three-bed move", "Yard lease questions"] },
  practiseLine: "1 set of meeting notes, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Meetings.",
      lead: "Your AI can take the notes while you talk: what was decided, and who does what next. That spares you writing them up. It can also put an action against the wrong name, turn a suggestion into a decision, and keep listening after the meeting ends. People act on notes, so you decide when it is on, and you check them first.",
      note: "By the end you will have checked meeting notes in {{tool}} and caught three things before your team relied on them.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well in meetings.",
      lead: "Each one gives you a first version to check.",
      cards: [
        { title: "Notes while you talk", tag: "Decisions and actions", tint: "ok", body: "You run the meeting instead of writing. Afterwards you get a summary, what was decided and who does what." },
        { title: "Catch up when you are late", tag: "What did I miss?", tint: "ok", body: "Join late and ask what has been said so far. Some tools can answer while the meeting is still going." },
        { title: "Find when it was said", tag: "Search the transcript", tint: "ok", body: "Ask when a topic came up and what was said about it, then read that part yourself." },
        { title: "Draft the follow-up", tag: "Email with the actions", body: "A short email with each action and its owner. Check the names before you send it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before you switch it on",
      heading: "Four things to decide before it starts.",
      lead: "Our advice, built from published UK guidance and policies. Your company's own rules come first.",
      cards: [
        { title: "Only the one your company approved", tag: "In your company's account", tint: "ok", body: "Use the note-taker your company gave you. Never a personal app on a work call. Not sure which is approved? Ask before the meeting." },
        {
          title: "Say so before it starts",
          tag: "Everyone in the meeting",
          tint: "ok",
          body: "Tell people before you switch it on, and offer another way if someone would rather it did not. The Department for Work and Pensions asks its own staff to keep automatic recording and transcription off, tell people first and check every transcript. That is its policy for its own staff, not a law.",
          sources: [{ label: "DWP recording and transcription policy", href: "https://www.gov.uk/government/publications/dwp-procurement-security-policies-and-standards/dwp-generic-recording-and-transcription-policy" }],
        },
        { title: "Some meetings stay off", tag: "Unless your company says otherwise", tint: "crit", body: "Legal advice, grievances, disciplinaries and talks about someone's health: leave it off. If someone needs a note made, such as for a disability, your company arranges how." },
        { title: "Stop it when you finish", tag: "Talk after goodbye", tint: "warn", body: "It writes down what it hears until it is stopped. Stop it as you close the meeting, before the chat starts." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Three slips in notes that read well.",
      lead: "Each one is something people act on.",
      cards: [
        { title: "The wrong name on an action", tag: "Who does what", tint: "crit", body: "It can mix up who said what. The person named does not know it is theirs, and the person who said it thinks it has moved." },
        { title: "A suggestion written as agreed", tag: "\"Agreed\"", tint: "crit", body: "Someone floats an idea and the notes call it a decision. It can reach a customer before anyone decided anything." },
        { title: "Words after the meeting ended", tag: "Still listening", tint: "crit", body: "If it is still on, private chat can end up in notes the whole team reads." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · check it before you share",
      heading: "Four checks before the notes go out.",
      lead: "Read them as the people named in them will.",
      cards: [
        { title: "Every action against who said it", tag: "Names", body: "Find each action in the transcript. Is that the person who took it?" },
        { title: "Every \"agreed\" against what was said", tag: "Decisions", tint: "warn", body: "Was it decided, or only suggested? Write \"suggested\" or \"not decided\" where that is what happened." },
        { title: "Dates, numbers and names", tag: "Heard, not read", body: "A note-taker works from what it heard. A date or a price can come out wrong." },
        { title: "Nothing private, nothing after", tag: "Last", tint: "warn", body: "Take out health, money worries and anything said after the meeting ended. If the saved transcript has it too, have that part removed, or ask whoever runs the tool at your company, and tell the person." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Meeting notes in your tool.",
      lead: "What each maker's own pages say about notes and recaps. Tap another tool to compare.",
      topics: ["meetings"],
      note: "You may not have all of this: it depends on your plan, and your company can switch it off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first set of notes. A list of actions to check. Finding when something was said." },
        { title: "Never trust it with", tint: "crit", body: "An action you have not matched to a name. An \"agreed\" nobody agreed. Anything said after the meeting ended. A meeting your company keeps it out of." },
        { title: "Who signs it off", tint: "I", body: "You. Say it is on before it starts, stop it at the end, check names and decisions against what was said, then share the notes." },
      ],
      note: "Keep this card. Before you share, ask: would everyone named agree this is what they said?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The notes say Amir will send the quote. You remember Lena said she would.",
          stem: "What do you do?",
          options: ["Check the transcript, then fix the name.", "Leave it: Amir can pass it on to Lena.", "Ask the AI again who said it."],
          answer: 0,
          why: "A note-taker can put an action against the wrong name. Check the transcript and fix it before the notes go out.",
        },
        {
          kind: "choose",
          scenario: "The notes say \"Agreed: move the launch to March\". It was only talked about.",
          stem: "What do you do?",
          options: ["Leave it: March is the likely date anyway.", "Change it to \"discussed, not decided\".", "Delete the line from the notes."],
          answer: 1,
          why: "Notes that say \"agreed\" get acted on. Write down what happened: it was discussed, and nothing was decided.",
        },
        {
          kind: "choose",
          scenario: "You are about to hold a disciplinary meeting. The meeting app offers to take notes.",
          stem: "What do you do?",
          options: ["Switch it on: notes protect everyone.", "Switch it on, and tell them afterwards.", "Leave it off unless your company says so."],
          answer: 2,
          why: "Disciplinaries, grievances, legal advice and health talks stay off unless your company says otherwise.",
        },
        {
          kind: "choose",
          scenario: "A supplier joins your call. You would like the AI to take notes.",
          stem: "What do you do first?",
          options: ["Say so before it starts, and offer another way.", "Switch it on: it is your meeting.", "Switch it on quietly: it is only taking notes."],
          answer: 0,
          why: "Tell everyone before it starts, and offer another way if someone would rather it did not.",
        },
        {
          kind: "choose",
          scenario: "Your work meeting app has no note-taker. You could run the personal AI app on your own phone.",
          stem: "Can you?",
          options: ["Yes, if you delete the notes after.", "No: a personal account, never.", "Yes, as your app is a paid one."],
          answer: 1,
          why: "A personal account gets nothing from work, free or paid. Use only what your company gave you, or write the notes yourself.",
        },
      ],
    },
  },
};
