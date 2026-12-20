/* The simulated mailbox behind the Outlook app: folders, messages, contacts
 * and the seeded "someone writes back" rules. Pure: no React, no DOM, no
 * clock (callers pass `now`). Safe to import from the Do-it checks.
 *
 * Addresses use the reserved .example domains, as v1 Desk Ready does, so
 * nothing here can ever reach a real inbox. */

export const DOMAIN = "northfieldsupplies.example";

export interface Person {
  name: string;
  address: string;
}

/** The learner's own mailbox. */
export const ME: Person = { name: "Jordan Miles", address: `jordan.miles@${DOMAIN}` };

export const SIGNATURE = "Jordan Miles\nOffice Administrator | Northfield Supplies\n01632 960 409";

/** Saved signatures, as Settings > Accounts > Signatures keeps them in the
 * new Outlook: each has a name, and the boxes at the bottom choose which
 * one goes on new messages and which on replies and forwards. */
export interface Signature {
  name: string;
  text: string;
}
export interface Signatures {
  list: Signature[];
  /** The name of the one added to new messages, or null for none. */
  onNew: string | null;
  /** The name of the one added to replies and forwards, or null for none. */
  onReply: string | null;
}

/** The signature IT set up on Jordan's first day: on everything. */
export const DEFAULT_SIGS: Signatures = { list: [{ name: "Jordan Miles", text: SIGNATURE }], onNew: "Jordan Miles", onReply: "Jordan Miles" };

/** The signatures a mailbox has (a mailbox from before Settings had them uses the default). */
export function sigsOf(m: Pick<MailState, "sigs">): Signatures {
  return m.sigs ?? DEFAULT_SIGS;
}

/** The signature text Outlook adds to a new message, or to a reply or forward ("" for none). */
export function sigFor(m: Pick<MailState, "sigs">, mode: ComposeMode): string {
  const s = sigsOf(m);
  const name = mode === "new" ? s.onNew : s.onReply;
  return (name && s.list.find((x) => x.name === name)?.text) || "";
}

/** Save one signature (new, or replacing `orig`), and choose where it goes.
 * Unticking a box only takes the signature off where it was the one used. */
export function saveSignature(m: Pick<MailState, "sigs">, orig: string | null, sig: Signature, forNew: boolean, forReply: boolean): { sigs: Signatures; error?: string } {
  const s = sigsOf(m);
  const name = sig.name.trim();
  if (!name) return { sigs: s, error: "Give your signature a name." };
  if (s.list.some((x) => x.name.toLowerCase() === name.toLowerCase() && x.name !== orig)) return { sigs: s, error: `You already have a signature called ${name}. Give this one a different name.` };
  const text = sig.text.replace(/\r\n/g, "\n").replace(/\s+$/, "");
  const list = orig !== null && s.list.some((x) => x.name === orig) ? s.list.map((x) => (x.name === orig ? { name, text } : x)) : [...s.list, { name, text }];
  const was = (v: string | null) => (v !== null && v === orig ? name : v);
  const onNew = forNew ? name : was(s.onNew) === name ? null : was(s.onNew);
  const onReply = forReply ? name : was(s.onReply) === name ? null : was(s.onReply);
  return { sigs: { list, onNew, onReply } };
}

/** Take a signature away (and off wherever it was used). */
export function deleteSignature(m: Pick<MailState, "sigs">, name: string): Signatures {
  const s = sigsOf(m);
  return { list: s.list.filter((x) => x.name !== name), onNew: s.onNew === name ? null : s.onNew, onReply: s.onReply === name ? null : s.onReply };
}

export interface Attachment {
  id: string;
  name: string;
  /** Text content (a .txt file). */
  content?: string;
  /** Size for files with no real content. */
  bytes?: number;
  /** Lines the simple previewer shows for a PDF, Word or Excel file. */
  preview?: string;
  /** Where it came from on this computer, when attached from a file. */
  path?: string;
  /** A link to a file in OneDrive or a team library, not a copy of it:
   * who the link works for, set from the chip's Manage access. */
  cloud?: { access: CloudAccess };
}

