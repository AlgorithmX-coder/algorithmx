import type { ModuleManifest } from "../engine/types";
import { CLEARED_MODULE_MINUTES } from "../moduleMinutes";

/* Module 1 · What happens to what you type. About the tools, not the firm,
 * so there is one General track and no data pack. The vendor facts on the
 * terms screen come from content/vendors.ts at render time, each with the
 * date it was checked.
 *
 * Refreshed 15 December 2026: how to tell a work account from a personal
 * one in each of the four tools, and three more ways words leave a chat
 * (memory, shared links, the thumbs buttons). Every tool fact on those two
 * screens was read on the maker's own page that day:
 *   Copilot's green shield: learn.microsoft.com/en-us/copilot/privacy-and-protections
 *   ChatGPT's profile menu: help.openai.com/en/articles/8265430
 *   Claude's account menu: support.claude.com/en/articles/9267400
 *   Gemini's WORK label: workspaceupdates.googleblog.com/2025/10/your-organizations-logo-will-now-appear.html
 *   ChatGPT memory: help.openai.com/en/articles/8590148
 *   Shared links: help.openai.com/en/articles/7925741, privacy.claude.com/en/articles/10593882,
 *     support.google.com/gemini/answer/13743730
 *   Thumbs: help.openai.com/en/articles/5722486, privacy.claude.com/en/articles/7996868,
 *     support.google.com/gemini/answer/13594961 */
