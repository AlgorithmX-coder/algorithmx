/* What Northfield's websites remember about Jordan, kept with the one
 * practice computer (desk2:pc): courier bookings on the carrier's site,
 * holiday requests on the HR site, the holiday balance and the team's
 * leave calendar. Pure: the types, the empty state, and what a step's
 * needs add (ensure) or put back (restore). Unit-tested. */

import type { MfaPrompt, PwFacts } from "./secure";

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
  /** Jordan's account on the HR site: a fingerprint of the password (never
   *  the password), and whether the site makes Jordan change it first. */
  account?: { print: string; mustChange: boolean };
  /** Sign-in requests sent to the Authenticator app, oldest first. */
  mfa?: MfaPrompt[];
  /** Jordan's phone is on the desk, beside the screen. */
  phone?: boolean;
  /** The jobs site and the agency's tests (left out before Module 13). */
  jobs?: JobsWeb;
}

/** A job application sent on the jobs site (Roleways). */
export interface JobApplication {
  /** The advert's id. */
  job: string;
  /** The file attached, as it was on the computer. */
  file: { name: string; path: string };
  message: string;
  sentAt: number;
}

/** Jordan's typing test at the agency (Fernley Recruitment). */
export interface TypingResult {
  /** Per cent, whole numbers. */
  accuracy: number;
  wpm: number;
  /** Pasting was tried (and refused) during the test. */
  pasted: boolean;
  /** Typed by Do it for me, and the result says so. */
  helped: boolean;
  at: number;
}

/** What the jobs site and the agency remember. */
export interface JobsWeb {
  applied: JobApplication[];
  /** Adverts reported, by id. */
  reported: string[];
  profile: { headline: string; summary: string } | null;
  typing: TypingResult | null;
  /** When the Excel test was started (lesson clock), for its countdown. */
  excelStartedAt: number | null;
}

export const emptyJobs = (): JobsWeb => ({ applied: [], reported: [], profile: null, typing: null, excelStartedAt: null });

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
  /** The HR account the step starts from: set when there is none, or always with freshAccount. */
  account?: { print: string; mustChange: boolean };
  freshAccount?: boolean;
  /** The sign-in requests the step starts with: set when there are none, or always with freshMfa. */
  mfa?: MfaPrompt[];
  freshMfa?: boolean;
  /** Put the phone on the desk. */
  phone?: boolean;
  /** The jobs site and agency: set when there is none, or always with freshJobs (the step's own from last time go). */
  jobs?: Partial<JobsWeb>;
  freshJobs?: boolean;
}

export type WebEvent =
  | { type: "courierBooked"; ref: string; tracking: string; booking: CourierBooking }
  | { type: "courierCancelled"; ref: string }
  | { type: "courierFormError"; message: string }
  /* an error the form showed went as its field was filled in: `left` is the first one still showing */
  | { type: "courierFormFixed"; left: string | null }
  | { type: "leaveRequested"; request: LeaveRequest }
  | { type: "leaveCancelled"; id: string }
  | { type: "leaveFormError"; message: string }
  /* signing in (see secure.ts): facts only, never what was typed */
  | { type: "pwChangeError"; message: string }
  | { type: "pwChanged"; facts: PwFacts }
  | { type: "signInTried"; ok: boolean; site: string; why?: "wrong" | "empty" }
  | { type: "signedIn"; site: string }
  | { type: "mfaShown"; id: string; kind: MfaPrompt["kind"] }
  | { type: "mfaAnswered"; id: string; kind: MfaPrompt["kind"]; answer: NonNullable<MfaPrompt["answer"]> }
  | { type: "fakeTyped"; url: string; field: "email" | "password" }
  | { type: "fakeSubmitted"; url: string; password: boolean }
  /* the jobs site (Roleways) and the agency (Fernley Recruitment) */
  | { type: "jobsSearched"; what: string; where: string; results: string[] }
  | { type: "jobsFiltered"; jobType: string; miles: number; results: string[] }
  | { type: "jobOpened"; job: string; title: string; scam: boolean }
  | { type: "jobApplyError"; job: string; message: string }
  | { type: "jobApplied"; job: string; title: string; scam: boolean; file: { name: string; path: string }; message: string }
  | { type: "jobReported"; job: string; scam: boolean; reasons: string[] }
  | { type: "jobProfileSaved"; headline: string; summary: string }
  | { type: "typingStarted" }
  | { type: "typingPasted" }
  | { type: "typingFinished"; accuracy: number; wpm: number; pasted: boolean; helped: boolean; typed: string }
  | { type: "excelTestStarted"; path: string };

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
    ...(w.account && typeof w.account.print === "string" ? { account: { print: w.account.print, mustChange: !!w.account.mustChange } } : {}),
    ...(Array.isArray(w.mfa) ? { mfa: w.mfa } : {}),
    ...(w.phone ? { phone: true } : {}),
    ...(w.jobs && typeof w.jobs === "object" ? { jobs: { ...emptyJobs(), ...w.jobs } } : {}),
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
  if (n.account && (n.freshAccount || !out.account)) out = { ...out, account: { ...n.account } };
  if (n.mfa && (n.freshMfa || !out.mfa)) out = { ...out, mfa: copy(n.mfa) };
  if (typeof n.phone === "boolean" && !!out.phone !== n.phone) out = { ...out, phone: n.phone };
  if (n.freshJobs || (n.jobs && !out.jobs)) out = { ...out, jobs: { ...emptyJobs(), ...copy(n.jobs ?? {}) } };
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
  let out = ensureWeb(w, { ...n, freshAccount: !!n.account, freshMfa: !!n.mfa, freshJobs: n.freshJobs || !!n.jobs });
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
    account: a.account ?? b.account,
    freshAccount: a.freshAccount || b.freshAccount,
    mfa: a.mfa ?? b.mfa,
    freshMfa: a.freshMfa || b.freshMfa,
    phone: b.phone ?? a.phone,
    jobs: a.jobs || b.jobs ? { ...(a.jobs ?? {}), ...(b.jobs ?? {}) } : undefined,
    freshJobs: a.freshJobs || b.freshJobs,
  };
}

/** A step's needs as they carry on into the next steps of its run: the
 *  fresh flags only apply when the run starts. */
export const resumeWeb = (n: WebNeeds | undefined): WebNeeds | undefined => n && { ...n, freshBookings: false, freshLeave: false, freshAccount: false, freshMfa: false, freshJobs: false };
