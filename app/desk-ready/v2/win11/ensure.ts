/* One remembered computer for the whole course. Each lesson lists what it
 * needs (files, folders, emails, contacts, reply rules); `ensure` adds any
 * that are missing and leaves everything else the learner has done exactly
 * as it is. Pure and idempotent: running it twice changes nothing more.
 *
 * `restore` is the stronger "Put this step back to the start": it puts back
 * exactly what one step needs (its files, its emails where they started, its
 * colleagues ready to answer again) and still leaves the rest alone. */

import { CLOUD_ROOTS, ROOT, applyFs, findByPath, getNode, type FsNode, type SimFs } from "./fs";
import { F, applyMail, withFolders, type Contact, type MailState, type Message, type ReplyRule, type Signatures } from "./outlook/mail";
import { withCal, type CalEvent, type FreeBusy } from "./outlook/cal";
import { ensureTeams, restoreTeams } from "./teams/teamsNeeds";
import type { TeamsNeeds, TeamsState } from "./teams/tmState";
import { ensureWeb, mergeWebNeeds, restoreWeb, type WebNeeds, type WebState } from "./web/webState";
import { ensureCopilot, restoreCopilot, type CopilotNeeds, type CopilotState } from "./copilot/cpState";

export interface FileNeed {
  /** "Documents/Invoices/Invoice 4420.pdf". */
  path: string;
  content?: string;
  bytes?: number;
  /** Backdate it (ms). */
  modified?: number;
  /** A step's own practice file (a note to type in): put back exactly as
   * written every time the step starts, because nothing in it is the
   * learner's to keep. */
  fresh?: boolean;
  /** OneDrive and SharePoint details: who saved it last, whether it is
   * online-only, who it is shared with, and its earlier versions. */
  meta?: Pick<FsNode, "by" | "sync" | "share" | "versions">;
}

export interface Needs {
  /** File system folders by path, e.g. "Documents/Quotes". */
  folders?: string[];
  files?: FileNeed[];
  /** A step's own result from a previous go, cleared when the step starts
   * (the copy a drag-into-a-folder step made last time). Paths. */
  clear?: string[];
  /** Mail folders by name, e.g. "Deliveries" or "Inbox/Suppliers". */
  mailFolders?: string[];
  /** Mail folders the step asks the learner to make: last time's folder is
   * taken away when the step starts, its emails back in the Inbox first. */
  clearMailFolders?: string[];
  /** Matched by id: a message the learner moved, flagged or deleted is
   * theirs and stays as it is (until `restore`). */
  messages?: Message[];
  /** Matched by address. */
  contacts?: Contact[];
  /** Matched by id; a rule that already fired stays fired, unless it is a
   * rule that answers every time (once: false), which is kept up to date. */
  rules?: ReplyRule[];
  /** The signatures a step starts from (Settings > Accounts > Signatures).
   *  Never forced on the learner when a step starts: what they saved is
   *  theirs. Only "Put this step back to the start" puts these back. */
  sigs?: Signatures;
  /** Calendar events by id: added when missing (an invite the learner
   *  answered stays answered, until "Put this step back"). */
  events?: CalEvent[];
  /** Other people's busy times (what the Scheduling Assistant shows). */
  busy?: FreeBusy[];
  /** Teams: chats, posts, answers and the meeting the step starts in. */
  teams?: TeamsNeeds;
  /** Events whose reminder comes back when the step starts (dismissed last time). */
  remind?: string[];
  /** The websites: courier bookings, holiday requests and the team's leave. */
  web?: WebNeeds;
  /** Copilot: this lesson's jobs, the details it guards, a fresh start. */
  copilot?: CopilotNeeds;
}

export interface Computer {
  fs: SimFs;
  mail: MailState;
  /** Teams (left out on a computer from before Teams). */
  teams?: TeamsState;
  /** What the websites remember (left out on a computer from before them). */
  web?: WebState;
  /** Copilot's chats (left out on a computer from before it). */
  copilot?: CopilotState;
}

