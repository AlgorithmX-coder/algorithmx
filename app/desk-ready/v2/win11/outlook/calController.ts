/* Outlook's Calendar: the views, the event card, New event (with the same
 * people picker as mail and a Scheduling Assistant), answering invitations
 * (Accept, Tentative, Decline, Propose new time), cancellations, and the
 * reminders that pop up 15 minutes before. Every action updates the one
 * calendar store (mail.cal, see cal.ts) and writes the event log. */

import type { WmAction } from "../wm";
import type { CalView, EventDraft, EventInput, OutlookCal, OutlookState, SimState, Toast } from "../types";
import { ME, isValidAddress, resolveTyped, suggest, type MailState, type Person } from "./mail";
import { DAY, at, calOf, clashes, dayStart, deleteEvent, dismissReminder, dueReminders, hm, removeCancelled, respond, saveEvent, whoIsBusy, type CalEvent } from "./cal";

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

export interface CalBase {
  get: Get;
  set: SetS;
  emit: Emit;
  /** The lesson clock. */
  now: () => number;
  wm: (a: WmAction) => void;
  focusWin: (id: string) => void;
  /** Outlook's main window (opened if needed). */
  openOutlook: () => string;
  /** Teams' screen before a meeting. */
  join: (eventId: string, from: string) => void;
}

export const VIEW_LABEL: Record<CalView, string> = { day: "Day", workweek: "Work week", week: "Week", month: "Month" };

/** "13:30" to a time on a day. */
export function timeOn(day: number, hhmm: string): number | null {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return at(day, h, min);
}

/** The times New event offers, every half hour. */
export const TIMES = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

export type CalController = ReturnType<typeof createCalController>;

let seq = 0;

