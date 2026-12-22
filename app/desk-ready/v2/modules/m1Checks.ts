/* Module 1 Do-it checks: real work in the practice Outlook, judged strictly.
 *
 * Pure functions of what the simulator reports (StepCtx.raw, the events
 * since the step began, every field kept) and the remembered mailbox and
 * files as they are now (StepCtx.mail / fs). Never the page. Every check is
 * unit-tested in m1Checks.test.ts, including the careless tester's lenient
 * attempts, each refused with a reason that names what went wrong and how
 * to put it right (docs/desk-ready/v2-module-spec.md section 6).
 *
 * The rules:
 *   - The right person, by exact address, in the right box (To, Cc, Bcc).
 *   - The right button: Reply, Reply all or Forward, on the right email.
 *   - The asked-for file really attached to what was sent.
 *   - The message really says what was asked (tested patterns: empty and
 *     off-topic messages are refused, natural wordings are accepted).
 *   - Where it does not matter in real life (search, capitals in a search),
 *     any form is accepted, and the learner is told so. */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import type { SendPreview, Win11Event } from "../win11/types";
import type { MailState } from "../win11/outlook/mail";

/* ── reading the events ────────────────────────────────────────────── */

export type Ev = Win11Event;
type Of<T extends Ev["type"]> = Extract<Ev, { type: T }>;
export type Sent = Of<"mailSent">;

export const evs = (ctx: StepCtx): Ev[] => (ctx.raw ?? []) as unknown as Ev[];
export const of = <T extends Ev["type"]>(ctx: StepCtx, type: T): Of<T>[] => evs(ctx).filter((e) => e.type === type) as Of<T>[];

const low = (s: string) => s.trim().toLowerCase();
const sameAddr = (a: string, b: string) => low(a) === low(b);

/* ── the people Module 1 talks about ───────────────────────────────── */

export interface Who {
  name: string;
  first: string;
  /** "your manager", "Accounts", "a customer at Bright Cafe". */
  what: string;
}

const D = "northfieldsupplies.example";
export const ADDR = {
  daniel: `daniel.okafor@${D}`,
  sarah: `sarah.patel@${D}`,
  priya: `priya.shah@${D}`,
  emma: `emma.clarke@${D}`,
  allStaff: `all.staff@${D}`,
  me: `jordan.miles@${D}`,
  tom: "tom.hale@harlowpackaging.example",
  imran: "imran.ahmed@kentbakery.example",
  lucy: "lucy.ward@kentbakery.example",
  sam: "sam.ellis@kentbakery.example",
  danielPrice: "daniel.price@brightcafe.example",
  priyaSharma: "priya.sharma@harlowpackaging.example",
} as const;

export const WHO: Record<string, Who> = {
  [ADDR.daniel]: { name: "Daniel Okafor", first: "Daniel", what: "your manager" },
  [ADDR.sarah]: { name: "Sarah Patel", first: "Sarah", what: "the warehouse supervisor" },
  [ADDR.priya]: { name: "Priya Shah", first: "Priya", what: "Accounts at Northfield" },
  [ADDR.emma]: { name: "Emma Clarke", first: "Emma", what: "HR at Northfield" },
  [ADDR.allStaff]: { name: "All Staff", first: "All Staff", what: "everyone at Northfield" },
  [ADDR.tom]: { name: "Tom Hale", first: "Tom", what: "Harlow Packaging, the supplier" },
  [ADDR.imran]: { name: "Imran Ahmed", first: "Imran", what: "the owner of Kent Bakery, a customer" },
  [ADDR.lucy]: { name: "Lucy Ward", first: "Lucy", what: "Kent Bakery's shop manager" },
  [ADDR.sam]: { name: "Sam Ellis", first: "Sam", what: "a baker at Kent Bakery" },
  [ADDR.danielPrice]: { name: "Daniel Price", first: "Daniel Price", what: "a customer at Bright Cafe" },
  [ADDR.priyaSharma]: { name: "Priya Sharma", first: "Priya Sharma", what: "credit control at Harlow Packaging, the supplier" },
};

/** People with nearly the same name: the one a hurried click picks instead. */
const LOOKALIKE: Record<string, string> = {
  [ADDR.daniel]: ADDR.danielPrice,
  [ADDR.danielPrice]: ADDR.daniel,
  [ADDR.priya]: ADDR.priyaSharma,
  [ADDR.priyaSharma]: ADDR.priya,
};

