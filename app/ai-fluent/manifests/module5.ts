import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { FINANCE_PACK, SUPPLIER_QUERY } from "../desks/finance";
import { GENERAL_BLOCKS } from "../desks/general";
import { LEGAL_BLOCKS } from "../desks/legal";
import { HR_BLOCKS } from "../desks/hr";
import { SALES_BLOCKS } from "../desks/sales";
import { SUPPORT_BLOCKS } from "../desks/support";
import { OPS_BLOCKS } from "../desks/ops";
import { IT_BLOCKS } from "../desks/it";
import { LEADERSHIP_BLOCKS } from "../desks/leadership";

/* AI Fluent, Module 5 · Draft. Drafting from a brief in the firm's
 * voice: letters, emails, first versions. The practice runs in Copilot
 * inside Outlook on a supplier's chaser; the learner drafts the reply
 * from the brief, then fixes the tone. */
export const FLUENT_MODULE_5: ModuleManifest = {
  n: 5,
  slug: "draft",
  title: "Draft",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [2],
  promise: "Get a first draft that sounds like your company and says the one thing it has to say, then fix it in one turn.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      eyebrow: "Module 5 of 9 · about 20 minutes",
      heading: "A draft is only as good as its brief.",
      lead: "The tool writes a competent email about anything in three seconds. Whether it is the email you would have sent depends on what you told it: who it is from, who it is to, the one thing it must do, and how your company sounds. This module is drafting from a brief, {{copilot|inside Outlook, where the thread already is.|in {{tool}}, with the thread attached.}}",
      cta: "Show me two drafts",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · a bare brief, a full brief",
      heading: "Same supplier email. Two briefs.",
      lead: "A supplier is chasing payment for chairs that were never delivered. Before: a bare instruction. After: the brief a fluent person gives.",
      sim: { tool: "copilot", tier: "enterprise" },
      before: {
        prompt: "Reply to this email",
        reply: "Dear Marion,\n\nThank you for your email regarding PO-8897. We apologise for the delay in payment and appreciate your patience. We are currently reviewing the invoice and will arrange payment as soon as possible. Please let us know if you require any further information.\n\nKind regards",
        note: "An apology for a delay that is not our fault, a promise to pay for chairs we do not have, and the one fact that matters is missing.",
      },
      after: {
        prompt: "Reply as our accounts team to Marion at Penrose. Friendly and firm, under 100 words. The chairs on PO-8897 were never delivered: the carrier returned them to Penrose's depot on the 9th after two failed attempts at the wrong unit number. We want the chairs, not a refund. Ask for a redelivery date and say payment follows delivery. Do not apologise.",
        reply: "Subject: Re: PO-8897, chairs\n\nHello Marion,\n\nThanks for the statement. PO-8897 is unpaid because the chairs have not arrived: your carrier's tracking shows the consignment returned to your depot on the 9th after two attempts at the wrong unit number. We would still like the chairs. Could you confirm a redelivery date to the correct unit? Payment will follow delivery as usual.\n\nBest wishes,\nAccounts",
        note: "From whom, to whom, the one thing, the tone, the length, and what not to do. Six elements, a draft you could send.",
      },
      revealLabel: "Show the full brief",
      cta: "What a brief carries",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the brief",
      heading: "Four things a drafting brief carries. Tap each.",
      reveal: true,
      columns: 2,
      cards: [
        { title: "From whom, to whom", tag: "Role and reader", tint: "I", body: "The accounts team, to a supplier's credit controller.", detail: "Who is speaking sets the stance; who is listening sets the register. A reply to a supplier is not a reply to a client." },
        { title: "The one thing", tag: "Task", tint: "I", body: "What this email must achieve.", detail: "Every email has one job: get a redelivery date, confirm a figure, decline politely. Name it and the draft is built around it rather than around pleasantries." },
        { title: "The voice", tag: "Constraint", tint: "C", body: "How your company sounds.", detail: "\"Friendly and firm.\" \"Plain English, no apologies.\" Better still, paste one email you sent last month and say \"in this voice\". One example beats three adjectives." },
        { title: "What not to do", tag: "Constraint", tint: "R", body: "Do not apologise. Do not offer a refund. Do not mention the plan.", detail: "The tool is eager to please and will apologise for things that are not your fault. A \"do not\" removes the reflex." },
      ],
      note: "{{copilot|Inside Outlook, Copilot already has the thread. In a chat tool, paste it or attach it.|{{tool}} has only what you give it: attach the thread or paste it in.}}",
    },
    {
      kind: "toggles",
      eyebrow: "Learn · three switches",
      heading: "Flip each one and read what it changes in the draft.",
      toggles: [
        { label: "Give it the thread", off: "Off: the draft answers an email the tool has not read. It guesses the facts, and guesses politely.", on: "On: the tool has read the thread, in Outlook or pasted into the chat. The draft replies to what Marion actually wrote and quotes the right PO number." },
        { label: "Give it the voice", off: "Off: the draft sounds like every other AI email: \"I hope this finds you well\", \"please do not hesitate\".", on: "On: \"friendly and firm, plain English\" or an example of your own gets a draft that sounds like your company." },
        { label: "Say what not to do", off: "Off: the tool apologises for a late payment that is not late, and offers a refund nobody asked for.", on: "On: \"do not apologise, do not offer a refund\" and the draft holds its line." },
      ],
      note: "Next: the practice. Draft the reply from the brief, {{where.outlook}}, then fix the tone in one turn.",
    },
  ],
  tracks: {
    general: GENERAL_BLOCKS[5],
    legal: LEGAL_BLOCKS[5],
    hr: HR_BLOCKS[5],
    sales: SALES_BLOCKS[5],
    support: SUPPORT_BLOCKS[5],
    ops: OPS_BLOCKS[5],
    it: IT_BLOCKS[5],
    leadership: LEADERSHIP_BLOCKS[5],
    finance: {
      dataPack: FINANCE_PACK,
      practise: {
        kind: "loop",
        task: "Draft the reply to the supplier's chaser {{where.outlook}}, then fix its tone in one turn.",
        brief: "Penrose are chasing £1,540 for chairs that were never delivered; the carrier returned them to Penrose's depot after two attempts at the wrong unit. The firm wants the chairs, not a refund, and wants to keep the account in good standing. Reply as the accounts team.",
        material: SUPPLIER_QUERY,
        office: "outlook",
        followUp: true,
        turns: [
          {
            instruction: "Send 1: brief {{tool}}. Who it is from and to, the one thing the reply must achieve, the tone, the length, and anything it must not do.",
            rubric: { requires: ["role", "reader", "task", "constraints", "length"], goal: "A reply that states the chairs were returned undelivered, asks for a redelivery date, says payment follows delivery, keeps the relationship, and does not apologise." },
            placeholder: "Reply as our accounts team to Marion… the one thing it must do is…",
            steps: ["Say it is from the accounts team to the supplier's contact.", "Give it the facts about the chairs.", "State the one thing the reply must achieve.", "Give the tone, a word limit and what not to do."],
            shape: "Reply as [who we are] to [who] at [company]. [The facts it needs]. The one thing it must do: [the job]. Tone: [two words]. Under [number] words. Do not [what to avoid].",
            hint: "The tool cannot know the chairs never arrived unless you tell it. Then say what it must not do: it apologises by reflex.",
          },
          {
            instruction: "Send 2: fix the tone or the length in one line. Warmer, firmer, shorter, or take out a sentence that should not be there.",
            placeholder: "Firmer on the delivery point, and cut the last sentence…",
            steps: ["Read the draft as the supplier would.", "Pick one change: tone, length or a sentence.", "Say it in one line."],
            shape: "[Firmer, warmer or shorter] on [what], and cut [which sentence].",
            hint: "Look for an apology, or a promise to pay before the chairs arrive. Either one undoes the point of the email.",
          },
        ],
        playbook: { workflow: "Draft", whenToUse: "Any reply with one job: say who it is from and to, the one thing it must achieve, the voice, the length, and what not to do.", check: "Read it as the recipient would; check every fact against the thread; make sure the one thing is in the first two lines." },
      },
      prove: [
        { kind: "choose", scenario: "The draft apologises for a late payment that is not late.", stem: "What was missing from the brief?", options: ["Who the reader is.", "What it must not do.", "How long it should be."], answer: 1, why: "The tool apologises by reflex. \"Do not apologise\" removes it." },
        { kind: "choose", stem: "What is the best way to get a draft in your company's voice?", options: ["Ask for a professional, friendly tone.", "Paste one email you sent as an example.", "List the clichés and phrases it must avoid."], answer: 1, why: "One real example beats any description. The tool matches what it can see." },
        { kind: "choose", stem: "Which is the \"one thing\" in the Penrose reply?", options: ["To dispute the £1,540 they are chasing.", "To agree redelivery and tie payment to it.", "To explain the carrier's mistake with the delivery."], answer: 1, why: "Every email has one job. The draft is built around it; the rest is context." },
        { kind: "choose", scenario: "The first draft is right but too soft.", stem: "What do you do?", options: ["Firm it up by hand; the rest is fine.", "Reply: firmer on delivery, and shorter.", "Start again with a firmer, shorter brief."], answer: 1, why: "Module 3 again: fix the prompt. One line changes the tone and keeps everything else." },
        { kind: "choose", stem: "{{copilot|Why draft inside Outlook rather than a chat window?|Why attach the thread to {{tool}} before drafting?}}", options: ["{{copilot|Copilot in Outlook writes much better emails.|{{tool}} writes much better emails with a file.}}", "{{copilot|Copilot sees the thread; nothing is pasted.|{{tool}} reads what Marion wrote, not a guess.}}", "{{copilot|Drafts made there are saved, so none is lost.|Attached threads are saved, so none is lost.}}"], answer: 1, why: "{{copilot|Where the work happens. The thread is the material, and it is already there.|The thread is the material. Without it the draft answers an email the tool has not read.}}" },
      ],
    },
  },
};