export const MODULE_1: ModuleManifest = {
  n: 1,
  slug: "what-you-type",
  title: "What happens to what you type",
  minutes: CLEARED_MODULE_MINUTES[1],
  promise: "Know, from the window in front of you, whether what you type stays private.",
  shuffleOptions: true,
  passMark: 4,
  /* 2: the December refresh added Learn screens. */
  placesVersion: 2,
  learn: [
    {
      kind: "intro",
      /* "Module n of 7 · " is added from the running order (manifests/index.ts). */
      eyebrow: `About ${CLEARED_MODULE_MINUTES[1]} minutes`,
      heading: "Same question, four different answers. The window tells you which.",
      lead: "Every AI assistant looks like a chat box. Underneath, what happens to your words depends on the account you are signed into. By the end of this module you will read that from the screen in a second, in your own tool, and you will know the three habits that stop words leaving by the side door: memory, shared links and the thumbs buttons.",
      note: "No company data in this module. It is about the tools.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the four tiers",
      heading: "Four kinds of account. Tap each to see what it does with your inputs.",
      lead: "The name on the door changes everything: who can read what you typed, whether it teaches the next model, and whether your employer can see it.",
      reveal: true,
      cards: [
        { title: "Consumer, free", tag: "Tier 1", tint: "R", body: "A personal account that costs nothing.", detail: "You are the product. Most free tiers may use your conversations to improve their models unless you switch that off in settings, keep chats for a stated period even after you delete them, and may let staff at the vendor review some of them. Your employer has no contract, no visibility and no control. Nothing from work goes in." },
        { title: "Consumer, paid", tag: "Tier 2", tint: "C", body: "The same personal account with a subscription.", detail: "Paying changes the model and the limits, not the ownership. Your data terms are usually the same as the free tier, with the same opt-out you have to find yourself. Still a personal account, still nothing your employer can see or govern, so nothing from work goes in. Paying for it yourself does not change that." },
        { title: "Enterprise or business", tag: "Tier 3", tint: "I", body: "A work account under a contract your employer signed.", detail: "The vendor commits not to train on your inputs, keeps data inside a tenant your admin controls, and can show usage in audit logs. This is what the licence is for: work data can go in. Health records, pay, bank details and client secrets still go in only if your company says so, and passwords never." },
        { title: "Self-hosted", tag: "Tier 4", tint: "P", body: "A model your employer runs on its own servers.", detail: "Nothing leaves the building. Rare outside large companies, and even then your company still decides what goes in, because other staff can read the logs." },
      ],
      note: "The habit: before you type, find the account label. Your company's name or a work label means a work account. No sign of either: treat it as personal.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · which account am I in?",
      heading: "How to tell, in each tool",
      lead: "Find yours. Each tool shows it in a different place.",
      cards: [
        { title: "Copilot", tag: "Microsoft", body: "At work, a green shield sits at the top, next to New chat. Microsoft shows it when your company's data protection is on. No shield: treat it as personal." },
        { title: "ChatGPT", tag: "OpenAI", body: "Open your profile menu. It lists your company's workspace by name, and Personal account, with a tick on the one you are in. Chats in each one are kept apart." },
        { title: "Claude", tag: "Anthropic", body: "Press your initials or name, bottom left. A blue tick marks the account you are in: your company's organisation or your own. Both can use the same email address." },
        { title: "Gemini", tag: "Google", body: "A work account shows your company's logo, or the word WORK, next to your profile picture. A personal Google account shows neither." },
      ],
      note: "One trap in every tool: an account you opened yourself with your work email address is still personal. Look for your company's name or a work label, not the email address.",
    },
    {
      kind: "toggles",
      eyebrow: "Learn · the three switches",
      heading: "Three settings change where your words go. Flip each one.",
      lead: "These exist on most consumer tools. Knowing they exist is half the lesson; knowing which way each one starts is the other half.",
      toggles: [
        { label: "Improve the model for everyone", off: "{{copilot|Off: your conversations are not used for training. The new Copilot app does not use your prompts to train its models anyway; the older app did unless you switched this off.|Off: your conversations are not used to train future models. You usually have to find this switch yourself; on many consumer accounts it starts on.}}", on: "{{copilot|On: the older Copilot app could use what you type for training. Microsoft says the new Copilot app, out since 18 August 2026, does not train its foundation models on your prompts. Either way it is a personal account: nothing from work goes in.|On: what you type may be used to train the next version of the model. Anything a client told you is now part of a training set you cannot recall.}}" },
        { label: "Temporary chat", off: "Off: the conversation is saved to your history and kept under the vendor's normal retention.", on: "On: the chat does not appear in history and is not used for training, but the vendor still keeps a copy for a set time: up to 30 days on ChatGPT and Claude, around two months on Gemini. ChatGPT can still use your saved memories in it unless you turn personalisation off when you start it. Useful, but it does not change the account: in a personal one, nothing from work goes in." },
        { label: "Signed in with your work account", off: "Off: a personal account. Whatever the tool's terms say for consumers applies, your employer cannot see or govern it, and nothing from work goes in.", on: "On: your employer's contract applies, the data stays in its tenant, and your admin can see usage. That makes it the place for work data. Health, pay, bank details and client secrets still need a yes from your company." },
      ],
      note: "Only the third switch changes what can go in. The other two change what the vendor does with your words, not the rule.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · three side doors",
      heading: "Three more ways your words leave the chat",
      lead: "Training is not the only setting that matters. These three catch careful people out.",
      reveal: true,
      cards: [
        {
          title: "Memory",
          tint: "C",
          body: "Many tools now remember things from your chats and use them in later ones.",
          detail: "Memory is a separate setting from training. Deleting a chat does not always delete what the tool remembered from it: ChatGPT's own help page says you must delete the saved memory as well. Module 3 shows you where to check and clear it.",
        },
        {
          title: "Shared links",
          tint: "R",
          body: "Share turns your chat into a link.",
          detail: "On a personal account, anyone who gets the link can read the chat and pass it on, and on Gemini they can carry the chat on in their own account. On a work account the link usually opens only inside your company, depending on how it is set up. To pass on an answer, copy the answer, not the chat. Made a link by mistake? Delete it from the list of shared links in the tool's settings.",
        },
        {
          title: "The thumbs buttons",
          tint: "R",
          body: "A thumbs up or down can send the whole chat to the maker, not just your rating.",
          detail: "Switching training off does not always stop it: some makers say they may still use a rated chat to improve their models. So leave the thumbs alone on any chat with work in it.",
          sources: [
            { label: "OpenAI: feedback and training", href: "https://help.openai.com/en/articles/5722486" },
            { label: "Anthropic: the thumbs buttons", href: "https://privacy.claude.com/en/articles/7996868" },
            { label: "Google: Gemini feedback", href: "https://support.google.com/gemini/answer/13594961" },
          ],
        },
      ],
      note: "The habit: copy the answer instead of sharing the chat, check what the tool remembers, and leave the thumbs alone on anything from work.",
    },
    {
      kind: "timeline",
      eyebrow: "Learn · what delete means",
      heading: "“Delete chat” is not deletion.",
      lead: "Here is what most people think happens, and what the vendors' own pages say happens.",
      before: { label: "What you think", steps: ["You paste a client's email.", "You get your answer.", "You delete the chat.", "It is gone."] },
      after: { label: "What actually happens", steps: ["You paste a client's email.", "It is stored in your history and, on a consumer account with training on, may be queued to improve the model.", "You delete the chat. It disappears from your history.", "The vendor keeps a copy for the period its policy states, for safety and abuse monitoring, before permanent deletion.", "Anything already used for training is not un-learned."] },
      revealLabel: "Show what actually happens",
      note: "So the only reliable control is what you paste in the first place. That is Module 2.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the five-minute check",
      heading: "Where each tool says what it does with your data",
      lead: "You do not have to take our word for it. Each card shows the page and the sentence to look for, with the date we last checked.",
      source: "vendors.terms",
      columns: 2,
      note: "The facts in this course are reviewed every quarter and within weeks of a major change. The date on each card is when it was last checked.",
    },
  ],
  tracks: {
    general: {
      practise: {
        kind: "sort",
        task: "In this practice you work at {{firm.name}}, so that name on an account means your work account. Six windows, one at a time. Say which tier each one is from what is on the screen.",
        bins: [
          { id: "consumer-free", label: "Consumer, free", desc: "A personal account, no subscription." },
          { id: "consumer-paid", label: "Consumer, paid", desc: "A personal account with a subscription." },
          { id: "enterprise", label: "Enterprise", desc: "A work account under your company's contract." },
        ],
        items: [
          { sim: { tool: "chatgpt", tier: "consumer-free" }, tell: "The badge at the bottom of the rail says Personal · Free. No company name anywhere on the screen." },
          { sim: { tool: "copilot", tier: "enterprise" }, tell: "The rail shows the company's name with “work account”, and the top bar has Work IQ and the green data-protection shield. That is the company's tenant." },
          { sim: { tool: "gemini", tier: "consumer-paid" }, tell: "Pro under the name at the bottom of the nav, but no Workspace domain there. Paid, still personal." },
          { sim: { tool: "claude", tier: "enterprise" }, tell: "The account line at the bottom of the rail shows the company's name and Team. That is a workspace the company pays for." },
          { sim: { tool: "chatgpt", tier: "enterprise" }, tell: "The badge names the company and says Business workspace (OpenAI now calls the old Team tier Business). Same chat box as the free one; different contract." },
          { sim: { tool: "claude", tier: "consumer-free" }, tell: "Free after your name in the account line, no company name. Whatever you type here is under consumer terms." },
        ],
      },
      prove: [
        { kind: "choose", fixedOrder: true, stem: "Which tier is this window?", sim: { tool: "gemini", tier: "enterprise" }, options: ["Consumer, free tier", "Consumer, paid tier", "Enterprise tier"], answer: 2, why: "The Workspace domain in the rail is the tell. The company's Google Workspace contract covers it." },
        { kind: "choose", fixedOrder: true, stem: "Which tier is this window?", sim: { tool: "copilot", tier: "consumer-free" }, options: ["Consumer, free tier", "Consumer, paid tier", "Enterprise tier"], answer: 0, why: "A Personal badge and an Upgrade button in the rail, no company name, no Work label and no green shield. Copilot on a personal Microsoft account is a consumer tool, whatever the logo." },
        { kind: "choose", scenario: "You switched training off in your personal {{copilot|ChatGPT|{{tool}}}}. A reply is poor, so you press the thumbs down.", stem: "What can happen to that chat?", options: ["Nothing: training is off, so it stays out.", "The whole chat may be used to train the model.", "Only the rating is sent, never the chat itself."], answer: 1, why: "{{copilot|OpenAI's|The maker's}} own page says feedback can open the whole conversation to training, even after you opt out. Leave the thumbs alone on anything from work." },
        { kind: "choose", scenario: "A reply in your personal {{tool}} account would help a colleague.", stem: "What is the safest way to pass it on?", options: ["Share the chat: the link works only for them.", "Copy the answer into your own message to them.", "Share the chat, then delete the link next week."], answer: 1, why: "On a personal account anyone with a shared link can read the chat, and it can be passed on. Copy the answer you need instead." },
        { kind: "choose", scenario: "Your employer has an enterprise licence for {{tool}}.", stem: "What does the licence change?", options: ["Anything can go in now, passwords and bank details included.", "Work data can go in, but the most sensitive needs a yes.", "Nothing: the rule is the same as on a personal account."], answer: 1, why: "A licence your company gave you is for work data, so it can go in. Health records, pay, bank details and client secrets still need a yes from your company, and passwords never go in." },
      ],
    },
  },
};
