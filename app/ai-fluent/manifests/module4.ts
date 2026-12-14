import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { FINANCE_PACK, MONTH_END_COMMENTARY } from "../desks/finance";
import { GENERAL_BLOCKS } from "../desks/general";
import { LEGAL_BLOCKS } from "../desks/legal";
import { HR_BLOCKS } from "../desks/hr";
import { SALES_BLOCKS } from "../desks/sales";
import { SUPPORT_BLOCKS } from "../desks/support";
import { OPS_BLOCKS } from "../desks/ops";
import { IT_BLOCKS } from "../desks/it";
import { LEADERSHIP_BLOCKS } from "../desks/leadership";

/* AI Fluent, Module 4 · Summarise. The first workflow: summaries that
 * keep the decision and drop the noise. The practice runs in Copilot
 * inside Word on a six-section month-end commentary; the learner asks for
 * a summary for a named reader, then asks what it left out. The best
 * prompt goes to the playbook. */
export const FLUENT_MODULE_4: ModuleManifest = {
  n: 4,
  slug: "summarise",
  title: "Summarise",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [1, 2],
  promise: "Turn a long document into the one page a named reader needs, and know what the summary left out.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      eyebrow: "Module 4 of 9 · about 20 minutes",
      heading: "A summary is a decision about what to leave out.",
      lead: "The tool can shorten anything. Whether the short version is any use depends on one thing: did you tell it who is reading and what they will do next. This module is the first of the five workflows, and the one you will use most: summarise, for a reader, at a length, flagging what matters.",
      note: "{{copilot|The practice runs inside Word, where the document already is, with Copilot beside it.|The practice runs in {{tool}}, with the document attached. It is open in Word too, on the taskbar.}}",
      cta: "Show me two summaries",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · a summary for nobody, a summary for someone",
      heading: "Same six-section commentary. Two prompts.",
      lead: "Before: what \"summarise this\" gets you. After: a summary for the finance director with a decision to make.",
      sim: { tool: "copilot", tier: "enterprise" },
      before: {
        prompt: "Summarise this document",
        reply: "This month-end commentary on debtors reports total outstanding of £82,870 across four clients, down from £91,400. It covers each client in turn: Brightwater Logistics has two unpaid invoices and an unresponsive contact; Cotton & Mather dispute a delivery; Halcyon Dental is within terms; Oakhurst Fabrics is on a payment plan that is performing. It closes with process notes on statement timing, ledger contact fields and leave cover.",
        note: "Everything is in it, in the order it was written, at equal weight. The finance director still has to find the two decisions herself.",
      },
      after: {
        prompt: "Summarise this for the finance director, who has five minutes before the board and needs to know what to decide. Lead with the decisions, under 100 words, then one line each on the two clients that are fine. Flag anything disputed or unresponsive.",
        reply: "**Two decisions**\n\n1. Brightwater (£42,300, 61 days, unresponsive): approve a director-level call this week and a formal notice if it is not returned within seven days.\n2. Oakhurst (£27,600, plan performing): decide whether to accept a discounted December lump sum to close the plan early.\n\n**Flag**: Cotton & Mather's £9,850 is disputed pending a delivery note; hold it out of the collectable total.\n\nHalcyon is within terms. Overall debt is down £8,530 on last month.",
        note: "Decisions first, a flag, the rest in one line each, under 100 words. Nothing was added; the prompt decided what to leave out.",
      },
      revealLabel: "Show the summary for someone",
      cta: "What a good summary needs",
    },
    {
      kind: "cards",
      eyebrow: "Learn · four things to say",
      heading: "Four things every summary prompt should carry. Tap each.",
      reveal: true,
      columns: 2,
      cards: [
        { title: "Who reads it", tag: "Reader", tint: "I", body: "And what they will do next.", detail: "A board member deciding, a colleague catching up, a client being reassured. Each wants a different summary of the same document." },
        { title: "How long", tag: "Length", tint: "I", body: "A number of words, bullets or lines.", detail: "Summaries drift to a page. \"Under 100 words\" is the single most useful constraint in this module." },
        { title: "What to flag", tag: "Constraint", tint: "C", body: "Disputes, deadlines, risks, anything unresolved.", detail: "A summary that buries the disputed balance in paragraph three has failed. Name what must surface and it will." },
        { title: "What to leave out", tag: "Constraint", tint: "C", body: "Process notes, history, anything the reader already knows.", detail: "Saying what to drop is as powerful as saying what to keep. \"No process notes\" removes a paragraph nobody at board level needs." },
      ],
      note: "{{copilot|Material is the fifth: inside Word the document is already in front of Copilot; in a chat tool you attach or paste it.|Material is the fifth: attach the document to {{tool}} or paste it in, so the summary comes from the real thing.}}",
    },
    {
      kind: "reveal",
      eyebrow: "Learn · after the summary arrives",
      heading: "Three questions to ask of any summary before you trust it.",
      lead: "The tool does not know what it left out until you ask.",
      items: [
        { title: "What did you leave out?", body: "Ask it directly. The reply lists what was cut, and you decide whether any of it should go back. This one question catches most summary mistakes." },
        { title: "Which figures are from the document?", body: "A summary can introduce a number by rounding or adding. Ask it to mark any figure not stated verbatim in the source." },
        { title: "Is anything here a judgement rather than a fact?", body: "\"Performing well\" and \"no concerns\" are the tool's opinions unless the document says them. Ask it to separate the two." },
      ],
      more: "Show question {n}",
    },
  ],
  tracks: {
    general: GENERAL_BLOCKS[4],
    legal: LEGAL_BLOCKS[4],
    hr: HR_BLOCKS[4],
    sales: SALES_BLOCKS[4],
    support: SUPPORT_BLOCKS[4],
    ops: OPS_BLOCKS[4],
    it: IT_BLOCKS[4],
    leadership: LEADERSHIP_BLOCKS[4],
    finance: {
      dataPack: FINANCE_PACK,
      practise: {
        kind: "loop",
        task: "Summarise the month-end commentary for the finance director, {{where.word}}, then find out what the summary left out.",
        brief: "Helen has five minutes before the board. She needs the decisions, a flag on anything unresolved, and nothing about process. The commentary is open in Word; {{tool}} has it.",
        material: MONTH_END_COMMENTARY,
        office: "word",
        followUp: true,
        turns: [
          {
            instruction: "Send 1: ask for the summary. Name the reader, the length, the shape, what to flag and what to leave out, and point {{tool}} at the document.",
            rubric: { requires: ["reader", "length", "format", "constraints", "material"], goal: "A summary the finance director can take into the board: decisions first, the disputed balance flagged, under a stated length, no process notes." },
            placeholder: "For the finance director, under … words, lead with …",
            steps: ["Name the finance director and her five minutes.", "Ask for her decisions first.", "Set a word limit.", "Say what to flag and what to leave out."],
            shape: "Summarise the month-end commentary for [who], who has [how long] before [what] and needs to decide [what]. Lead with [what], under [number] words. Flag [what is unresolved]. Leave out [what she does not need].",
            hint: "Most people forget what to leave out. Helen asked for nothing about one whole section of this document; name it and a paragraph disappears.",
          },
          {
            instruction: "Send 2: ask what it left out, and whether any figure in the summary is not in the document.",
            placeholder: "What did you leave out? Which figures are not stated in the document?",
            steps: ["Ask what the summary left out.", "Ask which figures are not stated in the commentary.", "Read its answer against the commentary."],
            shape: "What did you leave out of that summary? Then mark any [figure] in it that is not stated in [the document].",
            hint: "Summaries make new numbers by rounding or adding up. A total the commentary never states is the one to catch.",
          },
        ],
        playbook: { workflow: "Summarise", whenToUse: "A long document a senior reader needs in minutes: lead with the decisions, flag what is unresolved, drop process.", check: "Ask what was left out, and check every figure in the summary against the source." },
      },
      prove: [
        { kind: "choose", scenario: "The summary is accurate but the disputed balance is in the last paragraph.", stem: "What was missing from the prompt?", options: ["A role for the tool to play.", "What the summary must flag.", "The material to work from."], answer: 1, why: "Name what must surface and it surfaces. A flag instruction puts the disputed item first." },
        { kind: "choose", stem: "What is the most useful first question to ask once a summary arrives?", options: ["Is all of this correct?", "What did you leave out?", "Can you make it shorter?"], answer: 1, why: "The tool does not volunteer what it cut. Asking lists it, and you decide what goes back." },
        { kind: "choose", scenario: "A summary says \"the plan is performing well\". The document says two instalments have been received on time.", stem: "What is the issue?", options: ["None: two payments on time means it is performing well.", "\"Performing well\" is the tool's own judgement, not the document's.", "The summary is too short to be of use to the board."], answer: 1, why: "Ask the tool to separate what the document says from what it concluded. The board should get the fact." },
        { kind: "choose", scenario: "The finance director has five minutes.", stem: "Which prompt serves her?", options: ["Summarise this document clearly and simply for the finance director.", "Summarise all of it in full detail so that nothing important is missed.", "Decisions first, under 100 words, flag open items, skip process notes."], answer: 2, why: "Reader, length, flag, leave out. Four things, one prompt, a usable page." },
        { kind: "choose", stem: "{{copilot|Why run this practice inside Word rather than a chat window?|Why attach the commentary rather than describe it to {{tool}}?}}", options: ["{{copilot|Copilot in Word runs a stronger model than chat does.|An attached file makes {{tool}} use a stronger model.}}", "{{copilot|Copilot reads the open document; nothing is pasted.|{{tool}} reads the document itself, word for word.}}", "{{copilot|A chat window cannot summarise a long Word file.|A described document cannot be summarised at all.}}"], answer: 1, why: "{{copilot|Where the work happens is where the summary should happen. The material is in front of the tool without being copied anywhere.|The summary should come from the document, not your memory of it. Attached, the material is in front of the tool as it was written.}}" },
      ],
    },
  },
};
