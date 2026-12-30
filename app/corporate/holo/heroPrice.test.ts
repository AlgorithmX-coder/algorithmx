import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SECURED_SEAT_PENCE, gbp } from "@/app/lib/cyberSecuredPricing";
import { AXC } from "./content";
import OfficeHero from "./OfficeHero";

/* The practice window beside the copy loads next/font, which only runs in a Next build. */
vi.mock("./HeroPortal", () => ({ default: () => null }));

/* The seat price sits in the /corporate hero (owner 2026-12-30) and always
 * matches the pricing band and the price a seat is charged at. */
describe("corporate hero price", () => {
  const html = renderToStaticMarkup(createElement(OfficeHero, { checkoutLive: false }));
  const block = html.match(/<a class="hprice"[\s\S]*?<\/a>/)?.[0] ?? "";

  it("shows the price in the hero, linked to the pricing band", () => {
    expect(block).toContain("£69");
    expect(block).toContain("per person, per year");
    expect(block).toContain("one seat · all three courses");
    expect(block).toContain(`href="#${AXC.pricing.id}"`);
    expect(block).toContain('aria-label="£69 per person, per year. See pricing"');
  });

  it("is the same price and unit as the pricing band, and the price charged", () => {
    for (const pack of AXC.pricing.packs) expect(AXC.hero.price.amount).toBe(pack.price);
    expect(AXC.hero.price.unit).toBe(AXC.pricing.unit);
    expect(AXC.hero.price.amount).toBe(gbp(SECURED_SEAT_PENCE));
  });
});