/** Who an Outlook cloud attachment's link works for. */
export type CloudAccess = "recipientsEdit" | "recipientsView" | "orgEdit" | "orgView";
export const CLOUD_ACCESS_LABEL: Record<CloudAccess, string> = {
  recipientsEdit: "Recipients can edit",
  recipientsView: "Recipients can view",
  orgEdit: "Anyone in my organisation can edit",
  orgView: "Anyone in my organisation can view",
};

export interface MailLink {
  id: string;
  /** What the email shows. */
  text: string;
  /** Where it really goes (shown on hover). */
  href: string;
  /** False for a scam's link. Clicking any link is recorded; none navigates. */
  safe: boolean;
  /** A page on the practice web this link really opens in Edge (a lookalike
   *  sign-in page, a courier's tracking page). Without it nothing opens. */
  opens?: string;
}

export type ComposeMode = "new" | "reply" | "replyAll" | "forward";

export interface Message {
  id: string;
  folder: string;
  from: Person;
  to: Person[];
  cc: Person[];
  bcc: Person[];
  subject: string;
  /** Plain text of the whole body: what you wrote, the signature and any
   * quoted original. Links are written [[link:id]] and shown as links. */
  body: string;
  /** Only the part the sender typed (no signature, no quoted original). */
  ownBody?: string;
  /** Formatted body for messages written in this Outlook. */
  html?: string;
  time: number;
  unread: boolean;
  flagged: boolean;
  pinned: boolean;
  category?: string;
  attachments: Attachment[];
  inReplyTo?: string;
  forwardOf?: string;
  reported?: "phishing" | "junk";
  /** From outside Northfield Supplies. */
  external: boolean;
  /** Focused (true) or Other (false) in the Inbox. */
  focused: boolean;
  links?: MailLink[];
  /** Link ids the learner clicked. */
  clicked?: string[];
  /** Folder it was in before Delete / Report / Archive moved it. */
  movedFrom?: string;
  /** For drafts: what kind of message it is and what it answers. */
  draft?: { mode: ComposeMode; sourceId?: string; savedAt: number; held?: boolean };
  /** A meeting invitation, or an answer to one (see cal.ts). */
  invite?: { eventId: string; kind: import("./cal").InviteKind };
}

export interface Folder {
  id: string;
  name: string;
  parent: string | null;
  system?: boolean;
}

export interface Contact extends Person {
  /** When you last wrote to or heard from them (ms): suggestions sort by it. */
  lastUsed: number;
  /** The line under the name, e.g. "Warehouse Supervisor". */
  detail?: string;
}

/** A seeded answer: when a sent message matches `when`, `reply` arrives
 * `delayMs` later. Data only, so it survives being stored. */
export interface ReplyRule {
  id: string;
  when: {
    /** Any of To / Cc / Bcc, matched without case. */
    to?: string;
    subjectIncludes?: string;
    bodyIncludes?: string;
    /** true: any attachment; a string: an attachment whose name contains it. */
    attachment?: boolean | string;
    /** Only a reply to (or forward of) this message. */
    inReplyTo?: string;
    /** Only when `to` is the one and only recipient (a plain Reply, not Reply all). */
    toOnly?: boolean;
    /** Only a forward (true) or only not a forward (false). */
    forward?: boolean;
  };
  delayMs: number;
  reply: { id?: string; from: Person; subject?: string; body: string; attachments?: Attachment[]; to?: Person[]; cc?: Person[] };
  /** Fire only once (default). */
  once?: boolean;
  fired?: number;
}

export interface Pending {
  ruleId: string;
  dueAt: number;
  message: Message;
  /** The lesson step it was sent on (see stepMark.ts). */
  step?: string;
}

export interface MailState {
  v: 1;
  folders: Folder[];
  messages: Message[];
  contacts: Contact[];
  rules: ReplyRule[];
  pending: Pending[];
  nextId: number;
  /** Settings > Accounts > Signatures. Left out: the default (DEFAULT_SIGS). */
  sigs?: Signatures;
  /** The calendar: events and other people's busy times (see cal.ts). */
  cal?: import("./cal").CalState;
  /** To Do's tasks (see todo.ts). Left out until the first task is added. */
  todo?: import("./todo").TodoState;
}

/* ---------- folders ---------- */

