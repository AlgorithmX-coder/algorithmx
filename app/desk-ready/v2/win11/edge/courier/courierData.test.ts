import { describe, expect, it } from "vitest";
import { kit, NOW } from "../../../modules/xlTestKit";
import {
  HW_BOOK,
  HW_BOOKED,
  HW_BOOKINGS,
  HW_HOME,
  blankForm,
  bookingFrom,
  collectionDates,
  confirmationEmail,
  courierRoute,
  courierTitle,
  findAddress,
  COLLECT_FROM,
  DELIVER_TO,
  formFrom,
  newRefs,
  priceFor,
  shortDate,
  validateForm,
  vatIn,
  type CourierForm,
} from "./courierData";
import { COURIER_ACTIONS } from "./coPerform";
import { EDGE_ACTIONS } from "../perform";

/* NOW is Monday 30 November 2026, 10:00. */
const good: CourierForm = { collect: "Goods in", deliver: "Brightwater Cups", parcels: "2", weight: "12", size: "medium", service: "nextDay", date: "2026-12-03", reference: "RMA 5561" };

describe("Hopwell's pages", () => {
  it("routes each address to its page", () => {
    expect(courierRoute(HW_HOME)?.page).toBe("home");
    expect(courierRoute(HW_BOOK)?.page).toBe("book");
    expect(courierRoute(`${HW_BOOK}?again=HW-ABC123`)).toEqual({ page: "book", ref: null, again: "HW-ABC123" });
    expect(courierRoute(HW_BOOKINGS)?.page).toBe("bookings");
    expect(courierRoute(`${HW_BOOKED}?ref=HW-ABC123`)).toEqual({ page: "booked", ref: "HW-ABC123", again: null });
    expect(courierRoute("https://hr.northfieldsupplies.example/")).toBeNull();
    expect(courierTitle(HW_BOOKINGS)).toBe("My bookings - Hopwell Couriers");
  });
});