const who = (a: string): Who => WHO[low(a)] ?? { name: a, first: a, what: "" };
const nameOf = (a: string) => who(a).name;
const firstOf = (a: string) => who(a).first;

/** "Lucy and Sam", "Daniel, Lucy and Sam". */
export function andList(xs: string[]): string {
  if (xs.length <= 1) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

/* ── who an email went to ──────────────────────────────────────────── */

export type Field = "to" | "cc" | "bcc";
export interface Want {
  to: string[];
  cc?: string[];
  bcc?: string[];
}
const FIELD_NAME: Record<Field, string> = { to: "To", cc: "Cc", bcc: "Bcc" };

/** Why a field is wrong for someone, in plain words, and how to fix it. */
function fieldReason(addr: string, want: Field, got: Field): string {
  const n = firstOf(addr);
  const move = `Take ${n} out of ${FIELD_NAME[got]} (the small x by the name) and put ${n} in ${FIELD_NAME[want]}.`;
  if (want === "cc" && got === "to") return `${n} is in To, but only needs to know, not act. ${move}`;
  if (want === "cc" && got === "bcc") return `${n} is in Bcc, so nobody else can see ${n} was copied in. Copy ${n} in openly: ${move}`;
  if (want === "bcc") return `${n} is in ${FIELD_NAME[got]}, so everyone on the email would see ${n}'s address. Customers who do not know each other go in Bcc. ${move}`;
  if (want === "to" && got === "cc") return `${n} is in Cc, and people in Cc often take it that the job is not theirs. ${n} has to act, so belongs in To. ${move}`;
  return `${n} should be in ${FIELD_NAME[want]}, not ${FIELD_NAME[got]}. ${move}`;
}

/**
 * Who an email went to, against who it should have gone to, by exact
 * address and box. Null when it is right, otherwise ONE reason: a
 * look-alike first (the commonest slip), then someone in the wrong box,
 * someone missing, someone extra, an address nobody has.
 */
export function recipientsReason(sent: { to: string[]; cc: string[]; bcc: string[] }, want: Want, knownAddresses: string[] = Object.keys(WHO)): string | null {
  const got: Record<Field, string[]> = { to: sent.to.map(low), cc: sent.cc.map(low), bcc: sent.bcc.map(low) };
  const need: Record<Field, string[]> = { to: want.to.map(low), cc: (want.cc ?? []).map(low), bcc: (want.bcc ?? []).map(low) };
  const fields: Field[] = ["to", "cc", "bcc"];
  const wanted = new Set(fields.flatMap((f) => need[f]));
  const fieldOf = (a: string) => fields.find((f) => got[f].includes(a));

  for (const f of fields) {
    for (const a of need[f]) {
      if (got[f].includes(a)) continue;
      const alike = LOOKALIKE[a];
      if (alike && fieldOf(alike) && !wanted.has(alike)) {
        const w = who(alike);
        return `That went to ${w.name}, ${w.what}, not ${nameOf(a)}, ${who(a).what}. Both come up when you start typing the name: read the line under each suggestion before you choose.`;
      }
    }
  }
  for (const f of fields) {
    for (const a of need[f]) {
      if (got[f].includes(a)) continue;
      const other = fieldOf(a);
      if (other) return fieldReason(a, f, other);
    }
  }
  for (const f of fields) {
    for (const a of need[f]) {
      if (!got[f].includes(a)) return `${nameOf(a)} is not on it. Put ${firstOf(a)} in the ${FIELD_NAME[f]} box.`;
    }
  }
  const known = new Set(knownAddresses.map(low));
  for (const f of fields) {
    for (const a of got[f]) {
      if (wanted.has(a)) continue;
      if (!known.has(a) && !WHO[a]) return `Nobody has the address ${a}. Check the spelling: an email to it would bounce straight back. Choose the person from the suggestions instead.`;
      if (a === ADDR.allStaff) return `All Staff is on it, so everyone at Northfield gets it. Take All Staff off: this is not for the whole company.`;
      return `${nameOf(a)} should not be on this one${who(a).what ? ` (${who(a).what})` : ""}. Only copy in the people who need it.`;
    }
  }
  return null;
}

/** For a step about suggestions: a name typed in full by hand is refused,
 *  and a wrongly typed one says exactly what is wrong with it. */
export function typedReason(ctx: StepCtx, draftId: string, addresses: string[]): string | null {
  const all = of(ctx, "recipientAdded").filter((e) => e.draftId === draftId && addresses.some((a) => sameAddr(a, e.address)));
  /* only how each name was LAST put on: typed, taken off, then chosen from the list is right */
  const adds = all.filter((e, i) => !all.slice(i + 1).some((x) => sameAddr(x.address, e.address)));
  /* typed by hand, or typed out in full and then matched by Outlook */
  const typed = adds.filter((e) => e.via === "typed" || (e.via === "suggestion" && (e.typed ?? "").includes("@")));
  for (const e of typed) {
    const t = (e.typed ?? e.address).trim();
    const n = firstOf(e.address);
    if (t !== e.address && low(t) === low(e.address)) return `You typed ${n}'s address by hand as ${t}. Work addresses are written in small letters, and one wrong letter can send it to nobody. Take ${n} off and choose ${n} from the suggestions instead.`;
    if (t !== e.address) return `You typed ${t} by hand. This step is about the suggestions: take ${n} off, type the first few letters of the name, and choose ${n} from the list.`;
    return `You typed ${n}'s whole address by hand. It is right this time, but one slip sends it to nobody. This step is about the suggestions: take ${n} off, type the first few letters, and choose ${n} from the list.`;
  }
  return null;
}

/* ── what an email says ────────────────────────────────────────────── */

export interface Say {
  re: RegExp;
  /** What is missing, finishing "Your message does not ..." */
  need: string;
}

/** Null when the message says everything asked for, otherwise why not.
 *  `reason`: a step's own wording for what is missing (null: the usual). */
export function bodyReason(own: string, says: Say[], example: string, reason?: SaysReason): string | null {
  const text = own.replace(/\s+/g, " ").trim();
  if (!text) return `Your message is empty. Write a line, for example: ${example}`;
  const missing = says.filter((s) => !s.re.test(text));
  if (!missing.length) return null;
  return reason?.(missing, example) ?? `Your message does not ${andList(missing.map((m) => m.need))}. Add it, for example: ${example}`;
}

/** A step's own wording for the things a message leaves out, or null for the usual. */
export type SaysReason = (missing: Say[], example: string) => string | null;

/* ── the right button ──────────────────────────────────────────────── */

export type Mode = "new" | "reply" | "replyAll" | "forward";
const BUTTON: Record<Mode, string> = { new: "New mail", reply: "Reply", replyAll: "Reply all", forward: "Forward" };

/** Why the wrong kind of email was sent, and how to put it right. */
export function modeReason(got: Mode, want: Mode | Mode[], about: { desc: string; sender: string; extra?: string[] }, held = false): string | null {
  const wants = Array.isArray(want) ? want : [want];
  if (wants.includes(got)) return null;
  const w = wants[0];
  const s = firstOf(about.sender);
  /* held at Send (composeHold): nothing has gone yet */
  const got_ = held ? "would get" : "got";
  if (w === "new") return `That ${held ? "is" : "was"} a ${BUTTON[got]} to ${about.desc}, so its subject and message came along too. This one is a brand new email: click New mail at the top left.`;
  if (got === "new") return `That is a brand new email, so it is not joined to ${about.desc}. Open ${about.desc} and press ${BUTTON[w]}, so your answer stays with the email it answers.`;
  if (w === "reply" && got === "replyAll") return `You pressed Reply all, so ${andList((about.extra ?? []).map(firstOf))} ${got_} it too. Only ${s} needs this answer: open ${about.desc} again and press Reply.`;
  if (w === "replyAll" && got === "reply") return `You pressed Reply, so only ${s} ${got_} it. ${andList((about.extra ?? []).map(firstOf))} ${about.extra && about.extra.length > 1 ? "were" : "was"} copied in and need${about.extra && about.extra.length > 1 ? "" : "s"} it too: open ${about.desc} again and press Reply all.`;
  if (w === "forward") return `You pressed ${BUTTON[got]}: that goes back to ${s}, and a reply does not carry the attached file. Open ${about.desc} and press Forward instead.`;
  if (got === "forward") return `You pressed Forward, which passes an email on to someone new. ${s} sent it, so open ${about.desc} and press ${BUTTON[w]}.`;
  return `That should be a ${BUTTON[w]}, not a ${BUTTON[got]}.`;
}

/* ── one email, checked from every side ────────────────────────────── */

export interface ComposeSpec {
  mode: Mode | Mode[];
  /** The email it answers or passes on (reply / forward). */
  source?: { id: string; desc: string; sender: string; extra?: string[] };
  want: Want;
  /** The step teaches the suggestion list: hand-typed names are refused. */
  suggestions?: boolean;
  subject?: { re: RegExp; say: string };
  body?: { says: Say[]; example: string; reason?: SaysReason };
  attach?: {
    /** The file that must be on it, without its ending ("Timesheet 23-11-2026"). */
    base: string;
    where: string;
    /** What to say when nothing is attached (a forward whose file was taken off). */
    missing?: string;
    /** The same, when Send is held and the draft is still open. */
    heldMissing?: string;
    /** Why a likely wrong file is wrong, by its name without ending. */
    wrong?: Record<string, string>;
  };
}

const baseName = (n: string) => n.replace(/\.[a-z0-9]{1,5}$/i, "");

/** The verdict on one sent email. `held`: Send was pressed but the step
 *  is keeping it back (composeHold), so the reason says how to put the
 *  open draft right rather than how to send it again. */
export function sentReason(ctx: StepCtx, sent: Sent, spec: ComposeSpec, held = false): string | null {
  const src = spec.source;
  const m = modeReason(sent.mode, spec.mode, src ?? { desc: "the email", sender: "" }, held);
  if (m) return m;
  if (src && sent.mode !== "new") {
    const of2 = sent.mode === "forward" ? sent.forwardOf : sent.inReplyTo;
    if (of2 !== src.id) {
      const x = ctx.mail?.messages.find((y) => y.id === of2);
      const did = sent.mode === "forward" ? (held ? "forwards" : "forwarded") : held ? "answers" : "answered";
      return `That ${did} ${x ? `"${x.subject}"` : "a different email"}. This one is about ${src.desc}: open it, then press ${BUTTON[(Array.isArray(spec.mode) ? spec.mode[0] : spec.mode) as Mode]}.`;
    }
  }
  const known = ctx.mail?.contacts.map((c) => c.address) ?? [];
  const r = recipientsReason(sent, spec.want, known);
  if (r) return r;
  if (spec.suggestions) {
    const t = typedReason(ctx, sent.id, [...spec.want.to, ...(spec.want.cc ?? []), ...(spec.want.bcc ?? [])]);
    if (t) return t;
  }
  if (spec.attach) {
    const a = spec.attach;
    const has = sent.attachments.some((n) => baseName(n) === a.base);
    if (!has) {
      if (!sent.attachments.length && a.missing) return held ? (a.heldMissing ?? a.missing) : a.missing;
      if (!sent.attachments.length) return held ? `Nothing is attached yet. Attach ${a.base}, from ${a.where}, then press Send.` : `Nothing was attached, so ${a.base} did not go with it. Start it again and attach ${a.base}, from ${a.where}, before you press Send.`;
      const other = sent.attachments.map(baseName).find((n) => a.wrong?.[n]) ?? sent.attachments.map(baseName)[0];
      if (held) return `${a.wrong?.[other] ?? `The file attached is ${other}, not ${a.base}.`} Take it off (the small x on it), then attach ${a.base}, from ${a.where}, and press Send.`;
      return `${a.wrong?.[other] ?? `The file attached was ${other}, not ${a.base}.`} Send it again with ${a.base}, from ${a.where}.`;
    }
  }
  if (spec.subject && !spec.subject.re.test(sent.subject)) return sent.subject.trim() ? `The subject says "${sent.subject.trim()}". ${spec.subject.say}` : `There is no subject. ${spec.subject.say}`;
  if (spec.body) {
    const b = bodyReason(sent.ownBody, spec.body.says, spec.body.example, spec.body.reason);
    if (b) return b;
  }
  return null;
}

/** A step that ends with one email sent. Judged on the LAST email sent in
 *  the step; before anything is sent, a wrong button is pointed out at once. */
export function composeStep(spec: ComposeSpec, extra?: (ctx: StepCtx, sent: Sent) => string | null) {
  return (ctx: StepCtx): CheckResult => {
    const sends = of(ctx, "mailSent");
    const last = sends[sends.length - 1];
    if (!last) {
      /* Send was pressed and the step kept it back (composeHold): say why */
      const held = of(ctx, "sendHeld");
      if (held.length) return fail(held[held.length - 1].reason);
      const started = of(ctx, "composeStarted");
      const s = started[started.length - 1];
      if (s && spec.source) {
        const wants = Array.isArray(spec.mode) ? spec.mode : [spec.mode];
        if (!wants.includes(s.mode)) {
          const r = modeReason(s.mode, spec.mode, spec.source);
          return pending(`${r ?? ""} Press Discard on this one first.`.trim());
        }
      }
      return pending();
    }
    const r = sentReason(ctx, last, spec) ?? extra?.(ctx, last) ?? null;
    return r ? fail(r) : pass();
  };
}

/** For a step's holdSend: an email that would fail the step is kept back
 *  when Send is pressed, with the draft still open, so the learner changes
 *  what the reason says without starting again. Nothing wrong ever goes,
 *  so nobody writes back to a wrong one. */
export function composeHold(spec: ComposeSpec) {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const r = sentReason(ctx, asSent(draft), spec, true);
    return r ? heldSay(spec, draft, r) : null;
  };
}

