/* The calendar behind Outlook's Calendar and Teams' Calendar: one store,
 * kept in the mailbox as Exchange keeps it. Events, other people's busy
 * times (what the Scheduling Assistant shows), meeting invitations that
 * arrive as emails, the answers to them, and reminders. Pure: no React, no
 * DOM, no clock (callers pass `now`). Safe to import from the checks. */

import { ME, isExternal, type MailState, type Message, type Person } from "./mail";

export type Response = "organiser" | "none" | "accepted" | "tentative" | "declined";

export interface CalEvent {
  id: string;
  title: string;
  start: number;
  end: number;
  organiser: Person;
  /** Required attendees (the organiser is not listed). */
  required: Person[];
  location: string;
  /** A Teams meeting: it has a Join button. */
  teams: boolean;
  body: string;
  /** Your answer, or "organiser" for your own events. */
  response: Response;
  /** Your own meeting has gone out to its attendees. */
  sent?: boolean;
  /** The organiser cancelled it: it stays, struck through, until removed. */
  cancelled?: boolean;
  /** Minutes before the start; null for none. */
  reminder: number | null;
  dismissed?: boolean;
  /** A new time you proposed. */
  proposed?: { start: number; end: number };
  /** The meeting's script in Teams (see teams/meeting.ts). */
  script?: string;
  /** Another organisation's Teams meeting: Jordan joins as a guest and types a name first. */
  guest?: boolean;
}

/** Someone else's busy time, as their calendar shares it. */
export interface FreeBusy {
  address: string;
  start: number;
  end: number;
}

export interface CalState {
  events: CalEvent[];
  busy: FreeBusy[];
}

export type InviteKind = "request" | "accepted" | "tentative" | "declined" | "proposed" | "cancelled";

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export function calOf(m: Pick<MailState, "cal">): CalState {
  return m.cal ?? { events: [], busy: [] };
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/* ---------- time helpers ---------- */

export function dayStart(t: number): number {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
/** Monday of the week t is in. */
export function weekStart(t: number): number {
  const d = new Date(dayStart(t));
  const wd = (d.getDay() + 6) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - wd).getTime();
}
export function addDays(t: number, n: number): number {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()).getTime();
}
/** A time on the day of `t`: at(now, 14, 30). */
export function at(t: number, h: number, m = 0, days = 0): number {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, h, m).getTime();
}
/** The next working day after t (Monday after a Friday). */
export function nextWorkday(t: number): number {
  let d = addDays(dayStart(t), 1);
  while ([0, 6].includes(new Date(d).getDay())) d = addDays(d, 1);
  return d;
}
const isWeekend = (t: number) => [0, 6].includes(new Date(t).getDay());
/** The practice day: today, or the Monday after when today is a Saturday or Sunday. */
export function practiceDay(t: number): number {
  let d = dayStart(t);
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}
/** `n` working days after `t` (Monday to Friday). */
export function addWorkdays(t: number, n: number): number {
  let d = dayStart(t);
  for (let i = 0; i < n; i++) d = nextWorkday(d);
  return d;
}
/** "Monday 7 December": a day named so it can't be mistaken. */
export const workdayName = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const pad = (n: number) => String(n).padStart(2, "0");
export const hm = (t: number) => `${pad(new Date(t).getHours())}:${pad(new Date(t).getMinutes())}`;
export const span = (a: number, b: number) => `${hm(a)} to ${hm(b)}`;
/** "Thursday 3 December". */
export const dayName = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
/** "Thu 03/12/2026". */
export const shortDay = (t: number) => `${new Date(t).toLocaleDateString("en-GB", { weekday: "short" })} ${new Date(t).toLocaleDateString("en-GB")}`;
export const minutesOf = (e: { start: number; end: number }) => Math.round((e.end - e.start) / MIN);
export const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;

/* ---------- reading ---------- */

/** Events that show in your calendar: not declined, and not removed. */
export function shown(cal: CalState): CalEvent[] {
  return cal.events.filter((e) => e.response !== "declined").sort((a, b) => a.start - b.start || b.end - a.end);
}

export function eventsBetween(cal: CalState, from: number, to: number): CalEvent[] {
  return shown(cal).filter((e) => e.start < to && e.end > from);
}