function ensureFolder(fs: SimFs, path: string, now: number): SimFs {
  const parts = path.split("/").map((p) => p.trim()).filter(Boolean);
  let parent = ROOT;
  let out = fs;
  for (let i = 0; i < parts.length; i++) {
    const hit = findByPath(out, parts.slice(0, i + 1).join("/"));
    if (hit) {
      if (hit.kind !== "folder") return out;
      parent = hit.id;
      continue;
    }
    if (parent === ROOT) {
      // The top folders are Windows' own, except OneDrive and the synced
      // team libraries, which appear once OneDrive has signed in.
      if (!(CLOUD_ROOTS as readonly string[]).includes(parts[i])) return out;
      const id = `cloud${out.nextId}`;
      out = { nextId: out.nextId + 1, nodes: { ...out.nodes, [id]: { id, name: parts[i], kind: "folder", parent: ROOT, created: now, modified: now, system: true } } };
      parent = id;
      continue;
    }
    const r = applyFs(out, { type: "createFolder", parent, name: parts[i], now });
    if (!r.ok) return out;
    out = r.fs;
    parent = r.ids[0];
  }
  return out;
}

/** Write a file at its path, creating it or (replace) putting its content back. */
function writeNeed(fs: SimFs, f: FileNeed, now: number, replace: boolean): SimFs {
  const parts = f.path.split("/");
  const name = parts.pop() ?? "";
  let out = ensureFolder(fs, parts.join("/"), now);
  const parent = findByPath(out, parts.join("/"));
  if (!parent || parent.kind !== "folder") return fs;
  const r = applyFs(out, { type: "writeFile", parent: parent.id, name, content: f.content ?? "", bytes: f.content === undefined ? f.bytes ?? 0 : undefined, replace, now });
  if (!r.ok) return fs;
  out = r.fs;
  if (f.modified || f.meta) {
    const n = getNode(out, r.ids[0])!;
    const node: FsNode = { ...n, ...(f.modified ? { created: f.modified, modified: f.modified } : {}), ...(f.meta ?? {}) };
    delete node.syncAt;
    if (!f.meta?.versions) delete node.versions;
    out = { ...out, nodes: { ...out.nodes, [n.id]: node } };
  }
  /* written afresh, it is shared only as the step says: last go's sharing goes */
  const w = replace && !f.meta?.share ? getNode(out, r.ids[0]) : undefined;
  if (w?.share) {
    const node: FsNode = { ...w };
    delete node.share;
    out = { ...out, nodes: { ...out.nodes, [w.id]: node } };
  }
  return out;
}

const sameFile = (fs: SimFs, f: FileNeed) => {
  const n = findByPath(fs, f.path);
  if (!n || n.kind !== "file") return false;
  if (f.meta && JSON.stringify({ s: n.share, v: n.versions }) !== JSON.stringify({ s: f.meta.share, v: f.meta.versions })) return false;
  return f.content !== undefined ? n.content === f.content : true;
};

function clearPaths(fs: SimFs, paths: string[]): SimFs {
  let out = fs;
  for (const p of paths) {
    const n = findByPath(out, p);
    if (n) out = applyFs(out, { type: "deleteForever", ids: [n.id] }).fs;
  }
  return out;
}

/** Put the needed message in the folder it names (an id, or a name such as "Deliveries"). */
function placed(mail: MailState, m: Message): Message {
  if (mail.folders.some((f) => f.id === m.folder)) return { ...m };
  const byName = mail.folders.find((f) => f.name.toLowerCase() === m.folder.toLowerCase());
  return { ...m, folder: byName?.id ?? F.inbox };
}

/** Take folders away by name, their emails back in the Inbox first. */
function dropFolders(m: MailState, names: string[]): MailState {
  let mail = m;
  for (const name of names) {
    const low = name.toLowerCase();
    for (const f of mail.folders.filter((x) => !x.system && x.name.toLowerCase() === low)) {
      const inside = mail.messages.filter((x) => x.folder === f.id).map((x) => x.id);
      if (inside.length) mail = applyMail(mail, { type: "move", ids: inside, to: F.inbox }).mail;
      mail = applyMail(mail, { type: "deleteFolder", id: f.id }).mail;
    }
  }
  return mail;
}