/** The email as it would go, in the shape the checks read. */
export const asSent = (draft: SendPreview): Sent => ({ ...draft, type: "mailSent", t: 0 }) as Sent;

/** How a held email is reported: "Not sent yet." and the reason, and
 *  "Press Discard on this one first." when this draft cannot become the
 *  right one (the wrong kind of email, or an answer to the wrong email). */
export function heldSay(spec: ComposeSpec, draft: SendPreview, r: string): string {
  const wants = Array.isArray(spec.mode) ? spec.mode : [spec.mode];
  const src = spec.source;
  const otherEmail = !!src && draft.mode !== "new" && (draft.mode === "forward" ? draft.forwardOf : draft.inReplyTo) !== src.id;
  return wants.includes(draft.mode) && !otherEmail ? `Not sent yet. ${r}` : `Not sent yet. ${r} Press Discard on this one first.`;
}

/** The reason Send was last kept back, when that came after the last
 *  email that went (so the step is still waiting on a held draft). */
export function lastHeld(ctx: StepCtx): string | null {
  const xs = evs(ctx).filter((e) => e.type === "mailSent" || e.type === "sendHeld");
  const e = xs[xs.length - 1];
  return e?.type === "sendHeld" ? e.reason : null;
}

/* ── where an email is, when it is not where the step expects ─────── */

