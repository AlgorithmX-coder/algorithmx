import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { matchesKind, parseKindFilter } from "./kindFilter";
import SchoolsTable from "./SchoolsTable";
import type { SchoolRow } from "@/app/lib/schoolOps";

describe("the type filter", () => {
  it("All types keeps both kinds", () => {
    expect(matchesKind("SCHOOL", "all")).toBe(true);
    expect(matchesKind("ORGANISATION", "all")).toBe(true);
  });
  it("Schools keeps only schools", () => {
    expect(matchesKind("SCHOOL", "schools")).toBe(true);
    expect(matchesKind("ORGANISATION", "schools")).toBe(false);
  });
  it("Other groups keeps only the other learning groups", () => {
    expect(matchesKind("ORGANISATION", "groups")).toBe(true);
    expect(matchesKind("SCHOOL", "groups")).toBe(false);
  });
  it("reads ?type= leniently", () => {
    expect(parseKindFilter("groups")).toBe("groups");
    expect(parseKindFilter("schools")).toBe("schools");
    expect(parseKindFilter(["groups", "schools"])).toBe("groups");
    expect(parseKindFilter("organisations")).toBe("all");
    expect(parseKindFilter(undefined)).toBe("all");
  });
});

const row = (over: Partial<SchoolRow>): SchoolRow => ({
  id: "o1",
  slug: "oakwood",
  name: "Oakwood Primary",
  kind: "SCHOOL",
  sector: "Primary school",
  contactName: null,
  seatsPurchased: 30,
  pupilsUsed: 0,
  classes: 0,
  lastActivity: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  trialExpiresAt: null,
  revokedAt: null,
  paidVia: "manual",
  paidAt: null,
  stripeCustomerId: null,
  ...over,
});

const ROWS = [
  row({}),
  row({ id: "o2", slug: "northfield-scouts", name: "Northfield Scouts", kind: "ORGANISATION", sector: "Scout group" }),
  row({ id: "o3", slug: "riverside", name: "Riverside Academy" }),
];

describe("the one Schools list", () => {
  it("shows both kinds, each marked, with a count on every type", () => {
    const html = renderToStaticMarkup(<SchoolsTable rows={ROWS} />);
    expect(html).toContain("Oakwood Primary");
    expect(html).toContain("Northfield Scouts");
    expect(html).toMatch(/All types <span class="ad-pill-n">3<\/span>/);
    expect(html).toMatch(/Schools <span class="ad-pill-n">2<\/span>/);
    expect(html).toMatch(/Other groups <span class="ad-pill-n">1<\/span>/);
    expect(html).toContain('<span class="ad-kind" data-kind="ORGANISATION">Group</span>');
    expect(html).toContain('<span class="ad-kind" data-kind="SCHOOL">School</span>');
    /* A group's page is under /admin/schools like a school's. */
    expect(html).toContain('href="/admin/schools/northfield-scouts"');
  });
  it("opens on the groups when asked to, which is where the old organisations address lands", () => {
    const html = renderToStaticMarkup(<SchoolsTable rows={ROWS} initialKind="groups" />);
    expect(html).toContain("Northfield Scouts");
    expect(html).not.toContain("Oakwood Primary");
    expect(html).not.toContain("Riverside Academy");
    expect(html).toMatch(/data-kind-filter="groups" aria-pressed="true"/);
  });
});
