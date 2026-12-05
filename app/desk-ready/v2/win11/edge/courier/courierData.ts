/* Hopwell Couriers, an invented carrier Northfield books collections with.
 * Pure: the site's addresses, the account's address book, the services and
 * their prices, the collection dates on offer from the lesson clock, the
 * booking form's checks (plain messages), and the booking reference and
 * tracking number. No React, no DOM. Unit-tested. */

import type { CourierBooking, CourierService, ParcelSize, PostalAddress } from "../../web/webState";

import { BANK_HOLIDAYS as UK_BANK_HOLIDAYS } from "../../web/leave";

export const HW_HOST = "www.hopwellcouriers.example";
export const HW_HOME = `https://${HW_HOST}/`;
export const HW_BOOK = `${HW_HOME}book`;
export const HW_BOOKINGS = `${HW_HOME}bookings`;
export const HW_BOOKED = `${HW_HOME}booked`;
export const HW_FROM = { name: "Hopwell Couriers", address: "bookings@hopwellcouriers.example" };

export type CourierPage = "home" | "book" | "bookings" | "booked";

export const isCourierUrl = (url: string) => url.startsWith(HW_HOME);

/** Which page an address shows, and its ?ref= or ?again= reference. */
export function courierRoute(url: string): { page: CourierPage; ref: string | null; again: string | null } | null {
  if (!isCourierUrl(url)) return null;
  const rest = url.slice(HW_HOME.length);
  const [path, query = ""] = rest.split("?");
  const params = new URLSearchParams(query);
  const p = path.replace(/\/+$/, "");
  const page: CourierPage = p === "book" ? "book" : p === "bookings" ? "bookings" : p === "booked" ? "booked" : "home";
  return { page, ref: params.get("ref"), again: params.get("again") };
}

export function courierTitle(url: string): string {
  const r = courierRoute(url);
  if (!r) return url;
  return r.page === "book" ? "Book a collection - Hopwell Couriers" : r.page === "bookings" ? "My bookings - Hopwell Couriers" : r.page === "booked" ? "Collection booked - Hopwell Couriers" : "Hopwell Couriers - Business collections";
}

/* ---------- the account's address book ---------- */

export interface BookAddress extends PostalAddress {
  /** What the address book calls it (and the data-sim name). */
  label: string;
}

export const COLLECT_FROM: BookAddress[] = [
  { label: "Reception", name: "Northfield Supplies, Reception", lines: ["Unit 2, Abbey Trade Park"], town: "Leicester", postcode: "LE4 5AA", contact: "Reception", phone: "01632 960 400" },
  { label: "Goods in", name: "Northfield Supplies, Goods in", lines: ["Unit 2, Abbey Trade Park", "Rear yard, gate B"], town: "Leicester", postcode: "LE4 5AA", contact: "Sarah Patel", phone: "01632 960 412" },
];

export const DELIVER_TO: BookAddress[] = [
  { label: "Brightwater Cups", name: "Brightwater Cups Ltd", lines: ["Unit 4, Riverside Trade Centre"], town: "Derby", postcode: "DE1 2QY", contact: "Goods in", phone: "01632 960 735" },
  { label: "Bright Cafe", name: "Bright Cafe", lines: ["22 High Street"], town: "Leicester", postcode: "LE1 5YN", contact: "The manager", phone: "01632 960 218" },
  { label: "Harlow Packaging", name: "Harlow Packaging Ltd", lines: ["Unit 9, Canal Business Park"], town: "Leicester", postcode: "LE4 0XA", contact: "Tom Hale", phone: "01632 960 552" },
  { label: "Kent Flour Mills", name: "Kent Flour Mills", lines: ["Mill Lane"], town: "Ashford", postcode: "TN24 8QH", contact: "Orders", phone: "01632 960 870" },
];

/** An address book entry from a label or a part of its name ("Goods in", "Brightwater"). */
export function findAddress(list: BookAddress[], text: string): BookAddress | undefined {
  const t = text.trim().toLowerCase();
  if (!t) return undefined;
  return list.find((a) => a.label.toLowerCase() === t) ?? list.find((a) => a.label.toLowerCase().includes(t) || a.name.toLowerCase().includes(t));
}

/** The address book entry a booked address came from (by name and postcode). */
export function labelOf(list: BookAddress[], a: PostalAddress): string | null {
  return list.find((x) => x.name === a.name && x.postcode === a.postcode)?.label ?? null;
}

export const strip = (a: BookAddress): PostalAddress => ({ name: a.name, lines: [...a.lines], town: a.town, postcode: a.postcode, ...(a.contact ? { contact: a.contact } : {}), ...(a.phone ? { phone: a.phone } : {}) });

export const oneLine = (a: PostalAddress) => [a.name, ...a.lines, a.town, a.postcode].join(", ");

/* ---------- parcels and services ---------- */