/** Your own events that clash with a time (cancelled ones do not count). */
export function clashes(cal: CalState, slot: { start: number; end: number }, exceptId?: string): CalEvent[] {
  return shown(cal).filter((e) => e.id !== exceptId && !e.cancelled && overlaps(e, slot));
}

/** Busy blocks for one person on a stretch of time: yours from your
 * calendar, other people's from what their calendars share. */
export function busyOf(cal: CalState, address: string, from: number, to: number, exceptId?: string): { start: number; end: number; title?: string }[] {
  if (same(address, ME.address)) return eventsBetween(cal, from, to).filter((e) => e.id !== exceptId && !e.cancelled).map((e) => ({ start: e.start, end: e.end, title: e.title }));
  const theirs = cal.busy.filter((b) => same(b.address, address) && b.start < to && b.end > from).map((b) => ({ start: b.start, end: b.end }));
  const meetings = cal.events
    .filter((e) => e.id !== exceptId && !e.cancelled && e.response !== "declined" && (same(e.organiser.address, address) || e.required.some((p) => same(p.address, address))) && e.start < to && e.end > from)
    .map((e) => ({ start: e.start, end: e.end }));
  return [...theirs, ...meetings].sort((a, b) => a.start - b.start);
}

/** Who is busy during a slot: you and each attendee. */
export function whoIsBusy(cal: CalState, slot: { start: number; end: number }, people: Person[], exceptId?: string): { who: Person; start: number; end: number; title?: string }[] {
  const out: { who: Person; start: number; end: number; title?: string }[] = [];
  for (const p of [ME, ...people.filter((x) => !same(x.address, ME.address))]) {
    for (const b of busyOf(cal, p.address, slot.start, slot.end, exceptId)) if (overlaps(b, slot)) out.push({ who: p, ...b });
  }
  return out;
}

/** Side-by-side columns for a day's overlapping events, as Outlook draws them. */
export function layoutDay(events: CalEvent[]): { ev: CalEvent; col: number; cols: number }[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: { ev: CalEvent; col: number; cols: number }[] = [];
  let group: { ev: CalEvent; col: number }[] = [];
  let groupEnd = -Infinity;
  const flush = () => {
    const cols = Math.max(1, ...group.map((g) => g.col + 1));
    for (const g of group) out.push({ ...g, cols });
    group = [];
  };
  for (const ev of sorted) {
    if (ev.start >= groupEnd && group.length) flush();
    const used = group.filter((g) => g.ev.end > ev.start).map((g) => g.col);
    let col = 0;
    while (used.includes(col)) col++;
    group.push({ ev, col });
    groupEnd = Math.max(groupEnd, ev.end);
  }
  if (group.length) flush();
  return out;
}

/** Reminders that are due: from `reminder` minutes before the start until it ends. */
export function dueReminders(cal: CalState, now: number): CalEvent[] {
  return shown(cal).filter((e) => e.reminder !== null && !e.dismissed && !e.cancelled && now >= e.start - e.reminder * MIN && now < e.end);
}

/** The meeting invitation an email carries, if any. */
export function inviteOf(m: Pick<MailState, "cal">, msg: Message): CalEvent | undefined {
  return msg.invite ? calOf(m).events.find((e) => e.id === msg.invite!.eventId) : undefined;
}

/** "Accepted", "Tentative" and so on, for the answers people sent you. */
export function answersTo(m: MailState, eventId: string): Record<string, Exclude<InviteKind, "request" | "cancelled">> {
  const out: Record<string, Exclude<InviteKind, "request" | "cancelled">> = {};
  for (const x of [...m.messages].sort((a, b) => a.time - b.time)) {
    if (x.invite?.eventId === eventId && x.invite.kind !== "request" && x.invite.kind !== "cancelled" && !same(x.from.address, ME.address)) out[x.from.address.toLowerCase()] = x.invite.kind;
  }
  return out;
}

/* ---------- writing ---------- */

export const RESPONSE_SUBJECT: Record<Exclude<InviteKind, "request">, string> = {
  accepted: "Accepted",
  tentative: "Tentative",
  declined: "Declined",
  proposed: "New Time Proposed",
  cancelled: "Canceled",
};