/** The ids a rule's answer arrives under ("m-sarah-thanks", "m-sarah-thanks-7"). */
const isAnswerOf = (r: ReplyRule, id: string) => !!r.reply.id && (id === r.reply.id || id.startsWith(`${r.reply.id}-`));

export function ensure(pc: Computer, needs: Needs, now: number): Computer {
  let fs = pc.fs;
  for (const f of needs.folders ?? []) fs = ensureFolder(fs, f, now);
  if (needs.clear?.length) fs = clearPaths(fs, needs.clear);
  for (const f of needs.files ?? []) {
    const has = findByPath(fs, f.path);
    if (has && (!f.fresh || sameFile(fs, f))) continue;
    fs = writeNeed(fs, f, now, !!has);
  }

  let mail = pc.mail;
  if (needs.clearMailFolders?.length) mail = dropFolders(mail, needs.clearMailFolders);
  if (needs.mailFolders?.length) mail = withFolders(mail, needs.mailFolders);
  const addMsgs = (needs.messages ?? []).filter((m) => !mail.messages.some((x) => x.id === m.id) && !mail.pending.some((p) => p.message.id === m.id));
  if (addMsgs.length) {
    // A message is filed by folder id; a folder named in mailFolders is
    // looked up by name so a lesson can say "Deliveries".
    const m0 = mail;
    mail = { ...mail, messages: [...mail.messages, ...addMsgs.map((m) => placed(m0, m))] };
  }
  const addContacts = (needs.contacts ?? []).filter((c) => !mail.contacts.some((x) => x.address.toLowerCase() === c.address.toLowerCase()));
  if (addContacts.length) mail = { ...mail, contacts: [...mail.contacts, ...addContacts.map((c) => ({ ...c }))] };
  for (const r of needs.rules ?? []) {
    const had = mail.rules.find((x) => x.id === r.id);
    if (!had) mail = { ...mail, rules: [...mail.rules, { ...r }] };
    else if (r.once === false && JSON.stringify({ ...had, fired: undefined }) !== JSON.stringify({ ...r, fired: undefined })) mail = { ...mail, rules: mail.rules.map((x) => (x.id === r.id ? { ...r } : x)) };
  }

  if (needs.events?.length || needs.busy?.length) mail = withCal(mail, needs.events, needs.busy);
  if (needs.remind?.length && mail.cal?.events.some((e) => needs.remind!.includes(e.id) && e.dismissed)) mail = { ...mail, cal: { ...mail.cal, events: mail.cal.events.map((e) => (needs.remind!.includes(e.id) ? { ...e, dismissed: false } : e)) } };
  const teams = needs.teams && pc.teams ? ensureTeams(pc.teams, needs.teams, now) : pc.teams;

  let web = needs.web && pc.web ? ensureWeb(pc.web, needs.web) : pc.web;
  /* the phone is on the desk only for the steps that put it there */
  if (web?.phone && needs.web?.phone !== true) web = { ...web, phone: false };

  const copilot = needs.copilot && pc.copilot ? ensureCopilot(pc.copilot, needs.copilot) : pc.copilot;

  if (fs === pc.fs && mail === pc.mail && teams === pc.teams && web === pc.web && copilot === pc.copilot) return pc;
  return { fs, mail, ...(teams ? { teams } : {}), ...(web ? { web } : {}), ...(copilot ? { copilot } : {}) };
}

/**
 * "Put this step back to the start": the step's files rewritten as they
 * began, its own results from last time cleared, the folders it asks for
 * taken away again (their emails back in the Inbox), its emails back where
 * they started (unread, unflagged, in their folder), and its colleagues
 * ready to answer again. Everything the step does not name is left alone.
 */
