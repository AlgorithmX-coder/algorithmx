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
  /* The UK tag the learner sees, in a few words. Shown only when there is
   * something to say: not in the UK, off by default in the UK, or a dated
   * UK start. A line with nothing to say shows no tag (see ukTag). */
  ukTag?: string;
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
    detail: "Claude may be in your model list: on by default since 9 December unless your company chose otherwise, say press reports. It may be processed outside the UK.",
    uk: "yes",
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
    ukTag: "In the UK since 16 June 2026",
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
    detail: "Email summaries and Help me write in Gmail, and help inside Docs, Sheets and Drive. All of it needs smart features, which you or your admin must switch on.",
    uk: "yes",
    ukTag: "Off by default in the UK",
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
    ukTag: "In the UK since 14 July 2026",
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
  /* ---------------- Reading files (module 103) ---------------- */
  {
    tool: "copilot",
    topic: "files",
    feature: "No published file limit",
    detail: "Microsoft publishes no size, page or file count for Copilot Chat. Its help pages say to split a very long document into parts.",
    uk: "not-stated",
    plan: "Work accounts",
    source: "https://support.microsoft.com/microsoft-365-copilot/file-upload-in-microsoft-copilot",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "files",
    feature: "Pictures inside PDFs",
    detail: "It reads text and images in PDFs, charts included. A PDF saved as a project file may lose its pictures: attach it to the chat instead.",
    uk: "not-stated",
    plan: "Not listed by plan",
    source: "https://help.openai.com/en/articles/8555545-file-uploads-faq",
    checked: C,
  },
  {
    tool: "chatgpt",
    topic: "files",
    feature: "Scans, photos and turned pages",
    detail: "Small, rotated or upside-down text is a weak point, and scanned tables may not give exact values. Check every figure against the page.",
    uk: "not-stated",
    plan: "Not listed by plan",
    source: "https://help.openai.com/en/articles/8400551-chatgpt-image-inputs-faq",
    checked: C,
  },
  {
    tool: "claude",
    topic: "files",
    feature: "Long PDFs",
    detail: "It reads text and pictures in PDFs up to 100 pages. From 101 to 1,000 pages it reads the text only.",
    uk: "not-stated",
    plan: "Not listed by plan",
    source: "https://support.claude.com/en/articles/8241126",
    checked: C,
  },
  {
    tool: "claude",
    topic: "files",
    feature: "Word and other documents",
    detail: "In Word files and other documents that are not PDFs it reads the text only. Pictures inside them are ignored.",
    uk: "not-stated",
    plan: "Not listed by plan",
    source: "https://support.claude.com/en/articles/8241126",
    checked: C,
  },
  {
    tool: "claude",
    topic: "files",
    feature: "Rotated or blurred images",
    detail: "Anthropic says it can make mistakes on low-quality, rotated or very small images. Turn a scan the right way up before it goes in.",
    uk: "not-stated",
    plan: "Not listed by plan",
    source: "https://platform.claude.com/docs/en/build-with-claude/vision",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "files",
    feature: "Large files",
    detail: "Google warns that with large files it may give an answer that misses connections or details. Ask what it read before you rely on it.",
    uk: "not-stated",
    plan: "Not listed by plan",
    source: "https://support.google.com/gemini/answer/14903178?hl=en-GB",
    checked: C,
  },
  {
    tool: "gemini",
    topic: "files",
    feature: "Which files it takes",
    detail: "Google says it takes most file types and gives no full list. If a file will not go in, save it as a PDF.",
    uk: "not-stated",
    plan: "Not listed by plan",
    source: "https://support.google.com/gemini/answer/14903178?hl=en-GB",
    checked: C,
  },
];

/* The lines for one tool on one or more topics, in file order. */
export function factsFor(tool: Tool, topics: readonly ToolFactTopic[]): ToolFact[] {
  return TOOL_FACTS.filter((f) => f.tool === tool && topics.includes(f.topic));
}

/* The UK tag as shown, or null when there is nothing to say: the footer
 * covers every other line once (the maker sets no UK limit). */
export function ukTag(f: Pick<ToolFact, "uk" | "ukTag">): string | null {
  if (f.uk === "no") return f.ukTag ?? UK_LABEL.no;
  return f.ukTag ?? null;
}

/* Said once, under the block, for every line without a tag. */
export const UK_FOOTER = "Unless a line says otherwise, the maker's page sets no UK limit. Your company can still switch any of it off.";

/* The one-line answer on each of the six rows (module 101), per tool. The
 * detail, plan and source open under it, from TOOL_FACTS. */
export const CAN_SUMMARY: Record<Tool, Record<CanKind, string>> = {
  copilot: {
    read: "Yes: upload a file to Copilot Chat.",
    lookup: "In Edge at work: the page or PDF you have open.",
    file: "Decks from a document or meeting; work sources need Premium.",
    apps: "Outlook on every label; Word, Excel, PowerPoint on paid labels.",
    remember: "Drafts in your own style; saved skills on Premium.",
    job: "Cowork, on the paid licence your company sets up.",
  },
  chatgpt: {
    read: "Yes: upload and ask; 3 uploads a day on Free.",
    lookup: "Deep research writes a report with its sources.",
    file: "Documents, sheets, decks and PDFs on paid plans.",
    apps: "Add-ins for Word, Excel, PowerPoint and Google Sheets.",
    remember: "Custom instructions and Projects, on every plan.",
    job: "Computer Use works your apps for you.",
  },
  claude: {
    read: "PDFs, photos and scans; pictures read on the first 100 pages.",
    lookup: "Web search on every plan; Research on paid plans.",
    file: "Word, Excel, PowerPoint and PDF files, Free included.",
    apps: "Word, Excel and Outlook add-ins on paid plans.",
    remember: "Memory and Projects on every plan.",
    job: "Hands back finished work on paid plans, rolling out.",
  },
  gemini: {
    read: "Up to 10 files a prompt, 100 MB each.",
    lookup: "Deep Research writes a report with its sources.",
    file: "Documents, sheets, decks and PDFs beside the chat.",
    apps: "Gmail, Docs, Sheets and Drive, once smart features are on.",
    remember: "Skills you save and use again.",
    job: "Not in the UK yet: Tasks are excluded here.",
  },
};
