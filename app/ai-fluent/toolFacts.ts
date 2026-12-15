import type { Tool, ToolFactTopic } from "@/app/ai-cleared/engine/types";

/* What each AI tool can do now, for the AI Fluent library's per-tool block
 * (the `toolFacts` Learn screen). This file changes every month; the lessons
 * do not. Re-check each line against its source and update `checked`.
 *
 * Rules for every line:
 *  - Taken only from a row marked confirmed in the December 2026 fact
 *    checks of the vendor notes (Microsoft; OpenAI, Anthropic and Google).
 *    Where the vendor's own pages disagree, the line says the safe thing.
 *  - No button name, menu path or limit that the vendor page does not give.
 *  - `uk`: "yes" only where the source names the UK or says worldwide;
 *    "no" where it excludes the UK or lists other countries only;
 *    "not-stated" where the source sets no country limit either way.
 *  - `plan`: which kind of plan has it, in plain words.
 *  - Plain British English, no dashes as punctuation, about 30 words at most. */

export type UkStatus = "yes" | "no" | "not-stated";

/* Which of the six things a "can" line belongs to (module 101). */
export type CanKind = "read" | "lookup" | "file" | "apps" | "remember" | "job";

export interface ToolFact {
  tool: Tool;
  topic: ToolFactTopic;
  can?: CanKind;
  /* The feature, in plain words. */
  feature: string;
  /* What it does for a worker, and the limit that matters. */
  detail: string;
  uk: UkStatus;
  /* Said after the UK mark, when the UK answer has a catch. */
  ukNote?: string;
  plan: string;
  source: string;
  checked: string;
}

export const FACTS_CHECKED = "15 December 2026";
const C = FACTS_CHECKED;

export const UK_LABEL: Record<UkStatus, string> = {
  yes: "In the UK",
  no: "Not in the UK",
  "not-stated": "No UK limit found",
};

export const CAN_LABEL: Record<CanKind, string> = {
  read: "Reads what you give it",
  lookup: "Looks things up",
  file: "Makes a finished file",
  apps: "Works inside your apps",
  remember: "Remembers how you like things",
  job: "Carries out a job",
};