export const SIZES: { k: ParcelSize; label: string; guide: string; maxKg: number }[] = [
  { k: "small", label: "Small", guide: "Up to 45 x 35 x 20 cm", maxKg: 5 },
  { k: "medium", label: "Medium", guide: "Up to 60 x 50 x 40 cm", maxKg: 15 },
  { k: "large", label: "Large", guide: "Up to 100 x 60 x 60 cm", maxKg: 30 },
];
export const MAX_KG = 30;
export const MAX_PARCELS = 20;

export const SERVICES: { k: CourierService; label: string; detail: string }[] = [
  { k: "economy", label: "Economy", detail: "Delivered in 2 to 3 working days" },
  { k: "nextDay", label: "Next day", detail: "Delivered the next working day" },
  { k: "nextDayNoon", label: "Next day by 12 noon", detail: "Delivered by 12:00 the next working day" },
  { k: "sameDay", label: "Same day", detail: "Collected and delivered today. Book before 10:00" },
];
export const serviceLabel = (k: CourierService) => SERVICES.find((s) => s.k === k)?.label ?? k;
export const sizeLabel = (k: ParcelSize) => SIZES.find((s) => s.k === k)?.label ?? k;

/** Price per parcel, including VAT (£). */
export const RATES: Record<CourierService, Record<ParcelSize, number>> = {
  economy: { small: 6.6, medium: 8.4, large: 11.4 },
  nextDay: { small: 8.94, medium: 10.74, large: 13.74 },
  nextDayNoon: { small: 12.54, medium: 14.34, large: 17.34 },
  sameDay: { small: 29.94, medium: 34.74, large: 41.94 },
};

/** The price of a booking, including VAT, to the penny. */
export const priceFor = (service: CourierService, size: ParcelSize, parcels: number) => Math.round(RATES[service][size] * parcels * 100) / 100;
/** The VAT in a price that includes VAT at 20%. */
export const vatIn = (gross: number) => Math.round((gross / 6) * 100) / 100;
export const money = (n: number) => `£${n.toFixed(2)}`;

/** Same-day bookings close at 10:00. */
export const SAME_DAY_CUTOFF_HOUR = 10;

/* ---------- dates ---------- */

/** Days the carrier does not collect, besides weekends. */
export const BANK_HOLIDAYS = Object.keys(UK_BANK_HOLIDAYS);

const pad = (n: number) => String(n).padStart(2, "0");
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const isWorking = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6 && !BANK_HOLIDAYS.includes(isoDay(d));

/** The collection dates on offer: today if it is a working day (collections
 *  can be booked until 15:00), then working days, ten in all. */
