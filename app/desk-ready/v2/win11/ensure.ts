/* One remembered computer for the whole course. Each lesson lists what it
 * needs (files, folders, emails, contacts, reply rules); `ensure` adds any
 * that are missing and leaves everything else the learner has done exactly
 * as it is. Pure and idempotent: running it twice changes nothing more. */

import { ROOT, applyFs, findByPath, getNode, type SimFs } from "./fs";
import { withFolders, type Contact, type MailState, type Message, type ReplyRule } from "./outlook/mail";

export interface FileNeed {
  /** "Documents/Invoices/Invoice 4420.pdf". */
  path: string;
  content?: string;
  bytes?: number;
  /** Backdate it (ms). */
  modified?: number;
}

export interface Needs {
  /** File system folders by path, e.g. "Documents/Quotes". */
  folders?: string[];
  files?: FileNeed[];
  /** Mail folders by name, e.g. "Deliveries" or "Inbox/Suppliers". */
  mailFolders?: string[];
  /** Matched by id: a message the learner moved, flagged or deleted is
   * theirs and stays as it is. */
  messages?: Message[];
  /** Matched by address. */
  contacts?: Contact[];
  /** Matched by id; a rule that already fired stays fired. */
  rules?: ReplyRule[];
}

export interface Computer {
  fs: SimFs;
  mail: MailState;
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
    if (parent === ROOT) return out; // the top folders are Windows' own
    const r = applyFs(out, { type: "createFolder", parent, name: parts[i], now });
    if (!r.ok) return out;
    out = r.fs;
    parent = r.ids[0];
  }
  return out;
}

export function ensure(pc: Computer, needs: Needs, now: number): Computer {
  let fs = pc.fs;
  for (const f of needs.folders ?? []) fs = ensureFolder(fs, f, now);
  for (const f of needs.files ?? []) {
    if (findByPath(fs, f.path)) continue;
    const parts = f.path.split("/");
    const name = parts.pop() ?? "";
    fs = ensureFolder(fs, parts.join("/"), now);
    const parent = findByPath(fs, parts.join("/"));
    if (!parent || parent.kind !== "folder") continue;
    const r = applyFs(fs, { type: "writeFile", parent: parent.id, name, content: f.content ?? "", bytes: f.content === undefined ? f.bytes ?? 0 : undefined, now });
    if (!r.ok) continue;
    fs = r.fs;
    if (f.modified) {
      const n = getNode(fs, r.ids[0])!;
      fs = { ...fs, nodes: { ...fs.nodes, [n.id]: { ...n, created: f.modified, modified: f.modified } } };
    }
  }

  let mail = pc.mail;
  if (needs.mailFolders?.length) mail = withFolders(mail, needs.mailFolders);
  const addMsgs = (needs.messages ?? []).filter((m) => !mail.messages.some((x) => x.id === m.id) && !mail.pending.some((p) => p.message.id === m.id));
  if (addMsgs.length) {
    // A message is filed by folder id; a folder named in mailFolders is
    // looked up by name so a lesson can say "Deliveries".
    const fix = (m: Message): Message => {
      if (mail.folders.some((f) => f.id === m.folder)) return m;
      const byName = mail.folders.find((f) => f.name.toLowerCase() === m.folder.toLowerCase());
      return { ...m, folder: byName?.id ?? "inbox" };
    };
    mail = { ...mail, messages: [...mail.messages, ...addMsgs.map((m) => fix({ ...m }))] };
  }
  const addContacts = (needs.contacts ?? []).filter((c) => !mail.contacts.some((x) => x.address.toLowerCase() === c.address.toLowerCase()));
  if (addContacts.length) mail = { ...mail, contacts: [...mail.contacts, ...addContacts.map((c) => ({ ...c }))] };
  const addRules = (needs.rules ?? []).filter((r) => !mail.rules.some((x) => x.id === r.id));
  if (addRules.length) mail = { ...mail, rules: [...mail.rules, ...addRules.map((r) => ({ ...r }))] };

  if (fs === pc.fs && mail === pc.mail) return pc;
  return { fs, mail };
}
