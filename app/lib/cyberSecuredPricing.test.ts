import { describe, expect, it } from "vitest";
import {
  SECURED_SEAT_MAX,
  SECURED_SEAT_MIN,
  SECURED_SEAT_PENCE,
  clampSeats,
  gbp,
  purchaseFromMetadata,
  securedQuote,
  seatsAfterTopUp,
  validateSecuredSeats,
} from "./cyberSecuredPricing";

/* Cyber Secured, owner 2026-12-28: £69 a seat a year, however many seats
   the order holds, VAT on top. Pinned here because a rep quotes it out loud. */

describe("one price per seat", () => {
  it("is £69", () => {
    expect(SECURED_SEAT_PENCE).toBe(6900);
    expect(gbp(SECURED_SEAT_PENCE)).toBe("£69");
  });

  it("charges every order at that price, small or large", () => {
    expect(securedQuote(10, "none", 0)).toMatchObject({ ratePence: 6900, exVatPence: 69_000 }); // £690
    expect(securedQuote(49, "none", 0)).toMatchObject({ ratePence: 6900, exVatPence: 338_100 }); // £3,381
    expect(securedQuote(50, "none", 0)).toMatchObject({ ratePence: 6900, exVatPence: 345_000 }); // £3,450
    expect(securedQuote(120, "none", 0).exVatPence).toBe(828_000); // £8,280
    expect(securedQuote(SECURED_SEAT_MAX, "none", 0).exVatPence).toBe(SECURED_SEAT_MAX * 6900);
  });

  it("more seats always cost more: there is no step down anywhere", () => {
    for (let n = SECURED_SEAT_MIN + 1; n <= SECURED_SEAT_MAX; n++) {
      expect(securedQuote(n, "none", 0).exVatPence - securedQuote(n - 1, "none", 0).exVatPence, `${n - 1} -> ${n}`).toBe(6900);
    }
  });
});

describe("VAT, ex and inc, in each mode", () => {
  it("fixed: 20% on top", () => {
    expect(securedQuote(49, "fixed", 20)).toMatchObject({ ratePence: 6900, exVatPence: 338_100, vatPence: 67_620, incVatPence: 405_720 });
    expect(securedQuote(50, "fixed", 20)).toMatchObject({ ratePence: 6900, exVatPence: 345_000, vatPence: 69_000, incVatPence: 414_000 });
  });

  it("automatic: the ex VAT total is known, the VAT is not until checkout", () => {
    const q = securedQuote(49, "automatic", 0);
    expect(q.exVatPence).toBe(338_100);
    expect(q.vatPence).toBeNull();
    expect(q.incVatPence).toBeNull();
  });

  it("none: inc and ex are the same", () => {
    expect(securedQuote(49, "none", 0)).toMatchObject({ exVatPence: 338_100, vatPence: 0, incVatPence: 338_100 });
  });

  it("rounds VAT once on the total, as Stripe does", () => {
    /* 11 x £69 = £759.00, VAT £151.80: no rounding drift either way. */
    expect(securedQuote(11, "fixed", 20)).toMatchObject({ exVatPence: 75_900, vatPence: 15_180, incVatPence: 91_080 });
  });
});

describe("what can be bought", () => {
  it("any whole number from 10 to 249", () => {
    expect(validateSecuredSeats(10)).toBeNull();
    expect(validateSecuredSeats(49)).toBeNull();
    expect(validateSecuredSeats(50)).toBeNull();
    expect(validateSecuredSeats(249)).toBeNull();
    expect(validateSecuredSeats(9)).toMatch(/smallest order is 10/);
    expect(validateSecuredSeats(250)).toMatch(/quote/);
    expect(validateSecuredSeats(20.5)).toMatch(/whole number/);
  });

  it("clamps a typed or linked count into range", () => {
    expect(clampSeats(49)).toBe(49);
    expect(clampSeats(3)).toBe(10);
    expect(clampSeats(900)).toBe(249);
    expect(clampSeats(Number.NaN)).toBe(10);
    expect(clampSeats(49.6)).toBe(50);
  });
});

describe("top-up maths", () => {
  it("a repeat purchase adds to the licence", () => {
    expect(seatsAfterTopUp(60, 10)).toBe(70);
    expect(seatsAfterTopUp(0, 25)).toBe(25);
  });

  it("prices a top-up on what is bought now, not on the total held after", () => {
    /* A firm on 60 seats buying 10 more pays for the 10, at the one price. */
    expect(securedQuote(10, "none", 0)).toMatchObject({ exVatPence: 69_000 });
  });

  it("a Cyber Secured session adds its seat count, as one CYBER_SECURED row", () => {
    expect(purchaseFromMetadata({ product: "corporate-seats", course: "cyber-secured", seats: "49" })).toEqual({
      people: 49,
      rows: [{ course: "CYBER_SECURED", seats: 49, sessionSuffix: "" }],
      legacy: false,
    });
  });

  it("an old Cleared + Fluent session counts its people once, the larger line", () => {
    expect(purchaseFromMetadata({ course: "ai-cleared", seats: "40", fluentSeats: "20" })).toEqual({
      people: 40,
      rows: [
        { course: "AI_CLEARED", seats: 40, sessionSuffix: "" },
        { course: "AI_FLUENT", seats: 20, sessionSuffix: ":fluent" },
      ],
      legacy: true,
    });
    expect(purchaseFromMetadata({ course: "ai-cleared", seats: "10", fluentSeats: "30" }).people).toBe(30);
  });

  it("an old single-course session adds that line", () => {
    expect(purchaseFromMetadata({ course: "ai-cleared", seats: "20", fluentSeats: "0" })).toMatchObject({ people: 20, rows: [{ course: "AI_CLEARED", seats: 20 }] });
    expect(purchaseFromMetadata({ course: "ai-fluent", seats: "10" })).toMatchObject({ people: 10, rows: [{ course: "AI_FLUENT", seats: 10 }] });
  });

  it("garbage in the metadata adds nothing", () => {
    expect(purchaseFromMetadata({ course: "cyber-secured", seats: "lots" }).people).toBe(0);
    expect(purchaseFromMetadata({ course: "cyber-secured", seats: "-5" }).people).toBe(0);
  });
});

describe("gbp", () => {
  it("prints whole pounds without pence and pence when there are any", () => {
    expect(gbp(425_000)).toBe("£4,250");
    expect(gbp(582_120)).toBe("£5,821.20");
  });
});
