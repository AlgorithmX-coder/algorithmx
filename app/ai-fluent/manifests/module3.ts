import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { AGED_DEBTORS, FINANCE_PACK } from "../desks/finance";
import { GENERAL_BLOCKS } from "../desks/general";

/* AI Fluent, Module 3 · Fix the prompt, not the output. Iterating: telling
 * the tool what was wrong, asking for options, narrowing, asking it to
 * check itself. The practice is a three-turn conversation scored on
 * whether each turn moved the work forward. */
export const FLUENT_MODULE_3: ModuleManifest = {
  n: 3,
  slug: "fix-the-prompt",
  title: "Fix the prompt, not the output",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [2],
  promise: "When the reply is wrong, tell the tool what was wrong and get a better one in ten seconds, instead of editing by hand for twenty minutes.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      eyebrow: "Module 3 of 9 · about 20 minutes",
      heading: "The second reply is where the work gets done.",
      lead: "Nobody writes a perfect prompt first time, and nobody needs to. The people who get real work out of these tools reply to the reply: too long, wrong reader, missing the amounts, try it as a table. Each turn takes ten seconds and the tool keeps everything it already understood. This module is that move.",
      cta: "Show me the two ways",
    },
    {
      kind: "compare",
      eyebrow: "Learn · two ways to handle a wrong reply",
      heading: "Edit the output by hand, or fix the prompt.",
      lead: "The reply to \"draft the board page on debtors\" came back at 400 words with no amounts. Here is what most people do, and what the fluent person does.",
      before: { label: "Edit by hand", parts: [{ text: "Copy the 400 words into Word. Delete two paragraphs. Hunt for the amounts in the export and type them in. Rewrite the opening. Twenty minutes, and the next time you need the same page you start from nothing." }] },
      after: { label: "Fix the prompt", parts: [{ text: "Reply in the same chat: " }, { text: "\"Too long and no amounts. Under 150 words, and put the amount and the days overdue on each item. Keep the position paragraph.\"", mark: "placeholder" }, { text: " Ten seconds. The tool keeps the reader, the structure and everything it read; it changes only what you named." }], note: "The tool is a colleague who drafted something. You would not silently rewrite a colleague's draft; you would say what was wrong." },
      revealLabel: "Show the fluent way",
      cta: "The four moves",
      /* The 400-word reply the lead describes: long, and not one amount. */
      chat: {
        prompt: "Draft the board page on debtors.",
        reply:
          "**Debtors: board update**\n\n**The position**\n\nThe debtors position at month end remains an area the board will want to keep under review. Overall, the ledger has moved in the right direction since last month, although a small number of balances continue to need attention from the accounts team and, in one or two cases, from senior management.\n\n**Background**\n\nThe firm's standard terms are thirty days from invoice. Most clients pay within terms, and the credit control process, with statements at thirty days, a reminder at forty-five and a call at sixty, continues to work well for most of the ledger. The accounts team reviews the aged debtors report weekly and escalates where a balance moves into the older bands.\n\n**The accounts**\n\nBrightwater Logistics remains the most significant concern. Two invoices are now well beyond terms, and recent attempts to reach the client have not succeeded, partly because their accounts contact has changed. The team will continue to pursue the matter and will consider escalation if no response is received.\n\nCotton & Mather have raised a query about a recent delivery, and the balance is on hold while the relevant paperwork is located. Once the position is clarified, the team expects the matter to be resolved promptly.\n\nOakhurst Fabrics agreed a payment plan earlier in the year and has so far kept to it. Although the balance appears in the older bands of the report, this reflects the agreed arrangement rather than any new concern.\n\nHalcyon Dental Group is within terms and needs no action at this stage.\n\n**Outlook**\n\nThe team expects the overall position to keep improving as the payment plan progresses and the open queries are resolved. The board may wish to note that the timing of a few large receipts can have a noticeable effect on month-end figures, so the report is best read alongside the trend over several months.\n\n**Recommendations**\n\nThe board is asked to note the position set out above and to support the accounts team in its continued efforts to reduce older balances. Further updates will follow at future meetings as matters develop, and the team would be happy to give more detail on any individual account if that would help.",
        /* The same chat after the fix (UAT 12-14 point 19): under 150
         * words, the position paragraph kept, an amount and the days overdue
         * on every item, the two decisions named. Every figure is the
         * month-end commentary's. */
        fixReply:
          "**Debtors: board update**\n\n**The position**: £82,870 is outstanding across four clients, down from £91,400 last month. £69,900 of it is over 60 days and sits with two clients.\n\n- **Brightwater Logistics, £42,300, 61 days**: two statements unanswered and their accounts contact has left. Decision: approve a director-level call this week, then a formal notice if it is not returned within seven days.\n- **Oakhurst Fabrics, £27,600, 92 days**: on an agreed plan of £4,600 a month; two instalments received on time. Decision: whether to accept an early lump sum at a small discount.\n- **Cotton & Mather, £9,850, 34 days**: disputed pending the delivery note, so held out of the collectable total.\n- **Halcyon Dental Group, £3,120, 12 days**: within terms.\n\nThe board is asked to approve the Brightwater escalation and to decide on the Oakhurst offer.",
      },
    },
    {
      kind: "cards",
      eyebrow: "Learn · four ways to iterate",
      heading: "Four replies that always move the work on. Tap each.",
      lead: "Every one of these is a sentence. None of them restates the task.",
      reveal: true,
      columns: 2,
      cards: [
        { title: "Say what was wrong", tag: "Move", tint: "I", body: "\"Too long.\" \"Wrong reader.\" \"You missed the disputed item.\"", detail: "The most common and the most useful. Name the fault, not the whole task. The tool fixes that and keeps the rest." },
        { title: "Ask for options", tag: "Move", tint: "I", body: "\"Give me three versions of the opening line.\"", detail: "When you know something is off but not what, ask for three and pick. Choosing is faster than describing." },
        { title: "Narrow", tag: "Move", tint: "C", body: "\"Just the two items that need a decision, nothing else.\"", detail: "Replies drift wide. Narrowing pulls the tool back to the one thing the reader needs. Often the whole fix." },
        { title: "Ask it to check itself", tag: "Move", tint: "R", body: "\"Check every figure against the export and tell me any that do not match.\"", detail: "The tool is good at checking its own work when asked and poor at doing it unasked. This is the bridge to Module 8." },
      ],
      note: "What does not move the work on: pasting the original prompt again, or saying \"try again\" with nothing added. The grader calls that a repeat.",
    },
    {
      kind: "timeline",
      eyebrow: "Learn · a conversation that converges",
      heading: "Three turns, and the page is done.",
      lead: "Here is the whole exchange for the board page, turn by turn.",
      before: { label: "What people fear", steps: ["Ask for the page.", "Get something wrong.", "Argue with it for ten turns.", "Give up and write it yourself."] },
      after: { label: "What actually happens", steps: ["Ask for the page, with the reader and the format.", "Too long and no amounts: say so. Second reply has both.", "Narrow: just the two decisions, and flag the disputed one. Third reply is the page.", "Ask it to check its figures against the export. One correction. Done, in under three minutes."] },
      revealLabel: "Show the real exchange",
      note: "Each turn adds one thing. That is why it converges.",
    },
  ],
  tracks: {
    general: GENERAL_BLOCKS[3],
    finance: {
      dataPack: FINANCE_PACK,
      practise: {
        kind: "loop",
        task: "Get the board page on debtors right in three turns, by replying to the reply.",
        brief: "The finance director needs one page for Thursday: the position, what changed, the two decisions. Ask for it once with the reader and the format, then fix whatever comes back, twice. The conversation is kept: do not start again.",
        material: AGED_DEBTORS,
        followUp: true,
        turns: [
          {
            instruction: "Turn 1: ask for the page, naming the reader and the format. Then read what comes back against the brief.",
            rubric: { requires: ["task", "reader", "format"], goal: "A first draft of the board page." },
            placeholder: "Ask for the page, for the finance director, in a shape she can use…",
            steps: ["Ask for the board page on debtors.", "Name the finance director as the reader.", "Ask for a shape: position, change, two decisions.", "Read the reply against the brief."],
            shape: "Draft [what] for [who], who needs [what she needs] for [when]. Give it as [format].",
            hint: "Read the reply for what is missing rather than how it is worded. The gap you spot is your turn 2.",
          },
          {
            instruction: "Turn 2: say what was wrong, or narrow it. Do not restate the task.",
            placeholder: "Too long? Missing the amounts? Wrong emphasis? Say so…",
            steps: ["Find the biggest problem: length, amounts or emphasis.", "Name it in a sentence or two.", "Do not restate the task."],
            shape: "[What was wrong]. Under [number] words, and put [what] on each item. Keep [what works].",
            hint: "This turn is marked on the move, not the elements. \"Too long, and I need the amounts\" moves the work on; pasting the first prompt again does not.",
          },
          {
            instruction: "Turn 3: one more move. Narrow again, ask for options, or ask it to check its figures against the export.",
            placeholder: "Narrow, ask for options, or ask it to check itself…",
            steps: ["Pick one move: narrow, options or check.", "To check, name the export as the source.", "Read what it finds before you finish."],
            shape: "Check every [figure] in that against [the source] and tell me any that do not match.",
            hint: "A page full of amounts is where checking pays. If it already looks right, ask it to check its figures against the export.",
          },
        ],
      },
      prove: [
        { kind: "choose", scenario: "The reply is right in substance but twice too long.", stem: "What is the fluent move?", options: ["Cut it in half by hand, keeping the two decisions.", "Reply to it: too long, under 150 words, keep the two decisions.", "Start a new chat and put the word limit in the first prompt."], answer: 1, why: "Say what was wrong. The tool keeps everything else and fixes the length in ten seconds." },
        { kind: "choose", stem: "Which of these replies does NOT move the work on?", options: ["Just the two items that need a decision, please.", "Give me three versions of the opening.", "Please summarise the aged debtors report."], answer: 2, why: "That restates the task. The grader marks it as a repeat, because nothing new was said." },
        { kind: "choose", scenario: "You know the opening line is wrong but cannot say why.", stem: "Best move?", options: ["Ask for three versions and pick one.", "Ask it to make the line more professional.", "Rewrite the opening line yourself."], answer: 0, why: "Choosing is faster than describing. Options are for exactly this moment." },
        { kind: "choose", stem: "Why keep the conversation rather than start a new chat each time?", options: ["A new chat costs more than a reply in the same one.", "The tool keeps the context; you only change the part you name.", "The tool learns your preferences permanently as you go along."], answer: 1, why: "A kept conversation is why iterating is cheap. Everything already understood stays understood." },
        { kind: "choose", scenario: "The third reply looks finished.", stem: "What is the last move before it goes to the board?", options: ["Send it: three rounds of fixes is enough checking.", "Ask the tool to check each figure against the export.", "Ask the tool whether it is happy with the final version."], answer: 1, why: "Ask it to check itself, against the source. The tool is good at this when asked, and asking \"are you sure\" is not a check." },
      ],
    },
  },
};