/** The invitation email for an event (what arrives in the attendees' inboxes). */
export function inviteMessage(ev: CalEvent, id: string, time: number, extra: Partial<Message> = {}): Message {
  return {
    id,
    folder: "inbox",
    from: ev.organiser,
    to: ev.required.length ? ev.required : [ME],
    cc: [],
    bcc: [],
    subject: ev.title,
    body: ev.body,
    ownBody: ev.body,
    time,
    unread: true,
    flagged: false,
    pinned: false,
    attachments: [],
    external: isExternal(ev.organiser.address),
    focused: true,
    invite: { eventId: ev.id, kind: "request" },
    ...extra,
  };
}

export interface CalResult {
  mail: MailState;
  ok: boolean;
  error?: string;
  /** The answer email sent, when there was one. */
  sent?: Message;
}

function putEvent(m: MailState, ev: CalEvent): MailState {
  const cal = calOf(m);
  const has = cal.events.some((e) => e.id === ev.id);
  return { ...m, cal: { ...cal, events: has ? cal.events.map((e) => (e.id === ev.id ? ev : e)) : [...cal.events, ev] } };
}

function sendNote(m: MailState, note: Omit<Message, "id" | "folder" | "time" | "unread" | "flagged" | "pinned" | "focused" | "external" | "bcc" | "cc" | "attachments"> & Partial<Message>, now: number): { mail: MailState; sent: Message } {
  const sent: Message = { id: `m${m.nextId}`, folder: "sent", time: now, unread: false, flagged: false, pinned: false, focused: true, external: false, cc: [], bcc: [], attachments: [], ...note };
  return { mail: { ...m, nextId: m.nextId + 1, messages: [sent, ...m.messages] }, sent };
}

const describe = (ev: { start: number; end: number }) => `${dayName(ev.start)}, ${span(ev.start, ev.end)}`;

/** Accept, Tentative or Decline an invitation (with a new time for "proposed").
 * The answer goes back to the organiser, as Outlook sends it, and your
 * calendar shows the result. */
export function respond(m: MailState, eventId: string, answer: "accepted" | "tentative" | "declined" | "proposed", now: number, opts: { proposal?: { start: number; end: number }; note?: string; msgId?: string } = {}): CalResult {
  const ev = calOf(m).events.find((e) => e.id === eventId);
  if (!ev) return { mail: m, ok: false, error: "That meeting can't be found." };
  if (ev.response === "organiser") return { mail: m, ok: false, error: "You organised this meeting." };
  if (answer === "proposed" && (!opts.proposal || opts.proposal.end <= opts.proposal.start)) return { mail: m, ok: false, error: "Choose a new start and end time." };
  const response: Response = answer === "proposed" ? "tentative" : answer;
  let mail = putEvent(m, { ...ev, response, proposed: answer === "proposed" ? opts.proposal : ev.proposed });
  const note = (opts.note ?? "").trim();
  const body =
    answer === "proposed"
      ? `${note ? `${note}\n\n` : ""}Proposed new time: ${describe(opts.proposal!)}\nOriginal time: ${describe(ev)}`
      : `${note || (answer === "accepted" ? "Jordan Miles has accepted this meeting." : answer === "tentative" ? "Jordan Miles has tentatively accepted this meeting." : "Jordan Miles has declined this meeting.")}`;
  const r = sendNote(mail, { from: ME, to: [ev.organiser], subject: `${RESPONSE_SUBJECT[answer]}: ${ev.title}`, body, ownBody: note, invite: { eventId, kind: answer } }, now);
  mail = r.mail;
  if (opts.msgId) mail = { ...mail, messages: mail.messages.map((x) => (x.id === opts.msgId ? { ...x, unread: false } : x)) };
  return { mail, ok: true, sent: r.sent };
}

/** Save an event of your own. With attendees and `send`, the invitation goes
 * out to them (in Sent Items), and their answers come back as emails a few
 * seconds later: accepted when they are free, declined when they are busy. */