/** A kind nudge when an email the step needs is not in the Inbox. */
export function whereNudge(mail: MailState | undefined, id: string, desc: string): string | undefined {
  const x = mail?.messages.find((y) => y.id === id);
  if (!x) return `${desc} is not in this mailbox any more. Press Put this step back to the start, on the right.`;
  if (x.folder === "inbox") return undefined;
  const f = mail!.folders.find((y) => y.id === x.folder)?.name ?? x.folder;
  return `${desc} is in ${f}, not the Inbox. Open ${f} on the left to find it, or press Put this step back to the start.`;
}

/* ── lesson 1: reading an email ────────────────────────────────────── */

/** "Open Sarah's email about delivery 4417." Other emails are a detour, not a mistake. */
export function openMailStep(id: string, desc: string) {
  return (ctx: StepCtx): CheckResult => {
    const opened = of(ctx, "mailOpened");
    if (opened.some((e) => e.id === id)) return pass();
    const last = opened[opened.length - 1];
    if (last) return pending(`That is "${last.subject}". ${desc[0].toUpperCase()}${desc.slice(1)} is the one to open.`);
    return pending(whereNudge(ctx.mail, id, desc[0].toUpperCase() + desc.slice(1)));
  };
}

/** "Find who was copied in: select their name on the Cc line." */
export function personStep(msgId: string, address: string, field: "from" | "to" | "cc", desc: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of of(ctx, "personOpened")) {
      if (e.id === msgId && sameAddr(e.address, address) && e.field === field) return pass("Cc means: for your information.");
      if (e.id !== msgId) r = fail(`That is a name on a different email. Open ${desc} first, then look at its Cc line.`);
      else if (e.field === "from") r = fail(`That is ${e.name}, who sent it: the From line, at the top. The Cc line is two lines further down, under To.`);
      else if (e.field === "to") r = fail(`${sameAddr(e.address, ADDR.me) ? "That is you" : `That is ${e.name}`}, on the To line: the person it was sent to. Look one line down, at Cc.`);
      else r = fail(`That is ${e.name}. Select the name on the Cc line.`);
    }
    return r;
  };
}