export function collectionDates(now: number, count = 10): string[] {
  const d = new Date(now);
  const out: string[] = [];
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (isWorking(today) && d.getHours() < 15) out.push(isoDay(today));
  const x = new Date(today);
  while (out.length < count) {
    x.setDate(x.getDate() + 1);
    if (isWorking(x)) out.push(isoDay(x));
  }
  return out;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "Thu 3 Dec". */
export const shortDate = (iso: string) => {
  const d = fromIso(iso);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
/** "Thursday 3 December 2026". */
export const longDate = (iso: string) => {
  const d = fromIso(iso);
  return `${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
};
/** "03/12/2026". */
export const ukDate = (iso: string) => iso.split("-").reverse().join("/");

/* ---------- the booking form ---------- */

export interface CourierForm {
  collect: string | null;
  deliver: string | null;
  /** As typed. */
  parcels: string;
  weight: string;
  size: ParcelSize | null;
  service: CourierService | null;
  date: string | null;
  reference: string;
}

export type FormField = keyof CourierForm;
export interface FormError {
  field: FormField;
  message: string;
}

export const blankForm = (): CourierForm => ({ collect: null, deliver: null, parcels: "1", weight: "", size: null, service: null, date: null, reference: "" });

/** "Book again": the same booking, with the date left for the learner to choose. */
export function formFrom(b: CourierBooking): CourierForm {
  return {
    collect: labelOf(COLLECT_FROM, b.collect),
    deliver: labelOf(DELIVER_TO, b.deliver),
    parcels: String(b.parcels),
    weight: String(b.weightKg),
    size: b.size,
    service: b.service,
    date: null,
    reference: b.reference,
  };
}

const num = (t: string) => {
  const c = t.trim().replace(/\s*kg$/i, "");
  return /^\d+(\.\d+)?$/.test(c) ? Number(c) : NaN;
};

/** Every problem with the form, in the order the page shows its parts. */
export function validateForm(f: CourierForm, now: number): FormError[] {
  const out: FormError[] = [];
  const add = (field: FormField, message: string) => out.push({ field, message });
  if (!f.collect || !findAddress(COLLECT_FROM, f.collect)) add("collect", "Choose where we collect from.");
  if (!f.deliver || !findAddress(DELIVER_TO, f.deliver)) add("deliver", "Choose where the parcels are going.");
  const n = num(f.parcels);
  if (!Number.isInteger(n) || n < 1 || n > MAX_PARCELS) add("parcels", `Enter how many parcels, from 1 to ${MAX_PARCELS}.`);
  const kg = num(f.weight);
  if (!f.weight.trim() || !(kg > 0)) add("weight", "Enter the weight of each parcel in kg, for example 12.");
  else if (kg > MAX_KG) add("weight", `Each parcel can weigh up to ${MAX_KG} kg. Split heavier loads into more parcels.`);
  if (!f.size) add("size", "Choose a parcel size.");
  else {
    const s = SIZES.find((x) => x.k === f.size)!;
    if (kg > s.maxKg && kg <= MAX_KG) add("size", `A ${s.label.toLowerCase()} parcel can weigh up to ${s.maxKg} kg. Choose a bigger size, or check the weight.`);
  }
  if (!f.service) add("service", "Choose a service.");
  const dates = collectionDates(now);
  if (!f.date) add("date", "Choose a collection date.");
  else if (!dates.includes(f.date)) add("date", "Choose one of the collection dates shown.");
  if (f.service === "sameDay" && f.date) {
    const today = isoDay(new Date(now));
    if (f.date !== today) add("date", "Same day collections are for today only. Pick today, or choose another service.");
    else if (new Date(now).getHours() >= SAME_DAY_CUTOFF_HOUR) add("service", "Same day collections must be booked before 10:00. Choose another service.");
  }
  if (!f.reference.trim()) add("reference", "Enter your reference. It is printed on the label so the parcel can be matched when it arrives.");
  else if (f.reference.trim().length > 30) add("reference", "Your reference can be up to 30 characters.");
  return out;
}

/* ---------- reference and tracking ---------- */

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** The booking reference and tracking number for the nth booking on the
 *  account, never one already used. Deterministic, so tests repeat. */
export function newRefs(n: number, taken: string[]): { ref: string; tracking: string } {
  for (let k = n; ; k++) {
    let x = (k * 2654435761 + 97531) >>> 0;
    let ref = "HW-";
    for (let i = 0; i < 6; i++) {
      ref += ALPHA[x % ALPHA.length];
      x = Math.floor(x / ALPHA.length) ^ ((k + i) * 40503);
      x >>>= 0;
    }
    if (taken.includes(ref)) continue;
    const t = String(10_000_000 + ((k * 48271 + 7_734_421) % 89_999_999)).slice(0, 8);
    return { ref, tracking: `HWP ${t.slice(0, 4)} ${t.slice(4)}` };
  }
}

/** The booking the form makes (the form must be valid). */
export function bookingFrom(f: CourierForm, at: { now: number; ref: string; tracking: string; by: string }): CourierBooking {
  const collect = findAddress(COLLECT_FROM, f.collect ?? "")!;
  const deliver = findAddress(DELIVER_TO, f.deliver ?? "")!;
  const parcels = num(f.parcels);
  return {
    ref: at.ref,
    tracking: at.tracking,
    status: "booked",
    bookedAt: at.now,
    by: at.by,
    collect: strip(collect),
    deliver: strip(deliver),
    parcels,
    weightKg: num(f.weight),
    size: f.size!,
    service: f.service!,
    date: f.date!,
    reference: f.reference.trim(),
    price: priceFor(f.service!, f.size!, parcels),
  };
}

/* ---------- the emails Hopwell sends ---------- */

export function confirmationEmail(b: CourierBooking): { subject: string; body: string } {
  return {
    subject: `Booking confirmed: ${b.ref}`,
    body: [
      "Hello Jordan,",
      "",
      "Thank you for booking with Hopwell Couriers. Your collection is booked.",
      "",
      `Booking reference: ${b.ref}`,
      `Tracking number: ${b.tracking}`,
      "",
      `Collection: ${longDate(b.date)}, between 09:00 and 17:00`,
      `From: ${oneLine(b.collect)}`,
      `To: ${oneLine(b.deliver)}`,
      `Parcels: ${b.parcels} x ${b.weightKg} kg, ${sizeLabel(b.size).toLowerCase()}`,
      `Service: ${serviceLabel(b.service)}`,
      `Your reference: ${b.reference}`,
      `Price: ${money(b.price)} including VAT of ${money(vatIn(b.price))}`,
      "",
      "Please have the parcels packed and labelled when the driver arrives. To change the date, cancel this booking in My bookings and book again.",
      "",
      "Hopwell Couriers",
      "This email was sent automatically. Please do not reply to it.",
    ].join("\n"),
  };
}

export function cancellationEmail(b: CourierBooking): { subject: string; body: string } {
  return {
    subject: `Booking cancelled: ${b.ref}`,
    body: [
      "Hello Jordan,",
      "",
      `Your collection ${b.ref} on ${longDate(b.date)} has been cancelled. The driver will not call.`,
      "",
      `From: ${oneLine(b.collect)}`,
      `To: ${oneLine(b.deliver)}`,
      `Your reference: ${b.reference}`,
      "",
      `You have not been charged. The tracking number ${b.tracking} will no longer work.`,
      "",
      "Hopwell Couriers",
      "This email was sent automatically. Please do not reply to it.",
    ].join("\n"),
  };
}