export function restore(pc: Computer, needs: Needs, now: number): Computer {
  let fs = pc.fs;
  for (const f of needs.folders ?? []) fs = ensureFolder(fs, f, now);
  if (needs.clear?.length) fs = clearPaths(fs, needs.clear);
  for (const f of needs.files ?? []) fs = writeNeed(fs, f, now, true);

  let mail = pc.mail;
  if (needs.clearMailFolders?.length) mail = dropFolders(mail, needs.clearMailFolders);
  if (needs.mailFolders?.length) mail = withFolders(mail, needs.mailFolders);
  const wanted = needs.messages ?? [];
  if (wanted.length) {
    const ids = new Set(wanted.map((m) => m.id));
    const m0 = mail;
    mail = {
      ...mail,
      messages: [...mail.messages.filter((m) => !ids.has(m.id)), ...wanted.map((m) => placed(m0, m))],
      pending: mail.pending.filter((p) => !ids.has(p.message.id)),
    };
  }
  const addContacts = (needs.contacts ?? []).filter((c) => !mail.contacts.some((x) => x.address.toLowerCase() === c.address.toLowerCase()));
  if (addContacts.length) mail = { ...mail, contacts: [...mail.contacts, ...addContacts.map((c) => ({ ...c }))] };
  const rules = needs.rules ?? [];
  if (rules.length) {
    const ids = new Set(rules.map((r) => r.id));
    mail = {
      ...mail,
      rules: [...mail.rules.filter((r) => !ids.has(r.id)), ...rules.map((r) => ({ ...r, fired: undefined }))],
      messages: mail.messages.filter((m) => !rules.some((r) => isAnswerOf(r, m.id))),
      pending: mail.pending.filter((p) => !ids.has(p.ruleId)),
    };
  }
  if (needs.sigs) mail = applyMail(mail, { type: "setSignatures", sigs: needs.sigs }).mail;
  if (needs.events?.length || needs.busy?.length) {
    // Its invites back as they arrived: unanswered, with their emails unread.
    mail = withCal(mail, needs.events, needs.busy, true);
    const ids = new Set((needs.events ?? []).map((e) => e.id));
    mail = { ...mail, messages: mail.messages.filter((m) => !(m.invite && ids.has(m.invite.eventId) && m.folder === F.sent)) };
  }
  const teams = needs.teams && pc.teams ? restoreTeams(pc.teams, needs.teams, now) : pc.teams;
  const web = needs.web && pc.web ? restoreWeb(pc.web, needs.web) : pc.web;
  const copilot = needs.copilot && pc.copilot ? restoreCopilot(pc.copilot, needs.copilot) : pc.copilot;
  return { fs, mail, ...(teams ? { teams } : {}), ...(web ? { web } : {}), ...(copilot ? { copilot } : {}) };
}

/** Several steps' needs as one (for putting back a run of steps). */
export function mergeNeeds(list: (Needs | undefined)[]): Needs {
  const out: Needs = {};
  const add = <K extends keyof Needs>(k: K, v: Needs[K] | undefined) => {
    if (!v || !(v as unknown[]).length) return;
    out[k] = [...((out[k] as unknown[] | undefined) ?? []), ...(v as unknown[])] as Needs[K];
  };
  for (const n of list) {
    if (!n) continue;
    add("folders", n.folders);
    add("files", n.files);
    add("clear", n.clear);
    add("mailFolders", n.mailFolders);
    add("clearMailFolders", n.clearMailFolders);
    add("messages", n.messages);
    add("contacts", n.contacts);
    add("rules", n.rules);
    if (n.sigs) out.sigs = n.sigs;
    add("events", n.events);
    add("busy", n.busy);
    if (n.teams) {
      const t = out.teams ?? {};
      out.teams = { chats: [...(t.chats ?? []), ...(n.teams.chats ?? [])], messages: [...(t.messages ?? []), ...(n.teams.messages ?? [])], posts: [...(t.posts ?? []), ...(n.teams.posts ?? [])], rules: [...(t.rules ?? []), ...(n.teams.rules ?? [])], meeting: n.teams.meeting ?? t.meeting, voicemails: [...(t.voicemails ?? []), ...(n.teams.voicemails ?? [])], calls: [...(t.calls ?? []), ...(n.teams.calls ?? [])], lines: [...(t.lines ?? []), ...(n.teams.lines ?? [])] };
    }
    if (n.web) out.web = mergeWebNeeds(out.web, n.web);
    if (n.copilot) out.copilot = { ...out.copilot, ...n.copilot, fresh: !!(out.copilot?.fresh || n.copilot.fresh) };
  }
  return out;
}
