import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { AGED_DEBTORS, FINANCE_PACK } from "../desks/finance";
import { GENERAL_BLOCKS } from "../desks/general";

/* AI Fluent, Module 1 · The loop. Why the first answer is never the
 * answer, and the four moves: say, look, fix, check. The practice takes
 * a weak prompt from the learner's desk and improves it twice, with the
 * grader scoring each move. Finance desk first; the other desks follow
 * in the content phase and fall back to this one until then. */
export const FLUENT_MODULE_1: ModuleManifest = {
  n: 1,
  slug: "the-loop",
  title: "The loop",
  minutes: 18,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Run the loop on a real piece of your job: say what you want, look, fix the prompt, check.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      eyebrow: "Module 1 of 9 · about 18 minutes",
      heading: "The first answer is never the answer.",
      lead: "Most people ask an AI tool once, read what comes back, and either paste it or give up. The people who get real work out of these tools do something different, and it takes about a minute longer. This module shows you the difference and has you do it on your own desk.",
      note: "This course assumes the safety rules from AI Cleared. The courses run in any order, so the next screen has those rules in brief.",
      cta: "Start with the rules",
    },
    /* The safety rules in brief. The three tracks of Cyber Secured run in
     * any order with no prerequisite, so a learner can arrive here without
     * AI Cleared. Every rule is distilled from what Cleared teaches (M2 the
     * classes, M1 and M3 the account and the answer without the data, M4
     * checking and accountability, M5 the same-day report); none is new.
     * A reminder, not a gate: static cards, no quiz, no reveal. */
    {
      kind: "cards",
      eyebrow: "Learn · the safety rules in brief",
      heading: "Six rules run under every prompt you write.",
      lead: "Whichever course you started with, these apply from your first send.",
      cards: [
        { title: "Work data goes into your company's account", tag: "Rule 1", tint: "I", body: "A personal account, even one you pay for, takes nothing from work. Not sure which you are in? Treat it as personal." },
        { title: "{{class.R}} needs a yes", tag: "Rule 2", tint: "R", body: "Health, pay, bank details and client secrets go in only if your company says so, even in its own account. Passwords never." },
        { title: "{{class.C}} stays out of a personal account", tag: "Rule 3", tint: "C", body: "Client names, contacts, disputes: fine in your company's account. On a personal one, use placeholders instead." },
        { title: "Check it before you rely on it", tag: "Rule 4", tint: "warn", body: "Anything the tool supplied, rather than you, is a claim until you check it against a source you trust. Open every citation." },
        { title: "You remain accountable", tag: "Rule 5", tint: "ok", body: "The tool is not accountable for what it wrote. You are. Would you sign it under your own name?" },
        { title: "A slip? Tell {{firm.contact}} today", tag: "Rule 6", tint: "crit", body: "Stop. Do not delete and hope. Say what went in, which tool and account, and when. Early is containable." },
      ],
      note: "AI Cleared covers these in full, in any order. The leak rules also run under every send in the practice.",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · the same task, twice",
      heading: "Same document, same tool, two prompts.",
      lead: "Before: the prompt most people type. After: the prompt someone fluent types. Read the two replies.",
      sim: { tool: "copilot", tier: "enterprise" },
      before: {
        prompt: "Summarise the aged debtors report",
        reply: "Here is a summary of the aged debtors report.\n\nThe report lists four clients with outstanding balances totalling £82,870. Some balances are older than others. One balance is disputed and one is on a payment plan. Two statements have been sent to one client. Overall there are several items that may need attention.",
        note: "True, and useless. It restates the document. Nobody could act on it, because the prompt did not say who it was for or what they needed to do.",
      },
      after: {
        prompt: "You are writing for the finance director, who has to tell the board on Thursday what to decide about debtors. From the attached export, give me a one-paragraph position, then the two items that need a decision, as two bullets with the amount and the days overdue. Under 120 words, plain English, no jargon.",
        reply: "**Position**: £82,870 outstanding across four clients; £69,900 of it is over 60 days and sits with two clients, one on an agreed plan and one unresponsive.\n\n- **Brightwater Logistics, £42,300, 61 days**: two statements ignored and their accounts contact has changed. Decide whether to escalate to a formal notice or a director-level call.\n- **Cotton & Mather, £9,850, 34 days**: disputed on delivery. Decide whether to hold the balance out of the total until operations produce the delivery note.\n\nOakhurst's £27,600 is on plan and Halcyon's £3,120 is within terms.",
        note: "Same tool, same document. The second prompt named the reader, the decision, the format and the length, and pointed the tool at the material. That is the whole course in one screen.",
      },
      revealLabel: "Show the fluent prompt",
      cta: "How did they get there?",
    },
    {
      kind: "timeline",
      eyebrow: "Learn · two ways to work",
      heading: "Ask once and paste, or run the loop.",
      lead: "Here is what most people do, and what the person on the right did.",
      before: { label: "Ask once and paste", steps: ["Type the task in a few words.", "Read the reply.", "Paste it into the document, or decide the tool is useless.", "Fix the text by hand for twenty minutes."] },
      after: { label: "The loop", steps: ["Say what you want: who it is for, what they will do with it, the format, the length.", "Look at what came back against that.", "Fix the prompt, not the output: tell the tool what was wrong or what to add.", "Check the output against the source before anyone else sees it."] },
      revealLabel: "Show the loop",
      note: "The loop is four moves. Every module in this course is one or more of them, on a real piece of your job.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the four moves",
      heading: "Say, look, fix, check. Tap each one.",
      lead: "You will run all four in the practice that follows, on your own desk.",
      reveal: true,
      cards: [
        { title: "Say what you want", tag: "Move 1", tint: "I", body: "Who it is for, what they will do with it, what shape it takes, how long it is.", detail: "The tool cannot guess a reader or a purpose. Every element you leave out, it fills with an average. An average summary is what the left-hand prompt got." },
        { title: "Look", tag: "Move 2", tint: "I", body: "Read the reply against what you asked for, not against nothing.", detail: "Looking means holding the reply up to the reader and the purpose you named. Is this what the finance director could take into the room? If not, what is missing?" },
        { title: "Fix the prompt, not the output", tag: "Move 3", tint: "C", body: "Tell the tool what was wrong. Do not start editing the text by hand.", detail: "Editing by hand throws away the tool. Saying \"too long, and I need the amounts\" gets a better version in ten seconds and teaches you what the tool needed. Module 3 is entirely this move." },
        { title: "Check", tag: "Move 4", tint: "R", body: "Verify the output against the source before anyone else sees it.", detail: "The tool can be confidently wrong. Two minutes checking the figures and the names against the export is the difference between a good habit and a bad day. Module 8 makes this a reflex." },
      ],
      note: "Next: the practice. You start with the weak prompt and improve it twice.",
    },
  ],
  tracks: {
    general: GENERAL_BLOCKS[1],
    finance: {
      dataPack: FINANCE_PACK,
      practise: {
        kind: "loop",
        task: "Turn a weak prompt into a fluent one, in three sends, on the month-end aged debtors export.",
        brief: "Your finance director, Helen, needs one page on debtors for Thursday's board: the position, what changed, and the two decisions she is asking for. Plain English; the board are not all finance people.",
        material: AGED_DEBTORS,
        starter: "Summarise the aged debtors report",
        followUp: true,
        turns: [
          {
            instruction: "Send the prompt as it stands, the one most people type, and read what comes back.",
            rubric: { requires: ["task"], goal: "Any summary of the export." },
            steps: ["Leave the prompt in the box as it is.", "Press send.", "Read the reply: could Helen take it to the board?"],
            hint: "This send is meant to be weak. Notice what the reply cannot do for the finance director; the next two sends fix exactly that.",
          },
          {
            instruction: "Now tell {{tool}} who this is for and what they need to decide, and fix the format. Do not start again from scratch: reply to what it gave you.",
            rubric: { requires: ["task", "reader", "format"], goal: "A summary the finance director could take to the board, in a shape she can use." },
            placeholder: "Tell it what was wrong and who it is for…",
            steps: ["Reply in the same chat; do not start again.", "Say it is for the finance director.", "Say what the board has to decide.", "Ask for a shape she can use."],
            shape: "That is [what was wrong]. It is for [who], who has to tell [whom] what to decide about [what]. Give it as [format].",
            hint: "Most people name the reader and stop. Helen needs a decision for the board, and a reply that knows that leads with it.",
          },
          {
            instruction: "One more pass: set the length, and say what it must flag. Then read the result against the brief.",
            rubric: { requires: ["task", "reader", "format", "length", "constraints"], goal: "One page: the position, what changed, the two decisions, under a stated length, plain English." },
            placeholder: "Set the length and what to flag…",
            steps: ["Set a length as a number of words.", "Say what it must flag.", "Ask for plain English, no jargon.", "Read the result against Helen's brief."],
            shape: "Under [number] words, plain English. Lead with [what comes first], and flag [what must not be missed].",
            hint: "Look at the Status column for anything disputed or unanswered: that is what a board must not miss. A length with no number still gets a page.",
          },
        ],
      },
      prove: [
        { kind: "choose", scenario: "A colleague says the AI tool is useless because its summary just restated the report.", stem: "What most likely happened?", options: ["The report was too long for the tool to pick out what mattered.", "The prompt never said who the summary was for or what they had to decide.", "The prompt did not ask for the summary to be kept short and concise."], answer: 1, why: "A prompt with no reader and no purpose gets an average summary. The tool filled the gaps with an average." },
        { kind: "choose", scenario: "The reply is too long and misses the amounts.", stem: "What is the fluent move?", options: ["Edit the reply by hand: cut it down and add the amounts.", "Tell the tool: too long, and I need the amounts shown on each item.", "Start a new chat and send a longer, much more detailed prompt."], answer: 1, why: "Fix the prompt, not the output. Saying what was wrong gets a better version in seconds and keeps the conversation." },
        { kind: "choose", stem: "Which of these is the \"say what you want\" move?", options: ["Reading the reply against the brief before you change anything.", "Naming the reader, the purpose, the format and the length before you send.", "Checking the figures in the reply against the source document."], answer: 1, why: "Move 1 is everything you tell the tool before it starts. The other two are moves 2 and 4." },
        { kind: "choose", scenario: "The tool produced a crisp one-page note with three figures in it.", stem: "What happens before it goes to the board?", options: ["Nothing more: it read the export, so the figures came straight from it.", "Check the three figures and the client names against the export.", "Ask the tool whether it is confident the figures are right."], answer: 1, why: "Check is move 4. The tool can be confidently wrong, and asking it to confirm is not a check." },
        { kind: "choose", stem: "Why does the loop take about a minute longer than asking once?", options: ["You write a fuller first prompt and then read the reply against it.", "The tool takes longer to answer a longer, more detailed prompt.", "Each new version of the prompt has to go in a fresh chat."], answer: 0, why: "The minute goes on saying what you want and looking properly. It saves the twenty minutes of hand-editing." },
      ],
    },
  },
};
