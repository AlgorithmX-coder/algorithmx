/* Props for the Outlook surfaces. Everything shown comes in through these:
 * the surfaces hold no course content and decide nothing. */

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