/** "Open the file attached to Daniel's email." */
export function openAttachmentStep(msgId: string, name: string, desc: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of evs(ctx)) {
      if (e.type === "attachmentOpened") {
        if (e.id === msgId && e.name === name) return pass();
        r = pending(`That is ${e.name}, from a different email. ${desc[0].toUpperCase()}${desc.slice(1)} has ${name} attached.`);
      } else if (e.type === "attachmentSaved" && e.id === msgId) {
        r = pending(`That saved a copy of ${e.name} on the computer. To just look at it, click the file's name once.`);
      }
    }
    return r;
  };
}

/** "Mark it as unread so it stands out." */
export function markUnreadStep(msgId: string, desc: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of of(ctx, "mailRead")) {
      if (e.id === msgId && e.unread) r = pass();
      else if (e.id === msgId && !e.unread && r.status === "pass") r = pending(`Opening it again marked it as read. Mark ${desc} as unread once more, then leave it.`);
      else if (e.unread) {
        const x = ctx.mail?.messages.find((y) => y.id === e.id);
        r = fail(`You marked ${x ? `"${x.subject}"` : "a different email"} as unread. That one is fine as it is: mark it as read again if you like, then mark ${desc} as unread.`);
      }
    }
    return r;
  };
}

/* ── lesson 4: save an attachment, then find it ────────────────────── */

