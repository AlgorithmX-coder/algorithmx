/* Props for the Outlook surfaces. Everything shown comes in through these:
 * the surfaces hold no course content and decide nothing. */

import type { StopNote, ToolMessage } from "@/app/corporate-v2/tools/types";

/** Someone in the address book, the directory or a message header. */
export type Person = {
  name: string;
  address: string;
  /** Outside the firm: Outlook's external styling and MailTip apply. */
  external?: boolean;
  title?: string;
  department?: string;
  company?: string;
  office?: string;
  workPhone?: string;
  mobile?: string;
  /** Name of the person they report to (directory only). */
  manager?: string;
};

/** A recipient pill. Shows the name if there is one, else the address. */
export type Recipient = { id: string; name?: string; address: string; external?: boolean };

export type RecipientField = "to" | "cc" | "bcc";

/** An attachment chip: the name and the size exactly as Outlook prints it
 * (for example "24 KB"). */
export type MailAttachment = { id: string; name: string; size: string };

/** What the learner clicked inside a compose window, for "fix this line". */
export type ComposePick =
  /** A recipient pill: its name ("pill") or its × ("remove"). */
  | { kind: "recipient"; field: RecipientField; id: string; part: "pill" | "remove" }
  /** The "+N" at the end of a folded recipient line (N = `hidden`). */
  | { kind: "more"; field: RecipientField; hidden: number }
  /** The line's label (To, Cc, Bcc). */
  | { kind: "field"; field: RecipientField }
  /** An attachment chip: the file ("open") or its × ("remove"). */
  | { kind: "attachment"; id: string; part: "open" | "remove" }
  | { kind: "subject" }
  | { kind: "body"; line: number }
  | { kind: "from" };

export type ComposeDraft = {
  from: string;
  to: Recipient[];
  cc: Recipient[];
  bcc: Recipient[];
  /** Show the Bcc line from the start (else it appears when Bcc is pressed). */
  bccOpen?: boolean;
  subject: string;
  /** The body, one entry per paragraph or line. */
  body: string[];
  attachments: MailAttachment[];
  /** Text being typed in a recipient line, with Outlook's suggestion list
   * open under it (most recently used first, as Outlook orders them). */
  typing?: { field: RecipientField; text: string; suggestions: Recipient[]; active?: number };
  /** "Draft saved at 11:12" when shown. */
  savedAt?: string;
};

export type ComposeHandlers = {
  /** A pill, a line, an attachment or the subject was clicked. */
  onPick?: (p: ComposePick) => void;
  /** A suggestion was chosen from the list. */
  onSuggestion?: (field: RecipientField, r: Recipient) => void;
  /** Send pressed. Nothing is sent. */
  onSend?: () => void;
  onDiscard?: () => void;
  /** Bcc revealed with the Bcc button. */
  onShowBcc?: () => void;
  onPopOut?: () => void;
  /** With it the body is a text box the learner can type or paste into;
   * the whole text comes back on each change. */
  onBody?: (text: string) => void;
};

/** A link or a button in a message body, and where it really goes. The
 * address shows in Outlook's tooltip and the status line on hover; a click
 * goes back to the caller (onLink) and opens nothing. */
export type MailLink = {
  label: string;
  href: string;
  /** "button": a button the sender styled into an HTML email. "link" (default): a link in the text. */
  style?: "link" | "button";
};

/** One paragraph of a message body: text, or a link or button on its own line. */
export type MailPara = string | MailLink;

/** How a message was reported with Outlook's Report menu. */
export type ReportHow = "phishing" | "junk";

/** A message in a folder (Inbox, Sent Items). */
export type MailItem = {
  id: string;
  from: Person;
  to: Recipient[];
  cc?: Recipient[];
  subject: string;
  /** The list heading it sits under: "Today" (default), "Yesterday", "Last week". */
  group?: string;
  /** Shown in the list: "11:14", "Wed 11:30", "03/11/2026". */
  time: string;
  /** Shown on the message: "Thu 04/12/2026 11:14". */
  when: string;
  /** One entry per paragraph; a link or button sits on its own line. */
  body: MailPara[];
  attachments?: MailAttachment[];
  unread?: boolean;
};

export type MailFolder = "inbox" | "drafts" | "sent" | "deleted" | "junk" | "archive";