export const F = {
  inbox: "inbox",
  drafts: "drafts",
  sent: "sent",
  deleted: "deleted",
  junk: "junk",
  archive: "archive",
} as const;

export const SYSTEM_FOLDERS: Folder[] = [
  { id: F.inbox, name: "Inbox", parent: null, system: true },
  { id: F.drafts, name: "Drafts", parent: null, system: true },
  { id: F.sent, name: "Sent Items", parent: null, system: true },
  { id: F.deleted, name: "Deleted Items", parent: null, system: true },
  { id: F.junk, name: "Junk Email", parent: null, system: true },
  { id: F.archive, name: "Archive", parent: null, system: true },
];

export const FAVOURITES = [F.inbox, F.sent, F.drafts];

export function folderName(m: MailState, id: string): string {
  return m.folders.find((f) => f.id === id)?.name ?? id;
}

/** A folder id from an id or a name ("Deliveries", "Junk Email"), any case. */
export function folderId(m: MailState, idOrName: string): string | undefined {
  const low = idOrName.trim().toLowerCase();
  return (m.folders.find((f) => f.id === idOrName) ?? m.folders.find((f) => f.name.toLowerCase() === low))?.id;
}

/** Folders in the order the folder pane draws them, with their depth. */
export function folderTree(m: MailState): { folder: Folder; depth: number }[] {
  const out: { folder: Folder; depth: number }[] = [];
  const kids = (p: string | null) => {
    const list = m.folders.filter((f) => f.parent === p);
    const sys = SYSTEM_FOLDERS.map((s) => list.find((f) => f.id === s.id)).filter(Boolean) as Folder[];
    const mine = list.filter((f) => !f.system).sort((a, b) => a.name.localeCompare(b.name, "en-GB", { sensitivity: "base" }));
    return p === null ? [...sys, ...mine] : mine;
  };
  const walk = (p: string | null, depth: number) => {
    for (const f of kids(p)) {
      out.push({ folder: f, depth });
      walk(f.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

/** The number the folder pane shows: unread count, or for Drafts the total. */
export function folderCount(m: MailState, id: string): number {
  if (id === F.drafts) return m.messages.filter((x) => x.folder === id).length;
  if (id === F.sent || id === F.deleted) return 0;
  return m.messages.filter((x) => x.folder === id && x.unread).length;
}

export function unreadInbox(m: MailState): number {
  return m.messages.filter((x) => x.folder === F.inbox && x.unread).length;
}

/* ---------- people ---------- */

export const isExternal = (address: string) => !address.trim().toLowerCase().endsWith(`@${DOMAIN}`);

export const isValidAddress = (a: string) => /^[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+$/.test(a.trim());

const sameAddr = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function initials(p: Person): string {
  const words = (p.name || p.address).replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

const AVATAR = ["#0F6CBD", "#8764B8", "#C239B3", "#CA5010", "#498205", "#038387", "#986F0B", "#4F6BED", "#D13438", "#00727A", "#5C2E91", "#8E562E"];
/** A stable avatar colour per person, as Outlook gives each sender one. */
export function avatarColour(p: Person): string {
  let h = 0;
  for (const c of p.address.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR[h % AVATAR.length];
}

/** Recipient suggestions for what is typed in To / Cc / Bcc: names or
 * addresses that start with it (or a word in the name that does), most
 * recently used first, leaving out people already added. */
export function suggest(contacts: Contact[], query: string, exclude: string[] = [], limit = 6): Contact[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const skip = new Set(exclude.map((x) => x.toLowerCase()));
  return contacts
    .filter((c) => !skip.has(c.address.toLowerCase()))
    .filter((c) => {
      const name = c.name.toLowerCase();
      return name.startsWith(q) || name.split(/\s+/).some((w) => w.startsWith(q)) || c.address.toLowerCase().startsWith(q);
    })
    .sort((a, b) => b.lastUsed - a.lastUsed || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** Turn what was typed into a person: a contact's name or address, or a
 * bare address. "Sarah Patel <sarah.patel@...>" works too. */
export function resolveTyped(contacts: Contact[], typed: string): Person | null {
  const t = typed.trim().replace(/[;,]+$/, "").trim();
  if (!t) return null;
  const angle = /^(.*)<([^>]+)>$/.exec(t);
  if (angle) return { name: angle[1].trim() || angle[2].trim(), address: angle[2].trim() };
  const hit = contacts.find((c) => sameAddr(c.address, t)) ?? contacts.find((c) => c.name.toLowerCase() === t.toLowerCase());
  if (hit) return { name: hit.name, address: hit.address };
  return { name: t, address: t };
}

/* ---------- reading ---------- */

/** Messages in a folder, newest first, pinned ones on top (Inbox tabs
 * filter Focused / Other). */
export function listMessages(m: MailState, folder: string, tab?: "focused" | "other"): Message[] {
  return m.messages
    .filter((x) => x.folder === folder && (folder !== F.inbox || !tab || (tab === "focused" ? x.focused : !x.focused)))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.time - a.time);
}

/** Outlook search: every word must appear in the sender, recipients,
 * subject, body or an attachment name. Case does not matter. */
export function searchMail(m: MailState, query: string, folder?: string): Message[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return m.messages
    .filter((x) => !folder || x.folder === folder)
    .filter((x) => {
      const hay = [x.from.name, x.from.address, ...x.to.map((p) => `${p.name} ${p.address}`), ...x.cc.map((p) => `${p.name} ${p.address}`), x.subject, plainBody(x), ...x.attachments.map((a) => a.name)]
        .join("\n")
        .toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => b.time - a.time);
}

/** The body with link markers replaced by their text. */
export function plainBody(x: Pick<Message, "body" | "links">): string {
  return x.body.replace(/\[\[link:([^\]]+)\]\]/g, (_, id: string) => x.links?.find((l) => l.id === id)?.text ?? "");
}

/** The first line or so of a message for the list. */
export function previewLine(x: Message): string {
  const own = x.ownBody ?? plainBody(x);
  return own.replace(/\s+/g, " ").trim().slice(0, 160);
}

export type DateGroup = { label: string; items: Message[] };

const dayStart = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Group a newest-first list the way the message list does: Pinned, Today,
 * Yesterday, then the days of this week by name, Last week, Older. */
export function groupByDate(list: Message[], now: number): DateGroup[] {
  const today = dayStart(now);
  const DAY = 86_400_000;
  const weekday = (new Date(now).getDay() + 6) % 7; // Monday = 0
  const weekStart = today - weekday * DAY;
  const lastWeekStart = weekStart - 7 * DAY;
  const label = (x: Message) => {
    if (x.pinned) return "Pinned";
    const d = dayStart(x.time);
    if (d >= today) return "Today";
    if (d >= today - DAY) return "Yesterday";
    if (d >= weekStart) return new Date(x.time).toLocaleDateString("en-GB", { weekday: "long" });
    if (d >= lastWeekStart) return "Last week";
    if (new Date(x.time).getMonth() === new Date(now).getMonth() && new Date(x.time).getFullYear() === new Date(now).getFullYear()) return "Earlier this month";
    return "Older";
  };
  const out: DateGroup[] = [];
  for (const x of list) {
    const l = label(x);
    const g = out.find((o) => o.label === l);
    if (g) g.items.push(x);
    else out.push({ label: l, items: [x] });
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The time in the message list: 09:14 today, "Mon 16:55" this week,
 * 23/11/2026 before that. */
export function listTime(t: number, now: number): string {
  const d = new Date(t);
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (dayStart(t) === dayStart(now)) return hm;
  if (dayStart(now) - dayStart(t) < 7 * 86_400_000) return `${d.toLocaleDateString("en-GB", { weekday: "short" })} ${hm}`;
  return d.toLocaleDateString("en-GB");
}

/** "Mon 30/11/2026 09:14", as the reading pane shows it. */
export function fullTime(t: number): string {
  const d = new Date(t);
  return `${d.toLocaleDateString("en-GB", { weekday: "short" })} ${d.toLocaleDateString("en-GB")} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "Monday, 30 November 2026 09:14", as a quoted header writes it. */
export function longTime(t: number): string {
  const d = new Date(t);
  return `${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^(\w+) /, "$1, ")} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const fmtPeople = (ps: Person[]) => ps.map((p) => `${p.name} <${p.address}>`).join("; ");

export function sizeOf(a: Attachment): number {
  if (typeof a.bytes === "number") return a.bytes;
  // A workbook from the practice Excel: the size a real .xlsx would be (as File Explorer shows).
  if (a.content?.startsWith('{"app":"practice-excel"')) return Math.round(8_704 + a.content.length * 0.22);
  return new TextEncoder().encode(a.content ?? "").length;
}

export function fmtSize(a: Attachment): string {
  const b = sizeOf(a);
  if (b < 1024) return `${b} bytes`;
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

/* ---------- writing: reply, reply all, forward ---------- */

const RE = /^(re|fw|fwd)\s*:\s*/i;

export function replySubject(subject: string): string {
  return /^re\s*:/i.test(subject) ? subject : `RE: ${subject.replace(RE, (m) => (/^fwd?/i.test(m) ? m : ""))}`;
}
export function forwardSubject(subject: string): string {
  return /^fwd?\s*:/i.test(subject) ? subject : `FW: ${subject}`;
}

/** The quoted original under the divider. */
export function quoteOf(x: Message): string {
  const lines = [`From: ${x.from.name} <${x.from.address}>`, `Sent: ${longTime(x.time)}`, `To: ${fmtPeople(x.to)}`];
  if (x.cc.length) lines.push(`Cc: ${fmtPeople(x.cc)}`);
  lines.push(`Subject: ${x.subject}`, "", plainBody(x));
  return lines.join("\n");
}

export interface DraftSeed {
  mode: ComposeMode;
  sourceId?: string;
  to: Person[];
  cc: Person[];
  subject: string;
  attachments: Attachment[];
  quote: string;
}

/** Who a reply, reply all or forward goes to, its subject and what it
 * carries. Your own address is never added. */
export function draftFor(mode: ComposeMode, source: Message | undefined, me: Person = ME, newId: (p: string) => string = (p) => `${p}${Math.random().toString(36).slice(2, 8)}`): DraftSeed {
  if (!source || mode === "new") return { mode: "new", to: [], cc: [], subject: "", attachments: [], quote: "" };
  const notMe = (p: Person) => !sameAddr(p.address, me.address);
  const uniq = (ps: Person[]) => ps.filter((p, i) => ps.findIndex((q) => sameAddr(q.address, p.address)) === i);
  const fromMe = sameAddr(source.from.address, me.address);
  if (mode === "forward") {
    return {
      mode,
      sourceId: source.id,
      to: [],
      cc: [],
      subject: forwardSubject(source.subject),
      attachments: source.attachments.map((a) => ({ ...a, id: newId("a") })),
      quote: quoteOf(source),
    };
  }
  const first = fromMe ? source.to : [source.from];
  const to = mode === "replyAll" ? uniq([...first, ...(fromMe ? [] : source.to)].filter(notMe)) : first.filter(notMe).slice(0, fromMe ? undefined : 1);
  const cc = mode === "replyAll" ? uniq(source.cc.filter(notMe)).filter((p) => !to.some((q) => sameAddr(q.address, p.address))) : [];
  return { mode, sourceId: source.id, to: to.length ? to : [source.from], cc, subject: replySubject(source.subject), attachments: [], quote: quoteOf(source) };
}

/** True when what you wrote mentions an attachment ("attached", "see
 * attachment", "I've enclosed"). */
export function mentionsAttachment(text: string): boolean {
  return /\b(attach(ed|ing|ment|ments)?|enclosed)\b/i.test(text);
}

/* ---------- the reducer ---------- */

export type MailAction =
  | { type: "markRead"; ids: string[]; unread: boolean }
  | { type: "flag"; ids: string[]; on: boolean }
  | { type: "pin"; ids: string[]; on: boolean }
  | { type: "move"; ids: string[]; to: string }
  /** To Deleted Items, or for good when already there. */
  | { type: "delete"; ids: string[] }
  | { type: "report"; ids: string[]; as: "phishing" | "junk" }
  | { type: "notJunk"; ids: string[] }
  | { type: "createFolder"; name: string; parent?: string | null }
  | { type: "renameFolder"; id: string; name: string }
  | { type: "deleteFolder"; id: string }
  | { type: "emptyFolder"; id: string }
  | { type: "saveDraft"; draft: Message }
  | { type: "discardDraft"; id: string }
  /** `only`: the ids of the rules that may answer this one (a lesson step's
   *  own colleagues); left out, any rule may. */
  | { type: "send"; message: Message; now: number; only?: string[] }
  | { type: "receive"; message: Message }
  | { type: "tick"; now: number }
  | { type: "clickLink"; id: string; linkId: string }
  | { type: "addContacts"; contacts: Contact[] }
  | { type: "setSignatures"; sigs: Signatures };

export interface MailResult {
  mail: MailState;
  ok: boolean;
  error?: string;
  /** Ids made or touched, in order (new folder, delivered messages...). */
  ids: string[];
}

const fail = (mail: MailState, error: string): MailResult => ({ mail, ok: false, error, ids: [] });

function patchMsgs(m: MailState, ids: string[], fn: (x: Message) => Message | null): MailState {
  const set = new Set(ids);
  const messages: Message[] = [];
  for (const x of m.messages) {
    if (!set.has(x.id)) messages.push(x);
    else {
      const y = fn(x);
      if (y) messages.push(y);
    }
  }
  return { ...m, messages };
}

function descendantsOf(m: MailState, id: string): string[] {
  const out: string[] = [];
  const walk = (p: string) => {
    for (const f of m.folders.filter((x) => x.parent === p)) {
      out.push(f.id);
      walk(f.id);
    }
  };
  walk(id);
  return out;
}

/** Does a sent message trigger a rule? */
export function ruleMatches(rule: ReplyRule, sent: Message): boolean {
  const w = rule.when;
  if (rule.once !== false && rule.fired) return false;
  const all = [...sent.to, ...sent.cc, ...sent.bcc];
  if (w.to && !all.some((p) => sameAddr(p.address, w.to!))) return false;
  if (w.subjectIncludes && !sent.subject.toLowerCase().includes(w.subjectIncludes.toLowerCase())) return false;
  if (w.bodyIncludes && !(sent.ownBody ?? sent.body).toLowerCase().includes(w.bodyIncludes.toLowerCase())) return false;
  if (w.attachment === true && !sent.attachments.length) return false;
  if (typeof w.attachment === "string" && !sent.attachments.some((a) => a.name.toLowerCase().includes((w.attachment as string).toLowerCase()))) return false;
  if (w.inReplyTo && sent.inReplyTo !== w.inReplyTo && sent.forwardOf !== w.inReplyTo) return false;
  if (w.toOnly && (all.length !== 1 || !w.to)) return false;
  if (w.forward === true && !sent.forwardOf) return false;
  if (w.forward === false && sent.forwardOf) return false;
  return true;
}

export function applyMail(m: MailState, a: MailAction): MailResult {
  switch (a.type) {
    case "markRead":
      return { mail: patchMsgs(m, a.ids, (x) => ({ ...x, unread: a.unread })), ok: true, ids: a.ids };
    case "flag":
      return { mail: patchMsgs(m, a.ids, (x) => ({ ...x, flagged: a.on })), ok: true, ids: a.ids };
    case "pin":
      return { mail: patchMsgs(m, a.ids, (x) => ({ ...x, pinned: a.on })), ok: true, ids: a.ids };
    case "move": {
      if (!m.folders.some((f) => f.id === a.to)) return fail(m, "That folder can't be found.");
      return {
        mail: patchMsgs(m, a.ids, (x) => (x.folder === a.to ? x : { ...x, folder: a.to, movedFrom: x.folder, pinned: a.to === F.deleted || a.to === F.junk ? false : x.pinned })),
        ok: true,
        ids: a.ids,
      };
    }
    case "delete": {
      const forever = new Set(m.messages.filter((x) => a.ids.includes(x.id) && x.folder === F.deleted).map((x) => x.id));
      const mail = patchMsgs(m, a.ids, (x) => (forever.has(x.id) ? null : { ...x, folder: F.deleted, movedFrom: x.folder, pinned: false }));
      return { mail, ok: true, ids: a.ids };
    }
    case "report":
      return { mail: patchMsgs(m, a.ids, (x) => ({ ...x, folder: F.junk, movedFrom: x.folder, reported: a.as, pinned: false, unread: false })), ok: true, ids: a.ids };
    case "notJunk":
      return { mail: patchMsgs(m, a.ids, (x) => ({ ...x, folder: x.movedFrom && x.movedFrom !== F.junk ? x.movedFrom : F.inbox, movedFrom: F.junk })), ok: true, ids: a.ids };
    case "createFolder": {
      const name = a.name.trim();
      if (!name) return fail(m, "Type a name for the folder.");
      const parent = a.parent ?? null;
      if (m.folders.some((f) => f.parent === parent && f.name.toLowerCase() === name.toLowerCase())) return fail(m, `A folder called ${name} already exists here. Try a different name.`);
      const id = `f${m.nextId}`;
      return { mail: { ...m, nextId: m.nextId + 1, folders: [...m.folders, { id, name, parent }] }, ok: true, ids: [id] };
    }
    case "renameFolder": {
      const f = m.folders.find((x) => x.id === a.id);
      const name = a.name.trim();
      if (!f) return fail(m, "That folder can't be found.");
      if (f.system) return fail(m, `${f.name} is a standard folder, so it keeps its name.`);
      if (!name) return fail(m, "Type a name for the folder.");
      if (m.folders.some((x) => x.id !== f.id && x.parent === f.parent && x.name.toLowerCase() === name.toLowerCase())) return fail(m, `A folder called ${name} already exists here. Try a different name.`);
      return { mail: { ...m, folders: m.folders.map((x) => (x.id === f.id ? { ...x, name } : x)) }, ok: true, ids: [f.id] };
    }
    case "deleteFolder": {
      const f = m.folders.find((x) => x.id === a.id);
      if (!f) return fail(m, "That folder can't be found.");
      if (f.system) return fail(m, `${f.name} is a standard folder, so it can't be deleted.`);
      const gone = new Set([f.id, ...descendantsOf(m, f.id)]);
      return {
        mail: { ...m, folders: m.folders.filter((x) => !gone.has(x.id)), messages: m.messages.map((x) => (gone.has(x.folder) ? { ...x, folder: F.deleted, movedFrom: x.folder } : x)) },
        ok: true,
        ids: [f.id],
      };
    }
    case "emptyFolder":
      return { mail: { ...m, messages: m.messages.filter((x) => x.folder !== a.id) }, ok: true, ids: [] };
    case "saveDraft": {
      const d: Message = { ...a.draft, folder: F.drafts, unread: false };
      const has = m.messages.some((x) => x.id === d.id);
      return { mail: { ...m, messages: has ? m.messages.map((x) => (x.id === d.id ? d : x)) : [d, ...m.messages] }, ok: true, ids: [d.id] };
    }
    case "discardDraft":
      return { mail: { ...m, messages: m.messages.filter((x) => !(x.id === a.id && x.folder === F.drafts)) }, ok: true, ids: [a.id] };
    case "send": {
      const sent: Message = { ...a.message, folder: F.sent, unread: false, time: a.now, draft: undefined };
      delete sent.draft;
      const messages = [sent, ...m.messages.filter((x) => x.id !== sent.id)];
      // Everyone you write to becomes a recent contact.
      let contacts = m.contacts;
      for (const p of [...sent.to, ...sent.cc, ...sent.bcc]) {
        const i = contacts.findIndex((c) => sameAddr(c.address, p.address));
        if (i >= 0) contacts = contacts.map((c, k) => (k === i ? { ...c, lastUsed: a.now } : c));
        else if (isValidAddress(p.address)) contacts = [...contacts, { ...p, lastUsed: a.now }];
      }
      // Seeded answers.
      let rules = m.rules;
      let nextId = m.nextId;
      const pending = [...m.pending];
      for (const r of m.rules) {
        if (a.only && !a.only.includes(r.id)) continue;
        if (!ruleMatches(r, sent)) continue;
        rules = rules.map((x) => (x.id === r.id ? { ...x, fired: a.now } : x));
        const id = r.reply.id ? `${r.reply.id}${r.once === false ? `-${nextId}` : ""}` : `m${nextId}`;
        nextId++;
        pending.push({
          ruleId: r.id,
          dueAt: a.now + r.delayMs,
          message: {
            id,
            folder: F.inbox,
            from: r.reply.from,
            to: r.reply.to ?? [ME],
            cc: r.reply.cc ?? [],
            bcc: [],
            subject: r.reply.subject ?? replySubject(sent.subject),
            body: r.reply.body,
            time: 0,
            unread: true,
            flagged: false,
            pinned: false,
            attachments: r.reply.attachments ?? [],
            inReplyTo: sent.id,
            external: isExternal(r.reply.from.address),
            focused: true,
          },
        });
      }
      return { mail: { ...m, messages, contacts, rules, pending, nextId }, ok: true, ids: [sent.id] };
    }
    case "receive": {
      if (m.messages.some((x) => x.id === a.message.id)) return { mail: m, ok: true, ids: [] };
      return { mail: { ...m, messages: [a.message, ...m.messages] }, ok: true, ids: [a.message.id] };
    }
    case "tick": {
      const due = m.pending.filter((p) => p.dueAt <= a.now);
      if (!due.length) return { mail: m, ok: true, ids: [] };
      const arrived = due.map((p) => ({ ...p.message, time: p.dueAt })).filter((x) => !m.messages.some((y) => y.id === x.id));
      return { mail: { ...m, pending: m.pending.filter((p) => p.dueAt > a.now), messages: [...arrived, ...m.messages] }, ok: true, ids: arrived.map((x) => x.id) };
    }
    case "clickLink":
      return { mail: patchMsgs(m, [a.id], (x) => ({ ...x, clicked: [...(x.clicked ?? []).filter((c) => c !== a.linkId), a.linkId] })), ok: true, ids: [a.id] };
    case "addContacts": {
      const add = a.contacts.filter((c) => !m.contacts.some((x) => sameAddr(x.address, c.address)));
      return { mail: { ...m, contacts: [...m.contacts, ...add] }, ok: true, ids: [] };
    }
    case "setSignatures":
      return { mail: { ...m, sigs: { list: a.sigs.list.map((x) => ({ ...x })), onNew: a.sigs.onNew, onReply: a.sigs.onReply } }, ok: true, ids: [] };
  }
}

export function mailReducer(m: MailState, a: MailAction): MailState {
  return applyMail(m, a).mail;
}

/* ---------- building a mailbox ---------- */

export interface MailSeed {
  messages: Message[];
  contacts?: Contact[];
  rules?: ReplyRule[];
  /** Extra folders by name ("Deliveries"); "Inbox/Suppliers" nests. */
  folders?: string[];
}

export function emptyMail(): MailState {
  return { v: 1, folders: SYSTEM_FOLDERS.map((f) => ({ ...f })), messages: [], contacts: [], rules: [], pending: [], nextId: 1 };
}

/** Add folders by friendly path ("Deliveries", "Inbox/Suppliers"); existing
 * ones are left alone. */
export function withFolders(m: MailState, paths: string[]): MailState {
  let out = m;
  for (const p of paths) {
    let parent: string | null = null;
    for (const part of p.split("/").map((x) => x.trim()).filter(Boolean)) {
      const hit: Folder | undefined = out.folders.find((f) => f.parent === parent && f.name.toLowerCase() === part.toLowerCase()) ?? (parent === null ? out.folders.find((f) => f.system && f.name.toLowerCase() === part.toLowerCase()) : undefined);
      if (hit) {
        parent = hit.id;
        continue;
      }
      const r = applyMail(out, { type: "createFolder", name: part, parent });
      out = r.mail;
      parent = r.ids[0];
    }
  }
  return out;
}

export function buildMail(seed: MailSeed): MailState {
  let m = emptyMail();
  m = withFolders(m, seed.folders ?? []);
  return { ...m, messages: seed.messages.map((x) => ({ ...x })), contacts: (seed.contacts ?? []).map((c) => ({ ...c })), rules: (seed.rules ?? []).map((r) => ({ ...r })) };
}

/** A message with the fields most seeds leave out filled in. */
export function msg(x: Pick<Message, "id" | "from" | "subject" | "body" | "time"> & Partial<Message>): Message {
  return {
    folder: F.inbox,
    to: [ME],
    cc: [],
    bcc: [],
    unread: true,
    flagged: false,
    pinned: false,
    attachments: [],
    focused: true,
    external: isExternal(x.from.address),
    ...x,
  };
}