export function createCalController(b: CalBase) {
  const { get, set, emit, now } = b;
  const shownReminders = new Set<string>();

  const olOf = (id: string) => {
    const a = get().apps[id];
    return a?.kind === "outlook" ? a : undefined;
  };
  const calState = (id: string): OutlookCal => olOf(id)?.cal ?? { view: "workweek", day: now(), open: null, draft: null, propose: null };
  const patchCal = (id: string, fn: (c: OutlookCal) => OutlookCal) =>
    set((s) => {
      const a = s.apps[id];
      if (a?.kind !== "outlook") return s;
      const o = a as OutlookState;
      return { ...s, apps: { ...s.apps, [id]: { ...o, cal: fn(o.cal ?? { view: "workweek", day: now(), open: null, draft: null, propose: null }) } } };
    });
  const patchDraft = (id: string, fn: (d: EventDraft) => EventDraft) => patchCal(id, (c) => (c.draft ? { ...c, draft: fn(c.draft) } : c));
  const setMail = (mail: MailState) => set((s) => ({ ...s, mail }));
  const evOf = (eventId: string) => calOf(get().mail).events.find((e) => e.id === eventId);

  /* ----- moving around ----- */

  function openCalendar(winId?: string): string {
    const id = winId ?? b.openOutlook();
    const o = olOf(id);
    if (!o) return id;
    set((s) => ({ ...s, apps: { ...s.apps, [id]: { ...o, module: "calendar", cal: o.cal ?? { view: "workweek", day: now(), open: null, draft: null, propose: null } } } }));
    b.wm({ type: "setTitle", id, title: "Calendar - Jordan Miles - Outlook" });
    emit({ type: "calendarOpened", app: "outlook", view: calState(id).view });
    return id;
  }
  function setView(winId: string, view: CalView) {
    patchCal(winId, (c) => ({ ...c, view }));
    emit({ type: "calViewChanged", view });
  }
  /** Back or forward a day, a week or a month; 0 is Today. */
  function go(winId: string, delta: number) {
    patchCal(winId, (c) => {
      if (delta === 0) return { ...c, day: now() };
      const d = new Date(c.day);
      if (c.view === "month") return { ...c, day: new Date(d.getFullYear(), d.getMonth() + delta, 1, 12).getTime() };
      const step = c.view === "day" ? 1 : 7;
      return { ...c, day: new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta * step, 12).getTime() };
    });
  }
  function goDay(winId: string, day: number, view?: CalView) {
    patchCal(winId, (c) => ({ ...c, day, view: view ?? c.view }));
  }
  function openEvent(winId: string, eventId: string | null) {
    patchCal(winId, (c) => ({ ...c, open: eventId }));
    const ev = eventId ? evOf(eventId) : undefined;
    if (ev) emit({ type: "eventOpened", id: ev.id, title: ev.title });
  }

  /* ----- New event ----- */

  function newEvent(winId: string, start?: number) {
    const t = start ?? at(calState(winId).day, Math.min(17, new Date(now()).getHours() + 1), 0);
    const d: EventDraft = { id: `ev-new-${Date.now().toString(36)}${++seq}`, title: "", required: [], input: "", suggest: null, day: dayStart(t), start: hm(t), end: hm(t + 30 * 60_000), location: "", teams: false, body: "", assistant: false, error: null, existing: false };
    patchCal(winId, (c) => ({ ...c, draft: d, open: null, propose: null }));
  }
  function editEvent(winId: string, eventId: string) {
    const e = evOf(eventId);
    if (!e || e.response !== "organiser") return;
    const d: EventDraft = { id: e.id, title: e.title, required: e.required.map((p) => ({ ...p })), input: "", suggest: null, day: dayStart(e.start), start: hm(e.start), end: hm(e.end), location: e.location, teams: e.teams, body: e.body, assistant: false, error: null, existing: true };
    patchCal(winId, (c) => ({ ...c, draft: d, open: null }));
  }
  function setDraft(winId: string, p: Partial<Pick<EventDraft, "title" | "day" | "start" | "end" | "location" | "teams" | "body" | "assistant">>) {
    patchDraft(winId, (d) => {
      const next = { ...d, ...p, error: null };
      // Moving the start keeps the length, as Outlook does.
      if (p.start && !p.end) {
        const a0 = timeOn(d.day, d.start);
        const b0 = timeOn(d.day, d.end);
        const a1 = timeOn(d.day, p.start);
        if (a0 !== null && b0 !== null && a1 !== null) next.end = hm(a1 + (b0 - a0));
      }
      return next;
    });
  }
  function setInput(winId: string, input: string) {
    patchDraft(winId, (d) => ({ ...d, input, suggest: input.trim() ? 0 : null }));
  }
  function suggestions(d: EventDraft): Person[] {
    return suggest(get().mail.contacts, d.input, d.required.map((r) => r.address));
  }
  function addAttendee(winId: string, p: Person) {
    patchDraft(winId, (d) => (d.required.some((r) => r.address.toLowerCase() === p.address.toLowerCase()) ? { ...d, input: "", suggest: null } : { ...d, required: [...d.required, { name: p.name, address: p.address, ...(isValidAddress(p.address) ? {} : { invalid: true }) }], input: "", suggest: null }));
  }
  function commitInput(winId: string) {
    const d = calState(winId).draft;
    if (!d || !d.input.trim()) return;
    const sug = suggestions(d);
    const p = sug[d.suggest ?? 0] ?? resolveTyped(get().mail.contacts, d.input);
    if (p) addAttendee(winId, p);
  }
  function removeAttendee(winId: string, address: string) {
    patchDraft(winId, (d) => ({ ...d, required: d.required.filter((r) => r.address !== address) }));
  }
  function discardDraft(winId: string) {
    patchCal(winId, (c) => ({ ...c, draft: null }));
  }
  /** Save (no attendees) or Send (with attendees). */
  function saveDraft(winId: string, send: boolean): boolean {
    const d = calState(winId).draft;
    if (!d) return false;
    const start = timeOn(d.day, d.start);
    const end = timeOn(d.day, d.end);
    if (start === null || end === null) {
      patchDraft(winId, (x) => ({ ...x, error: "Choose a start and an end time." }));
      return false;
    }
    if (d.required.some((r) => r.invalid)) {
      patchDraft(winId, (x) => ({ ...x, error: `${d.required.find((r) => r.invalid)!.address} isn't a valid email address.` }));
      return false;
    }
    const ev: CalEvent = { id: d.id, title: d.title.trim(), start, end, organiser: ME, required: d.required.map(({ name, address }) => ({ name, address })), location: d.teams ? "Microsoft Teams Meeting" : d.location.trim(), teams: d.teams, body: d.body, response: "organiser", reminder: 15 };
    const busy = whoIsBusy(calOf(get().mail), ev, ev.required, ev.id);
    const r = saveEvent(get().mail, ev, now(), send && ev.required.length > 0);
    if (!r.ok) {
      patchDraft(winId, (x) => ({ ...x, error: r.error ?? "That can't be saved." }));
      return false;
    }
    setMail(r.mail);
    patchCal(winId, (c) => ({ ...c, draft: null, day: start }));
    emit({ type: "eventSaved", id: ev.id, title: ev.title, start, end, attendees: ev.required.map((p) => p.address), teams: ev.teams, location: ev.location, body: ev.body, sent: send && ev.required.length > 0, clashes: busy.map((x) => ({ who: x.who.address, ...(x.title ? { title: x.title } : {}) })) });
    return true;
  }
  function removeEvent(winId: string, eventId: string) {
    const e = evOf(eventId);
    if (!e) return;
    setMail(deleteEvent(get().mail, eventId).mail);
    patchCal(winId, (c) => ({ ...c, open: null }));
    emit({ type: "eventDeleted", id: e.id, title: e.title });
  }

  /* ----- invitations ----- */

  function answer(eventId: string, ans: "accepted" | "tentative" | "declined" | "proposed", opts: { msgId?: string; proposal?: { start: number; end: number } } = {}): string | null {
    const e = evOf(eventId);
    if (!e) return "That meeting can't be found.";
    const cal = calOf(get().mail);
    const r = respond(get().mail, eventId, ans, now(), opts);
    if (!r.ok) return r.error ?? "That didn't work.";
    setMail(r.mail);
    emit({
      type: "inviteAnswered",
      eventId,
      title: e.title,
      answer: ans,
      start: e.start,
      end: e.end,
      ...(opts.proposal ? { proposal: opts.proposal, proposalClashes: clashes(cal, opts.proposal, eventId).map((x) => x.title) } : {}),
      clashes: clashes(cal, e, eventId).map((x) => x.title),
    });
    return null;
  }
  function openPropose(winId: string, eventId: string, msgId?: string) {
    const e = evOf(eventId);
    if (!e) return;
    patchCal(winId, (c) => ({ ...c, propose: { eventId, msgId, day: dayStart(e.start), start: hm(e.start), end: hm(e.end), error: null } }));
  }
  function setPropose(winId: string, p: Partial<{ day: number; start: string; end: string }>) {
    patchCal(winId, (c) => {
      if (!c.propose) return c;
      const next = { ...c.propose, ...p, error: null };
      if (p.start && !p.end) {
        const a0 = timeOn(c.propose.day, c.propose.start);
        const b0 = timeOn(c.propose.day, c.propose.end);
        const a1 = timeOn(c.propose.day, p.start);
        if (a0 !== null && b0 !== null && a1 !== null) next.end = hm(a1 + (b0 - a0));
      }
      return { ...c, propose: next };
    });
  }
  function sendPropose(winId: string): boolean {
    const p = calState(winId).propose;
    if (!p) return false;
    const start = timeOn(p.day, p.start);
    const end = timeOn(p.day, p.end);
    if (start === null || end === null || end <= start) {
      patchCal(winId, (c) => (c.propose ? { ...c, propose: { ...c.propose, error: "The end time must be after the start time." } } : c));
      return false;
    }
    const err = answer(p.eventId, "proposed", { msgId: p.msgId, proposal: { start, end } });
    if (err) {
      patchCal(winId, (c) => (c.propose ? { ...c, propose: { ...c.propose, error: err } } : c));
      return false;
    }
    patchCal(winId, (c) => ({ ...c, propose: null }));
    return true;
  }
  function closePropose(winId: string) {
    patchCal(winId, (c) => ({ ...c, propose: null }));
  }
  function removeFromCalendar(eventId: string, msgId?: string) {
    const e = evOf(eventId);
    const r = removeCancelled(get().mail, eventId, msgId);
    if (!r.ok || !e) return;
    setMail(r.mail);
    emit({ type: "cancelledRemoved", eventId, title: e.title });
  }

  /* ----- reminders ----- */

  function tickReminders() {
    const meet = get().teams.meeting;
    for (const e of dueReminders(calOf(get().mail), now())) {
      if (shownReminders.has(e.id) || get().toasts.some((t) => t.eventId === e.id)) continue;
      // Already in the call (or been in it): no reminder.
      if (meet?.eventId === e.id && meet.stage !== "prejoin") continue;
      shownReminders.add(e.id);
      const t: Toast = { id: `rem-${e.id}`, app: "reminder", title: e.title, body: e.location || (e.teams ? "Microsoft Teams Meeting" : ""), eventId: e.id, at: now() };
      set((s) => ({ ...s, toasts: [...s.toasts.filter((x) => x.eventId !== e.id), t].slice(-3) }));
      emit({ type: "reminderShown", eventId: e.id, title: e.title });
    }
  }
  function dismiss(eventId: string) {
    set((s) => ({ ...s, mail: dismissReminder(s.mail, eventId), toasts: s.toasts.filter((t) => t.eventId !== eventId) }));
    emit({ type: "reminderDismissed", eventId });
  }
  function joinFromReminder(eventId: string) {
    set((s) => ({ ...s, mail: dismissReminder(s.mail, eventId), toasts: s.toasts.filter((t) => t.eventId !== eventId) }));
    b.join(eventId, "reminder");
  }
  /** A reminder put away for good when the step starts over. */
  function forgetReminder(eventId: string) {
    shownReminders.delete(eventId);
  }

  return {
    calState,
    openCalendar,
    setView,
    go,
    goDay,
    openEvent,
    newEvent,
    editEvent,
    setDraft,
    setInput,
    suggestions,
    addAttendee,
    commitInput,
    removeAttendee,
    discardDraft,
    saveDraft,
    removeEvent,
    answer,
    openPropose,
    setPropose,
    sendPropose,
    closePropose,
    removeFromCalendar,
    tickReminders,
    dismiss,
    joinFromReminder,
    forgetReminder,
    join: (eventId: string, from: string) => b.join(eventId, from),
    DAY,
  };
}