/** "Save the attachment into FOLDER, then open it from File Explorer." */
export function saveThenFindStep(msgId: string, name: string, folder: string) {
  const path = `${folder}/${name}`;
  const nice = folder.split("/").join(" > ");
  return (ctx: StepCtx): CheckResult => {
    let saved = false;
    let r: CheckResult = pending();
    for (const e of evs(ctx)) {
      if (e.type === "attachmentSaved") {
        if (e.id !== msgId) {
          r = fail(`That saved ${e.name}, from a different email. This step is about ${name}, attached to Tom's email about the credit note.`);
          continue;
        }
        if (e.folder !== folder) {
          r = fail(`${e.name} went into ${e.folder.split("/").join(" > ") || "another place"}. It belongs in ${nice}: download it again and, in the Save As box, open Documents, then Invoices, before you press Save.`);
          continue;
        }
        if (e.name !== name) {
          r = fail(`It was saved as ${e.name}. Keep the name the supplier gave it, ${name}, so anyone can find it: download it again and leave the name as it is.`);
          continue;
        }
        saved = true;
        r = pending(`Saved in ${nice}. Now open File Explorer from the taskbar, go to ${nice}, and double-click ${baseName(name)}.`);
      } else if (e.type === "fileOpened") {
        if (e.path === path && saved) return pass();
        if (e.path === path) r = fail(`That is the copy from last time. This step is about saving it from the email first: open Tom's email, download ${name} into ${nice}, then find it.`);
        else r = pending(`That is ${e.name}. Look in ${nice} for ${baseName(name)}.`);
      }
    }
    return r;
  };
}

/* ── lesson 5: folders, flags, search and reporting ────────────────── */

/** "Make a folder called NAME." At the top or inside the Inbox both count. */
export function folderStep(name: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of of(ctx, "folderCreated")) {
      if (e.name === name) return pass(e.parent ? `It is inside ${e.parent}. That works just as well.` : undefined);
      if (low(e.name) === low(name)) r = fail(`Folder names show exactly as you type them. It should be ${name}, with a capital ${name[0]}. Right-click ${e.name} in the folder list, choose Rename, and type ${name}.`);
      else r = fail(`The folder is called ${e.name}. It should be called ${name}. Right-click ${e.name}, choose Rename, and type ${name}.`);
    }
    return r;
  };
}

/** "Move these emails into FOLDER." Passes once all of them are in it. */
export function moveStep(ids: { id: string; desc: string }[], folder: string) {
  return (ctx: StepCtx): CheckResult => {
    const fid = ctx.mail?.folders.find((f) => f.name === folder)?.id;
    if (!fid) return pending(`There is no ${folder} folder yet. Make it first: Create new folder, at the bottom of the folder list.`);
    const where = (id: string) => ctx.mail?.messages.find((y) => y.id === id)?.folder;
    const moves = of(ctx, "mailMoved");
    const stray = moves.filter((e) => e.toId === fid && !ids.some((x) => x.id === e.id) && where(e.id) === fid).pop();
    if (stray) {
      const x = ctx.mail?.messages.find((y) => y.id === stray.id);
      return fail(`"${x?.subject ?? "That email"}" is not about a delivery. Move it back: open it in ${folder}, choose Move to, then Inbox (or press Undo on the bar at the bottom).`);
    }
    const left = ids.filter((x) => where(x.id) !== fid);
    if (!left.length) return pass();
    const astray = moves.filter((e) => ids.some((x) => x.id === e.id) && e.toId !== fid && where(e.id) === e.toId).pop();
    if (astray) return fail(`That went into ${astray.to}, not ${folder}. Open ${astray.to}, open the email, and move it to ${folder}.`);
    if (left.length < ids.length) return pending(`One done. Now move ${left.map((x) => x.desc).join(" and ")} into ${folder} too.`);
    return pending();
  };
}

