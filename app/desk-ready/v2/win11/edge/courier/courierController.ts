/* Hopwell Couriers in Edge: the booking form (kept on the tab, for the
 * address it was filled on), booking, My bookings with Cancel and Book
 * again, and the emails the carrier sends. Bookings live in s.web, which
 * the practice computer remembers. No React here. */

import { F, ME, type Message } from "../../outlook/mail";
import type { EventInput, SimState } from "../../types";
import type { EdgeState, EdgeTab } from "../state";
import {
  HW_BOOK,
  HW_BOOKED,
  HW_FROM,
  blankForm,
  bookingFrom,
  cancellationEmail,
  confirmationEmail,
  courierRoute,
  formFrom,
  newRefs,
  validateForm,
  type CourierForm,
  type FormError,
  type FormField,
} from "./courierData";

export interface CourierTab {
  /** The address the form was filled on: another address starts afresh. */
  url: string;
  form: CourierForm;
  errors: FormError[];
  /** The booking whose Cancel is waiting for "Yes, cancel it". */
  confirm: string | null;
}

export interface CourierBase {
  get: () => SimState;
  set: (fn: (s: SimState) => SimState) => void;
  emit: (e: EventInput) => void;
  now: () => number;
  edOf: (id: string) => EdgeState | undefined;
  patch: (id: string, fn: (e: EdgeState) => EdgeState) => void;
  navigate: (id: string, url: string) => void;
}

/** How long Hopwell's emails take to arrive (ms). */
export const MAIL_DELAY = 2500;

export type CourierController = ReturnType<typeof createCourierController>;

export function createCourierController(b: CourierBase) {
  const { get, set, emit } = b;
  const tabOf = (id: string): EdgeTab | undefined => {
    const e = b.edOf(id);
    return e ? e.tabs[e.active] : undefined;
  };
  const urlOf = (t: EdgeTab) => t.history[t.index];

  /** The form as the page shows it: what was typed here, or a fresh one
   *  (filled from a booking for Book again). */
  function view(id: string): CourierTab | null {
    const t = tabOf(id);
    if (!t) return null;
    const url = urlOf(t);
    if (t.courier && t.courier.url === url) return t.courier;
    const r = courierRoute(url);
    const again = r?.again ? get().web.bookings.find((x) => x.ref === r.again) : undefined;
    return { url, form: again ? formFrom(again) : blankForm(), errors: [], confirm: null };
  }
  const patchView = (id: string, fn: (c: CourierTab) => CourierTab) => {
    const c = view(id);
    if (!c) return;
    const next = fn(c);
    b.patch(id, (e) => ({ ...e, tabs: e.tabs.map((t, i) => (i === e.active ? { ...t, courier: next } : t)) }));
  };

  function setField<K extends FormField>(id: string, field: K, value: CourierForm[K]) {
    const had = view(id)?.errors ?? [];
    patchView(id, (c) => ({ ...c, form: { ...c.form, [field]: value }, errors: c.errors.filter((x) => x.field !== field) }));
    /* the lesson stops showing an error the page no longer shows */
    if (had.some((x) => x.field === field)) emit({ type: "courierFormFixed", left: had.find((x) => x.field !== field)?.message ?? null });
  }

  /** Deliver an email from Hopwell to Jordan's Inbox, a moment later. */
  function mail(idPrefix: string, ref: string, m: { subject: string; body: string }) {
    const now = b.now();
    const message: Message = {
      id: `${idPrefix}-${ref}`,
      folder: F.inbox,
      from: { ...HW_FROM },
      to: [ME],
      cc: [],
      bcc: [],
      subject: m.subject,
      body: m.body,
      time: 0,
      unread: true,
      flagged: false,
      pinned: false,
      attachments: [],
      external: true,
      focused: true,
    };
    set((s) => (s.mail.messages.some((x) => x.id === message.id) || s.mail.pending.some((p) => p.message.id === message.id) ? s : { ...s, mail: { ...s.mail, pending: [...s.mail.pending, { ruleId: "hopwell", dueAt: now + MAIL_DELAY, message }] } }));
  }

  /** Book collection: check the form, then book it and show the confirmation. */
  function submit(id: string): string | null {
    const c = view(id);
    if (!c) return null;
    const errors = validateForm(c.form, b.now());
    if (errors.length) {
      patchView(id, (x) => ({ ...x, errors }));
      emit({ type: "courierFormError", message: errors[0].message });
      return null;
    }
    const web = get().web;
    const { ref, tracking } = newRefs(web.bookings.length + 1, web.bookings.map((x) => x.ref));
    const booking = bookingFrom(c.form, { now: b.now(), ref, tracking, by: ME.name });
    set((s) => ({ ...s, web: { ...s.web, bookings: [...s.web.bookings, booking] } }));
    emit({ type: "courierBooked", ref, tracking, booking });
    mail("hw-ok", ref, confirmationEmail(booking));
    /* the form is done with: the next visit to Book starts afresh */
    b.patch(id, (e) => ({ ...e, tabs: e.tabs.map((t, i) => (i === e.active ? { ...t, courier: undefined } : t)) }));
    b.navigate(id, `${HW_BOOKED}?ref=${ref}`);
    return ref;
  }

  function askCancel(id: string, ref: string | null) {
    patchView(id, (c) => ({ ...c, confirm: ref }));
  }
  /** "Yes, cancel it". */
  function cancel(id: string, ref?: string) {
    const which = ref ?? view(id)?.confirm;
    const bk = get().web.bookings.find((x) => x.ref === which);
    if (!bk || bk.status !== "booked") return askCancel(id, null);
    set((s) => ({ ...s, web: { ...s.web, bookings: s.web.bookings.map((x) => (x.ref === bk.ref ? { ...x, status: "cancelled" as const } : x)) } }));
    askCancel(id, null);
    emit({ type: "courierCancelled", ref: bk.ref });
    mail("hw-x", bk.ref, cancellationEmail(bk));
  }
  /** Book again: the form, filled from that booking, date left to choose. */
  function again(id: string, ref: string) {
    b.navigate(id, `${HW_BOOK}?again=${encodeURIComponent(ref)}`);
  }

  return { view, setField, submit, askCancel, cancel, again };
}