export const TOOL_FACTS: ToolFact[] = [
  /* ---------------- Copilot ---------------- */
  {
    tool: "copilot",
    topic: "version",
    feature: "Three work labels",
    detail: "On a work account, the label under your name says which version you have: Copilot Chat (Basic), M365 Copilot (Basic) or M365 Copilot (Premium). What it can do depends on it.",
    uk: "not-stated",
    plan: "Work accounts",
    source: "https://support.microsoft.com/en-us/microsoft-365-copilot/what-copilot-license-do-i-have",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "version",
    feature: "The personal Copilot app",
    detail: "The updated personal app does not train on your chats. Work still stays out: your company's protection does not reach a personal account.",
    uk: "not-stated",
    plan: "Personal accounts",
    source: "https://support.microsoft.com/privacy/microsoft-copilot/activity-history",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "version",
    feature: "Claude models inside Copilot",
    detail: "Claude may now be in your model list. Your company can switch it off. It may be processed outside the UK.",
    uk: "yes",
    ukNote: "on by default since 9 December 2026 unless your company chose otherwise, from press reports of Microsoft's notice",
    plan: "Work accounts",
    source: "https://learn.microsoft.com/en-us/copilot/implement/copilot-anthropic-apps",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "read",
    feature: "Upload a file to Copilot Chat",
    detail: "Ask about a document you upload. Microsoft publishes no size limit and says to split very long documents.",
    uk: "not-stated",
    plan: "Every work label",
    source: "https://support.microsoft.com/microsoft-365-copilot/file-upload-in-microsoft-copilot",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "lookup",
    feature: "Copilot in Edge at work",
    detail: "Ask about, or summarise, the web page or PDF open in Edge. Not Office documents open in the browser. Your company can block it.",
    uk: "not-stated",
    plan: "Every work label",
    source: "https://support.microsoft.com/en-us/microsoft-copilot/using-microsoft-copilot-in-edge-at-work",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "apps",
    feature: "Copilot in Outlook",
    detail: "Ask about your inbox, calendar and meetings. It can draft, summarise, schedule, flag and set automatic replies.",
    uk: "not-stated",
    plan: "Every work label, the lowest included",
    source: "https://support.microsoft.com/en-us/outlook/copilot-outlook/chat-with-copilot-in-outlook",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "apps",
    feature: "Copilot in Word, Excel and PowerPoint",
    detail: "Drafts and summaries in Word, formulas and charts in Excel, decks in PowerPoint. The lowest label, Copilot Chat (Basic), gets nothing inside these apps.",
    uk: "not-stated",
    plan: "M365 Copilot (Basic) or (Premium)",
    source: "https://learn.microsoft.com/en-us/copilot/plan/copilot-overview",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "apps",
    feature: "Meeting recap in Teams",
    detail: "A recap with actions after a Teams meeting. It needs a saved transcript.",
    uk: "not-stated",
    plan: "The paid Copilot licence or Teams Premium",
    source: "https://learn.microsoft.com/en-us/microsoftteams/intelligent-recap-calls-meetings",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "file",
    feature: "A deck from a document or meeting",
    detail: "PowerPoint builds a deck from a document, an email, a meeting or a chat. Using your work files as the source needs Premium.",
    uk: "not-stated",
    plan: "M365 Copilot (Premium) for work sources",
    source: "https://techcommunity.microsoft.com/blog/microsoft-copilot-blog/whats-new-in-microsoft-copilot--november-2026/4576395",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "remember",
    feature: "Drafts that sound like you",
    detail: "Give Outlook your own drafting instructions once, and its drafts follow them.",
    uk: "not-stated",
    plan: "A work Copilot licence or a Microsoft 365 subscription",
    source: "https://support.microsoft.com/en-us/outlook/copilot-outlook/ask-copilot-to-make-email-drafts-sound-like-you",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "remember",
    feature: "Save a skill in Chat",
    detail: "Save a way of working as a skill and use it again.",
    uk: "not-stated",
    plan: "M365 Copilot (Premium) only",
    source: "https://support.microsoft.com/en-us/microsoft-365-copilot/create-edit-skills-copilot",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "job",
    feature: "Cowork",
    detail: "Hand over a whole job across your Microsoft apps. It asks before it sends, posts or changes things.",
    uk: "yes",
    ukNote: "all Microsoft 365 Copilot organisations worldwide",
    plan: "The paid licence, and your company must set a spending policy that covers you",
    source: "https://learn.microsoft.com/en-us/copilot/cowork/whats-new",
    checked: C,
  },
  {
    tool: "copilot",
    topic: "can",
    can: "job",
    feature: "Cowork on a personal account",
    detail: "The personal preview of Cowork is US and Canada only.",
    uk: "no",
    plan: "Personal plans",
    source: "https://support.microsoft.com/Microsoft-365-Copilot/ai-credits-and-limits-for-microsoft-365-subscriptions",
    checked: C,
  },

  /* ---------------- ChatGPT ---------------- */
  {
    tool: "chatgpt",
    topic: "version",
    feature: "Personal plans: Free, Go, Plus, Pro",
    detail: "Your chats may be used for training unless you turn it off. A thumbs rating can open the whole chat to training, even after you opt out.",
    uk: "not-stated",
    plan: "Personal plans",
    source: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "version",
    feature: "Business and Enterprise",
    detail: "Not used for training by default. These are the plans a company buys for its staff.",
    uk: "not-stated",
    plan: "Company plans",
    source: "https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "can",
    can: "read",
    feature: "Upload a file and ask",
    detail: "Free allows 3 uploads a day. OpenAI warns that scanned tables may not give exact values.",
    uk: "not-stated",
    plan: "Every plan, limited on Free",
    source: "https://help.openai.com/en/articles/8555545-file-uploads-faq",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "can",
    can: "lookup",
    feature: "Deep research",
    detail: "Reads many sources and writes a report with them listed. It can read your connected apps but never writes to them.",
    uk: "not-stated",
    plan: "Every plan, limited on Free and Go",
    source: "https://help.openai.com/en/articles/10500283-deep-research-faq",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "can",
    can: "file",
    feature: "Ask for the finished file",
    detail: "A document, spreadsheet, deck or PDF you can open. Set the effort to Medium or above for files.",
    uk: "not-stated",
    plan: "Eligible paid plans, not Free or Go",
    source: "https://learn.chatgpt.com/docs/whats-new/chat-and-work.md",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "can",
    can: "apps",
    feature: "Add-ins for Word, Excel, PowerPoint and Google Sheets",
    detail: "Work on the file in front of you. In Word, save a copy first.",
    uk: "yes",
    ukNote: "the Excel and Sheets add-in is available globally",
    plan: "Every plan, limited on Free and Go",
    source: "https://help.openai.com/en/articles/20001526-chatgpt-for-word",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "can",
    can: "remember",
    feature: "Custom instructions",
    detail: "Tell it once how you work and it uses that in every chat: 1,500 characters on Free and Go, 5,000 on the plans above.",
    uk: "not-stated",
    plan: "Every plan",
    source: "https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "can",
    can: "remember",
    feature: "Projects",
    detail: "Keep the files and instructions for one job, client or site together. Free holds 5 files a project.",
    uk: "not-stated",
    plan: "Every plan",
    source: "https://help.openai.com/en/articles/10169521-projects-in-chatgpt",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "can",
    can: "job",
    feature: "Computer Use",
    detail: "It operates apps on your Windows PC or Mac for you. On Windows it takes over the pointer and keyboard. Your company can block it.",
    uk: "yes",
    ukNote: "since 16 June 2026",
    plan: "Plan not stated by OpenAI",
    source: "https://learn.chatgpt.com/docs/changelog",
    checked: C,
  },

  /* ---------------- Claude ---------------- */
  {
    tool: "claude",
    topic: "version",
    feature: "Personal plans: Free, Pro, Max, Ultra",
    detail: "Anthropic's pages disagree on whether training starts on or off. Check the switch in Settings > Privacy.",
    uk: "not-stated",
    plan: "Personal plans",
    source: "https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training",
    checked: C,
  },
  {
    tool: "claude",
    topic: "version",
    feature: "Team and Enterprise",
    detail: "Not used for training by default. A thumbs rating sends the whole chat to Anthropic.",
    uk: "not-stated",
    plan: "Company plans",
    source: "https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training",
    checked: C,
  },
  {
    tool: "claude",
    topic: "can",
    can: "read",
    feature: "PDFs, photos and scans",
    detail: "In a PDF it reads the pictures on the first 100 pages; after that, text only. Keep files under 30 MB.",
    uk: "not-stated",
    plan: "Every plan",
    source: "https://support.claude.com/en/articles/8241126",
    checked: C,
  },
  {
    tool: "claude",
    topic: "can",
    can: "lookup",
    feature: "Web search and Research",
    detail: "Web search on every plan. Research runs many searches and writes a longer report with its sources; it needs web search on.",
    uk: "not-stated",
    plan: "Web search: every plan. Research: paid plans",
    source: "https://support.claude.com/en/articles/11088861",
    checked: C,
  },
  {
    tool: "claude",
    topic: "can",
    can: "file",
    feature: "Real Office and PDF files",
    detail: "Makes Word, Excel, PowerPoint and PDF files you can download. On by default, Free included.",
    uk: "not-stated",
    plan: "Every plan; existing Enterprise organisations may differ",
    source: "https://support.claude.com/en/articles/12111783",
    checked: C,
  },
  {
    tool: "claude",
    topic: "can",
    can: "apps",
    feature: "Claude in Word, Excel and Outlook",
    detail: "In Word it can show each edit as a tracked change, when that mode is on. In Excel it traces formula errors. The Outlook add-in never sends.",
    uk: "not-stated",
    plan: "Paid plans",
    source: "https://claude.com/docs/office-agents/word",
    checked: C,
  },
  {
    tool: "claude",
    topic: "can",
    can: "remember",
    feature: "Memory and Projects",
    detail: "Memory is on by default on personal plans; look at what it keeps now and then. A project holds files and instructions for one job. Free allows five projects.",
    uk: "not-stated",
    plan: "Every plan",
    source: "https://support.claude.com/en/articles/9517075",
    checked: C,
  },
  {
    tool: "claude",
    topic: "can",
    can: "job",
    feature: "Hand over a whole task",
    detail: "Claude plans the job, works through it and hands back files. Rolling out in stages, so two people on the same plan can see different screens.",
    uk: "not-stated",
    plan: "Paid plans",
    source: "https://support.claude.com/en/articles/16761823",
    checked: C,
  },

  /* ---------------- Gemini ---------------- */
  {
    tool: "gemini",
    topic: "version",
    feature: "Personal Google account",
    detail: "With History off, new chats do not train Google's AI unless you send feedback. They are still kept for about two months and people may review them.",
    uk: "not-stated",
    plan: "Personal accounts",
    source: "https://support.google.com/gemini/answer/13594961?hl=en-GB",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "version",
    feature: "Work account (Google Workspace)",
    detail: "Not reviewed by people or used for training, where Gemini is a core service of your company's edition. Some editions are not covered.",
    uk: "not-stated",
    plan: "Company plans",
    source: "https://support.google.com/gemini/answer/14620100?hl=en-GB",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "can",
    can: "read",
    feature: "Upload and ask",
    detail: "Up to 10 files a prompt, 100 MB each.",
    uk: "not-stated",
    plan: "Every account",
    source: "https://support.google.com/gemini/answer/14903178?hl=en-GB",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "can",
    can: "lookup",
    feature: "Deep Research",
    detail: "Searches many sources and writes a report with them listed.",
    uk: "not-stated",
    plan: "Every account, 18 and over; limits by plan",
    source: "https://support.google.com/gemini/answer/15719111?hl=en-GB",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "can",
    can: "file",
    feature: "A finished file in the chat",
    detail: "Ask for a document, sheet, deck or PDF, see it beside the chat and edit it there. Most formats on the web only.",
    uk: "not-stated",
    plan: "Every account",
    source: "https://workspaceupdates.googleblog.com/2026/10/create-preview-and-edit-files-directly-in-the-Gemini-app.html",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "can",
    can: "apps",
    feature: "Gemini in Gmail, Docs, Sheets and Drive",
    detail: "Email summaries and Help me write in Gmail, and help inside Docs, Sheets and Drive. All of it needs smart features switched on.",
    uk: "yes",
    ukNote: "but smart features are off by default in the UK: you or your admin must switch them on",
    plan: "Every account, 18 and over",
    source: "https://support.google.com/mail/answer/15604322?hl=en-GB",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "can",
    can: "apps",
    feature: "Gemini in Chrome",
    detail: "Ask about the page you have open in Chrome on a computer.",
    uk: "yes",
    ukNote: "on desktop since 14 July 2026",
    plan: "Plan not stated",
    source: "https://blog.google/products-and-platforms/products/chrome/were-expanding-gemini-in-chrome-to-users-in-the-uk/",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "can",
    can: "remember",
    feature: "Skills",
    detail: "Save a way of working and use it again. Skills in the Gemini app and skills in Workspace do not sync.",
    uk: "not-stated",
    plan: "Gemini app and Workspace accounts",
    source: "https://workspaceupdates.googleblog.com/2026/09/skills-gemini-app-workspace.html",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "can",
    can: "job",
    feature: "Tasks in Gemini",
    detail: "Background jobs in the Gemini app. Excluded in the UK, the EEA, Switzerland and Nigeria.",
    uk: "no",
    plan: "Personal accounts",
    source: "https://support.google.com/gemini/answer/17094507?hl=en-GB",
    checked: C,
  },
];

/* The lines for one tool on one or more topics, in file order. */
export function factsFor(tool: Tool, topics: readonly ToolFactTopic[]): ToolFact[] {
  return TOOL_FACTS.filter((f) => f.tool === tool && topics.includes(f.topic));
}

/* The UK mark as shown: the label, then the catch if there is one. */
export function ukText(f: Pick<ToolFact, "uk" | "ukNote">): string {
  return f.ukNote ? `${UK_LABEL[f.uk]}, ${f.ukNote}` : UK_LABEL[f.uk];
}