/** "Flag the email you still have to act on." */
export function flagStep(id: string, desc: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of of(ctx, "mailFlagged")) {
      if (e.id === id) r = e.on ? pass() : pending(`That took the flag off: it was flagged already. Click the flag on ${desc} again to put it back.`);
      else if (e.on) {
        const x = ctx.mail?.messages.find((y) => y.id === e.id);
        r = fail(`You flagged "${x?.subject ?? "a different email"}". Flags are for things you still have to do. Click its flag again to clear it, then flag ${desc}.`);
      }
    }
    if (r.status === "pass") {
      const x = ctx.mail?.messages.find((y) => y.id === id);
      if (x && !x.flagged) return pending(`The flag on ${desc} has come off again. Click the flag once more.`);
    }
    return r;
  };
}

/** "Search for WORD, then open the email from the results." */
export function searchStep(word: string, id: string, desc: string) {
  return (ctx: StepCtx): CheckResult => {
    let searched: string | null = null;
    let r: CheckResult = pending();
    for (const e of evs(ctx)) {
      if (e.type === "mailSearched") {
        if (e.query.toLowerCase().includes(word.toLowerCase())) {
          searched = e.query;
          r = e.results ? pending(`${e.results} found. Now open ${desc} from the results.`) : pending("Nothing found. Check the search box says " + word + ".");
        } else r = pending(`You searched for "${e.query}". Search for ${word} instead: it is the order number.`);
      } else if (e.type === "mailOpened") {
        if (e.id === id && searched !== null) return pass(searched !== word ? `Search does not mind small or capital letters, or extra words around it: "${searched}" found it too.` : "Search looks in every folder at once, wherever the email was filed.");
        if (e.id === id) r = fail(`You found it without searching. That works today, but this step is about Search: type ${word} in the search box at the top, press Enter, then open ${desc} from the results.`);
        else if (searched !== null) r = pending(`That is "${e.subject}". ${desc[0].toUpperCase()}${desc.slice(1)} is in the results too.`);
      } else if (e.type === "searchCleared" && r.status !== "pass") {
        searched = null;
      }
    }
    return r;
  };
}

/** "Report the scam as phishing, without clicking its link." */
export function reportStep(id: string, desc: string) {
  return (ctx: StepCtx): CheckResult => {
    let hovered: string | null = null;
    let r: CheckResult = pending();
    for (const e of evs(ctx)) {
      if (e.type === "linkClicked" && e.id === id) {
        return fail("You clicked the link. On a real computer that could hand your password to a scammer, so if it ever happens, tell IT straight away. Press Put this step back to the start, on the right, and try again without clicking.");
      }
      if (e.type === "linkHovered" && e.id === id) hovered = e.href;
      if (e.type === "mailDeleted" && e.id === id) r = fail(`Deleting it hides it from you, but IT never hears about it, and the next person may fall for it. Open Deleted Items, open ${desc}, and report it as phishing.`);
      if (e.type === "mailReported") {
        if (e.id === id && e.as === "phishing") {
          const host = hovered ? hovered.replace(/^https?:\/\//, "").split("/")[0] : null;
          return pass(host ? `Pointing at the link showed where it really goes: ${host}. Not Northfield at all.` : undefined);
        }
        if (e.id === id) r = fail("Report junk is for unwanted adverts. This one is trying to get your password, so it is phishing. Open Junk Email, open it, and choose Report, then Report phishing.");
        else {
          const x = ctx.mail?.messages.find((y) => y.id === e.id);
          r = fail(`"${x?.subject ?? "That email"}" is not a scam. Open Junk Email, open it, and choose It's not junk to put it back. Then report ${desc}.`);
        }
      }
    }
    return r;
  };
}