export function saveEvent(m: MailState, ev: CalEvent, now: number, send: boolean, answerDelay = 5000): CalResult {
  if (!ev.title.trim()) return { mail: m, ok: false, error: "Add a title for the event." };
  if (ev.end <= ev.start) return { mail: m, ok: false, error: "The end time must be after the start time." };
  if (send && !ev.required.length) return { mail: m, ok: false, error: "Invite at least one person, or press Save to keep it in your own calendar." };
  const mine: CalEvent = { ...ev, organiser: ME, response: "organiser", sent: send || ev.sent };
  let mail = putEvent(m, mine);
  if (!send) return { mail, ok: true };
  const r = sendNote(mail, { from: ME, to: mine.required, subject: mine.title, body: mine.body, ownBody: mine.body, invite: { eventId: mine.id, kind: "request" } }, now);
  mail = r.mail;
  // Their answers, from what their calendars say.
  const cal = calOf(mail);
  let nextId = mail.nextId;
  const pending = [...mail.pending];
  mine.required.forEach((p, i) => {
    if (isExternal(p.address) || same(p.address, ME.address)) return;
    const busy = busyOf(cal, p.address, mine.start, mine.end, mine.id).some((b) => overlaps(b, mine));
    const kind: InviteKind = busy ? "declined" : "accepted";
    const id = `m${nextId++}`;
    pending.push({
      ruleId: `cal-${mine.id}`,
      dueAt: now + answerDelay + i * 1500,
      message: {
        id,
        folder: "inbox",
        from: p,
        to: [ME],
        cc: [],
        bcc: [],
        subject: `${RESPONSE_SUBJECT[kind]}: ${mine.title}`,
        body: busy ? `${p.name} has declined this meeting.\n\nSorry, I'm busy then.` : `${p.name} has accepted this meeting.`,
        time: 0,
        unread: true,
        flagged: false,
        pinned: false,
        attachments: [],
        external: false,
        focused: true,
        invite: { eventId: mine.id, kind },
      },
    });
  });
  return { mail: { ...mail, nextId, pending }, ok: true, sent: r.sent };
}

/** Delete one of your events (a sent meeting is cancelled for everyone). */
export function deleteEvent(m: MailState, eventId: string): CalResult {
  const cal = calOf(m);
  if (!cal.events.some((e) => e.id === eventId)) return { mail: m, ok: false, error: "That event can't be found." };
  return { mail: { ...m, cal: { ...cal, events: cal.events.filter((e) => e.id !== eventId) } }, ok: true };
}

/** "Remove from calendar" on a cancelled meeting. */
export function removeCancelled(m: MailState, eventId: string, msgId?: string): CalResult {
  const ev = calOf(m).events.find((e) => e.id === eventId);
  if (!ev) return { mail: m, ok: false, error: "It is already gone from your calendar." };
  if (!ev.cancelled) return { mail: m, ok: false, error: "This meeting has not been cancelled." };
  const r = deleteEvent(m, eventId);
  const mail = msgId ? { ...r.mail, messages: r.mail.messages.map((x) => (x.id === msgId ? { ...x, unread: false } : x)) } : r.mail;
  return { mail, ok: true };
}

export function dismissReminder(m: MailState, eventId: string): MailState {
  const cal = calOf(m);
  return { ...m, cal: { ...cal, events: cal.events.map((e) => (e.id === eventId ? { ...e, dismissed: true } : e)) } };
}

/** Add events and busy times a step needs: events by id (an event the
 * learner answered stays as they left it), busy times when missing. */
export function withCal(m: MailState, events: CalEvent[] = [], busy: FreeBusy[] = [], replace = false): MailState {
  const cal = calOf(m);
  let evs = cal.events;
  for (const e of events) {
    const i = evs.findIndex((x) => x.id === e.id);
    if (i < 0) evs = [...evs, { ...e }];
    else if (replace) evs = evs.map((x, k) => (k === i ? { ...e } : x));
  }
  const key = (b: FreeBusy) => `${b.address.toLowerCase()}|${b.start}|${b.end}`;
  const have = new Set(cal.busy.map(key));
  const addBusy = busy.filter((b) => !have.has(key(b)));
  if (evs === cal.events && !addBusy.length && m.cal) return m;
  return { ...m, cal: { events: evs, busy: [...cal.busy, ...addBusy] } };
}