describe("collection dates", () => {
  it("offers today before 15:00, then working days only", () => {
    const d = collectionDates(NOW);
    expect(d).toHaveLength(10);
    expect(d.slice(0, 6)).toEqual(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-07"]);
    expect(collectionDates(new Date(2026, 10, 30, 15, 30).getTime())[0]).toBe("2026-12-01");
  });
  it("skips Christmas, Boxing Day and New Year's Day", () => {
    const d = collectionDates(new Date(2026, 11, 23, 9, 0).getTime());
    expect(d.slice(0, 4)).toEqual(["2026-12-23", "2026-12-24", "2026-12-29", "2026-12-30"]);
    expect(d).not.toContain("2027-01-01");
  });
  it("shows a date the short way", () => {
    expect(shortDate("2026-12-03")).toBe("Thu 3 Dec");
  });
});

describe("the booking form", () => {
  it("accepts a complete, sensible booking", () => {
    expect(validateForm(good, NOW)).toEqual([]);
  });
  it("names every missing part on a blank form", () => {
    const fields = validateForm(blankForm(), NOW).map((e) => e.field);
    expect(fields).toEqual(["collect", "deliver", "weight", "size", "service", "date", "reference"]);
  });
  it("refuses a parcel too heavy for its size, and anything over 30 kg", () => {
    expect(validateForm({ ...good, size: "small" }, NOW)[0].message).toMatch(/small parcel can weigh up to 5 kg/);
    expect(validateForm({ ...good, weight: "31" }, NOW)[0].message).toMatch(/up to 30 kg/);
    expect(validateForm({ ...good, weight: "12 kg" }, NOW)).toEqual([]);
  });
  it("refuses a date not on offer, and same day except today before 10:00", () => {
    expect(validateForm({ ...good, date: "2026-12-05" }, NOW)[0].field).toBe("date");
    expect(validateForm({ ...good, service: "sameDay" }, NOW)[0].message).toMatch(/today only/);
    expect(validateForm({ ...good, service: "sameDay", date: "2026-11-30" }, NOW)[0].message).toMatch(/before 10:00/);
    expect(validateForm({ ...good, service: "sameDay", date: "2026-11-30" }, new Date(2026, 10, 30, 9, 15).getTime())).toEqual([]);
  });
  it("refuses a parcel count out of range", () => {
    expect(validateForm({ ...good, parcels: "0" }, NOW)[0].field).toBe("parcels");
    expect(validateForm({ ...good, parcels: "1.5" }, NOW)[0].field).toBe("parcels");
  });
});

describe("prices, references and the booking", () => {
  it("prices to the penny, VAT included", () => {
    expect(priceFor("nextDay", "medium", 2)).toBe(21.48);
    expect(priceFor("economy", "small", 3)).toBe(19.8);
    expect(vatIn(21.48)).toBe(3.58);
  });
  it("gives a new reference and tracking number every time", () => {
    const a = newRefs(1, []);
    expect(a.ref).toMatch(/^HW-[A-Z2-9]{6}$/);
    expect(a.tracking).toMatch(/^HWP \d{4} \d{4}$/);
    expect(newRefs(1, [])).toEqual(a);
    expect(newRefs(1, [a.ref]).ref).not.toBe(a.ref);
    const many = new Set(Array.from({ length: 50 }, (_, i) => newRefs(i + 1, []).ref));
    expect(many.size).toBe(50);
  });
  it("finds address book entries by label or name", () => {
    expect(findAddress(COLLECT_FROM, "goods in")?.postcode).toBe("LE4 5AA");
    expect(findAddress(DELIVER_TO, "Brightwater")?.postcode).toBe("DE1 2QY");
    expect(findAddress(DELIVER_TO, "Bright Cafe")?.town).toBe("Leicester");
  });
  it("Book again fills the form from the booking, with no date", () => {
    const b = bookingFrom(good, { now: NOW, ref: "HW-ABC123", tracking: "HWP 1234 5678", by: "Jordan Miles" });
    expect(b.price).toBe(21.48);
    expect(formFrom(b)).toEqual({ ...good, date: null });
    const m = confirmationEmail(b);
    expect(m.subject).toBe("Booking confirmed: HW-ABC123");
    expect(m.body).toContain("Tracking number: HWP 1234 5678");
    expect(m.body).toContain("Thursday 3 December 2026");
    expect(m.body.includes(String.fromCharCode(8212))).toBe(false);
  });
});

describe("the site in Edge", () => {
  const fill = (k: ReturnType<typeof kit>, id: string, f: CourierForm) => {
    for (const [key, v] of Object.entries(f)) k.ctl.edge.courier.setField(id, key as keyof CourierForm, v as never);
  };
  it("UAT 24 Dec: filling in a field the page complained about says so, with what is still missing", () => {
    const k = kit();
    const id = k.ctl.edge.open(HW_BOOK);
    k.ctl.edge.courier.submit(id);
    k.ctl.edge.courier.setField(id, "collect", good.collect);
    expect(k.log.filter((e) => e.type === "courierFormFixed").pop()).toMatchObject({ left: "Choose where the parcels are going." });
    expect(k.ctl.edge.courier.view(id)?.errors.some((e) => e.field === "collect")).toBe(false);
    /* a field with nothing to fix says nothing */
    const n = k.log.length;
    k.ctl.edge.courier.setField(id, "collect", good.collect);
    expect(k.log.length).toBe(n);
    fill(k, id, good);
    expect(k.log.filter((e) => e.type === "courierFormFixed").pop()).toMatchObject({ left: null });
  });
  it("books, emails the confirmation, cancels and books again", () => {
    const k = kit();
    const id = k.ctl.edge.open(HW_BOOK);
    k.ctl.edge.courier.submit(id);
    expect(k.log.find((e) => e.type === "courierFormError")?.message).toMatch(/collect from/);
    expect(k.get().web.bookings).toHaveLength(0);

    fill(k, id, good);
    const ref = k.ctl.edge.courier.submit(id)!;
    const b = k.get().web.bookings[0];
    expect(b).toMatchObject({ ref, status: "booked", date: "2026-12-03", parcels: 2, weightKg: 12, reference: "RMA 5561", by: "Jordan Miles" });
    expect(b.collect.name).toBe("Northfield Supplies, Goods in");
    expect(k.log.find((e) => e.type === "courierBooked")).toMatchObject({ ref, tracking: b.tracking });
    expect(courierRoute(k.ctl.edge.urlOf(k.ctl.edge.tabOf(k.ctl.edge.edOf(id)!)))).toMatchObject({ page: "booked", ref });
    expect(k.get().mail.pending.map((p) => p.message.subject)).toContain(`Booking confirmed: ${ref}`);

    /* the form starts afresh next time */
    k.ctl.edge.navigate(id, HW_BOOK);
    expect(k.ctl.edge.courier.view(id)?.form).toEqual(blankForm());

    k.ctl.edge.navigate(id, HW_BOOKINGS);
    k.ctl.edge.courier.askCancel(id, ref);
    expect(k.ctl.edge.courier.view(id)?.confirm).toBe(ref);
    k.ctl.edge.courier.cancel(id);
    expect(k.get().web.bookings[0].status).toBe("cancelled");
    expect(k.log.some((e) => e.type === "courierCancelled" && e.ref === ref)).toBe(true);
    expect(k.get().mail.pending.map((p) => p.message.subject)).toContain(`Booking cancelled: ${ref}`);

    k.ctl.edge.courier.again(id, ref);
    expect(k.ctl.edge.courier.view(id)?.form).toEqual({ ...good, date: null });
    k.ctl.edge.courier.setField(id, "date", "2026-12-04");
    const ref2 = k.ctl.edge.courier.submit(id)!;
    expect(ref2).not.toBe(ref);
    expect(k.get().web.bookings.map((x) => `${x.ref}:${x.status}:${x.date}`)).toEqual([`${ref}:cancelled:2026-12-03`, `${ref2}:booked:2026-12-04`]);
  });

  it("the emails arrive in the Inbox a moment later", () => {
    const k = kit();
    const id = k.ctl.edge.open(HW_BOOK);
    fill(k, id, good);
    const ref = k.ctl.edge.courier.submit(id)!;
    const due = k.get().mail.pending.find((p) => p.message.id === `hw-ok-${ref}`)!;
    expect(due.dueAt).toBeGreaterThan(NOW);
    expect(due.message.from.address).toBe("bookings@hopwellcouriers.example");
  });

  it("Do it for me knows the courier actions", () => {
    for (const a of COURIER_ACTIONS) expect(EDGE_ACTIONS.has(a)).toBe(true);
  });
});