/* ---------- O2: Copilot in Outlook ----------
 * Drawn only when the surface's `tool` is "copilot". For ChatGPT, Claude
 * and Gemini the learner's tool is open in Edge instead, and Outlook shows
 * nothing of Copilot. */

/** Draft with Copilot's tone choices, in Outlook's own order. */
export type CopilotTone = "direct" | "neutral" | "casual" | "formal" | "poem";
export type CopilotLength = "short" | "medium" | "long";

/** Draft with Copilot inside a compose form (a new message or a reply). */
export type CopilotDraft = (
  /** The prompt box: what to draft, the suggested prompts while it is
   * empty, and the tone and length options. */
  | { stage: "prompt"; prompt: string; tone?: CopilotTone; length?: CopilotLength; suggestions?: string[] }
  /** Generate pressed: Copilot is writing. */
  | { stage: "generating"; prompt: string }
  /** What Copilot wrote, in the body (selected, as Outlook shows it), with
   * the prompt it came from and the box to keep, discard or refine it.
   * `refine` is the text typed into that box. */
  | { stage: "draft"; prompt: string; body: string[]; refine?: string }
) & {
  /** Why the last send was stopped, in the box the learner sent from (a
   * course line, not Outlook's; ComposerStop in tools/shared.tsx). */
  stop?: StopNote;
};

/** A refine choice under a generated draft. */
export type CopilotAdjust = { kind: "shorter" } | { kind: "longer" } | { kind: "tone"; tone: CopilotTone } | { kind: "custom"; text: string };

export type CopilotDraftHandlers = {
  /** "Help me write" in an empty body, or Copilot > Draft on the ribbon. */
  onOpen?: () => void;
  /** The prompt box closed with Escape or by a click elsewhere while empty. */
  onClose?: () => void;
  onPromptChange?: (v: string) => void;
  onTone?: (t: CopilotTone) => void;
  onLength?: (l: CopilotLength) => void;
  /** Generate (the arrow, or Enter). */
  onGenerate?: () => void;
  /** Keep it: the caller moves the draft into the body. */
  onKeep?: () => void;
  onDiscard?: () => void;
  /** Retry (Outlook's word for regenerate). */
  onRegenerate?: () => void;
  onRefineChange?: (v: string) => void;
  onAdjust?: (a: CopilotAdjust) => void;
  onFeedback?: (up: boolean) => void;
};

/** Summary by Copilot at the top of an open message. */
export type CopilotSummary = {
  /** "ready": the Summarize button; "loading": Copilot is reading the
   * thread; "shown": the summary card. */
  state: "ready" | "loading" | "shown";
  /** One entry per paragraph. **Name** is drawn bold and [n] becomes a
   * citation number pointing at the nth message of the thread. */
  paragraphs?: string[];
};

/** The Copilot pane at the right of Outlook. */
export type CopilotPaneState = {
  messages: ToolMessage[];
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  canSend: boolean;
  onNewChat?: () => void;
  /** Suggested prompts: under the composer while the chat is empty, then
   * as chips above it. */
  suggestions?: string[];
  onSuggestion?: (s: string) => void;
  /** What Copilot is looking at, shown as a chip in the composer: the open
   * message or the draft being written. */
  context?: { kind: "mail" | "draft"; label: string };
  placeholder?: string;
  /** A reply drawn as sentences (ToolMessage.sentences) can be picked. */
  onPickSentence?: (messageId: string, index: number) => void;
  onFeedback?: (messageId: string, up: boolean) => void;
  /** Why the last send was stopped, right above the composer (a course
   * line; ComposerStop in tools/shared.tsx). */
  stop?: StopNote;
};

export type OutlookCopilot = {
  /** Draft with Copilot in the compose form shown (new mail or reply). */
  draft?: CopilotDraft | null;
  draftHandlers?: CopilotDraftHandlers;
  /** Offer "Help me write" in an empty body (default true). */
  helpMeWrite?: boolean;
  /** Summary by Copilot for the open message. */
  summary?: CopilotSummary | null;
  onSummarize?: () => void;
  onSummaryClose?: () => void;
  /** A citation number in the summary was clicked. */
  onCite?: (n: number) => void;
  onSummaryFeedback?: (up: boolean) => void;
  /** The Copilot pane: open when set. */
  pane?: CopilotPaneState | null;
  /** The ribbon's Copilot button, Copilot > Chat, or the pane's close. */
  onPane?: (open: boolean) => void;
};
