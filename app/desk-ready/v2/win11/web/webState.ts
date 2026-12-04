/* What Northfield's websites remember about Jordan, kept with the one
 * practice computer (desk2:pc): courier bookings on the carrier's site,
 * holiday requests on the HR site, the holiday balance and the team's
 * leave calendar. Pure: the types, the empty state, and what a step's
 * needs add (ensure) or put back (restore). Unit-tested. */

/** An address on a booking or in the carrier's address book. */
export interface PostalAddress {
  name: string;
  lines: string[];
  town: string;
  postcode: string;
  contact?: string;
  phone?: string;
}

export type CourierService = "economy" | "nextDay" | "nextDayNoon" | "sameDay";
export type ParcelSize = "small" | "medium" | "large";

/** One booking on the courier's site (My bookings). */
export interface CourierBooking {
  /** The booking reference, "HW-48213". */
  ref: string;
  /** The tracking number the carrier gives, "HWP 7731 4420". */
  tracking: string;
  status: "booked" | "cancelled";
  /** When it was booked (ms) and who by. */
  bookedAt: number;
  by: string;
  collect: PostalAddress;
  deliver: PostalAddress;
  parcels: number;
  /** Weight of each parcel (kg). */
  weightKg: number;
  size: ParcelSize;
  service: CourierService;
  /** Collection date, "2026-12-08". */
  date: string;
  /** Our reference, printed on the label ("PO 3318"). */
  reference: string;
  /** Price, including VAT (£). */
  price: number;
}

/** A holiday request on the HR site. */
export interface LeaveRequest {
  id: string;
  /** First and last day off, "2026-12-14". */
  from: string;
  to: string;
  /** Working days it uses. */
  days: number;
  note: string;
  status: "pending" | "approved" | "cancelled";
  sentAt: number;
}

/** Someone else's time off, on the team calendar. */
export interface TeamLeave {
  who: string;
  from: string;
  to: string;
  status: "approved" | "pending";
}

export interface WebState {
  v: 1;
  bookings: CourierBooking[];
  leave: LeaveRequest[];
  /** Days of annual leave Jordan has left this year. */
  balance: number;
  teamLeave: TeamLeave[];
}

/** What a step needs on the websites. */
export interface WebNeeds {
  /** Matched by ref: added when missing. */
  bookings?: CourierBooking[];
  /** The step starts on exactly these bookings (its own from last time go). */
  freshBookings?: boolean;
  leave?: LeaveRequest[];
  /** The step starts on exactly these holiday requests. */
  freshLeave?: boolean;
  balance?: number;
  teamLeave?: TeamLeave[];
}

export type WebEvent =
  | { type: "courierBooked"; ref: string; tracking: string; booking: CourierBooking }
  | { type: "courierCancelled"; ref: string }
  | { type: "courierFormError"; message: string }
  | { type: "leaveRequested"; request: LeaveRequest }
  | { type: "leaveCancelled"; id: string }
  | { type: "leaveFormError"; message: string };

export const emptyWeb = (): WebState => ({ v: 1, bookings: [], leave: [], balance: 0, teamLeave: [] });

/** A remembered state from storage, or the empty one. */
export function readWeb(raw: unknown): WebState {
  const w = raw as Partial<WebState> | undefined;
  if (!w || w.v !== 1) return emptyWeb();
  return {
    v: 1,
    bookings: Array.isArray(w.bookings) ? w.bookings : [],
    leave: Array.isArray(w.leave) ? w.leave : [],
    balance: typeof w.balance === "number" ? w.balance : 0,
    teamLeave: Array.isArray(w.teamLeave) ? w.teamLeave : [],
  };
}

const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** Add what the step needs and leave the learner's own work alone. With a
 *  fresh flag, the bookings (or holiday requests) are exactly the step's. */
export function ensureWeb(w: WebState, n: WebNeeds | undefined): WebState {
  if (!n) return w;
  let out = w;
  if (n.freshBookings) out = { ...out, bookings: copy(n.bookings ?? []) };
  else if (n.bookings?.length) {
    const add = n.bookings.filter((b) => !out.bookings.some((x) => x.ref === b.ref));
    if (add.length) out = { ...out, bookings: [...out.bookings, ...copy(add)] };
  }
  if (n.freshLeave) out = { ...out, leave: copy(n.leave ?? []) };
  else if (n.leave?.length) {
    const add = n.leave.filter((l) => !out.leave.some((x) => x.id === l.id));
    if (add.length) out = { ...out, leave: [...out.leave, ...copy(add)] };
  }
  /* the days left before any request: requests are taken off as they are shown */
  if (typeof n.balance === "number" && out.balance !== n.balance) out = { ...out, balance: n.balance };
  if (n.teamLeave && JSON.stringify(n.teamLeave) !== JSON.stringify(out.teamLeave)) out = { ...out, teamLeave: copy(n.teamLeave) };
  return out;
}

/** "Put this step back to the start": the step's own bookings and holiday
 *  requests exactly as it began (one the learner cancelled is booked again).
 *  With a fresh flag, the learner's own from last time go as well; without
 *  one they stay, since an earlier step may have made them, all but a
 *  booking again of one the step lays out (the same delivery, the same
 *  reference): that is this step's work from last time. */
export function restoreWeb(w: WebState, n: WebNeeds | undefined): WebState {
  if (!n) return w;
  let out = ensureWeb(w, n);
  if (!n.freshBookings && n.bookings?.length) {
    const mine = new Map(n.bookings.map((b) => [b.ref, b]));
    const job = (b: CourierBooking) => `${b.deliver.name}|${b.deliver.postcode}|${b.reference.trim().toLowerCase()}`;
    const jobs = new Set(n.bookings.map(job));
    out = { ...out, bookings: out.bookings.filter((b) => mine.has(b.ref) || !jobs.has(job(b))).map((b) => (mine.has(b.ref) ? copy(mine.get(b.ref)!) : b)) };
  }
  if (!n.freshLeave && n.leave?.length) {
    const mine = new Map(n.leave.map((l) => [l.id, l]));
    out = { ...out, leave: out.leave.map((l) => (mine.has(l.id) ? copy(mine.get(l.id)!) : l)) };
  }
  return out;
}

/** Several steps' web needs as one. */
export function mergeWebNeeds(a: WebNeeds | undefined, b: WebNeeds | undefined): WebNeeds | undefined {
  if (!a) return b;
  if (!b) return a;
  const byRef = new Map<string, CourierBooking>();
  for (const x of [...(a.bookings ?? []), ...(b.bookings ?? [])]) byRef.set(x.ref, x);
  const byId = new Map<string, LeaveRequest>();
  for (const x of [...(a.leave ?? []), ...(b.leave ?? [])]) byId.set(x.id, x);
  return {
    bookings: a.bookings || b.bookings ? [...byRef.values()] : undefined,
    freshBookings: a.freshBookings || b.freshBookings,
    leave: a.leave || b.leave ? [...byId.values()] : undefined,
    freshLeave: a.freshLeave || b.freshLeave,
    balance: b.balance ?? a.balance,
    teamLeave: b.teamLeave ?? a.teamLeave,
  };
}

/** A step's needs as they carry on into the next steps of its run: the
 *  fresh flags only apply when the run starts. */
export const resumeWeb = (n: WebNeeds | undefined): WebNeeds | undefined => n && { ...n, freshBookings: false, freshLeave: false };
