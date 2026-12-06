import { describe, expect, it } from "vitest";
import { TRAIL_MAX, backStep, isBrowsePage, nextTrail, tidy } from "./backStepRules";

describe("isBrowsePage", () => {
  it.each(["/", "/corporate", "/corporate/security", "/schools", "/cyberheroes", "/pro", "/privacy", "/corporate/"])(
    "%s shows the button",
    (p) => expect(isBrowsePage(p)).toBe(true),
  );

  it.each([
    "/lesson/3", "/cyberhq", "/admin", "/schools/classes", "/schools/login", "/login", "/signup",
    "/password", "/pro/module01", "/pro/course", "/ai-cleared/m/2", "/desk-ready/m4", "/explorers",
    "/corporate/buy/thanks", "/organisations", "/dashboard",
  ])("%s does not", (p) => expect(isBrowsePage(p)).toBe(false));
});

describe("tidy", () => {
  it("drops a trailing slash, a query and a hash, and keeps the homepage", () => {
    expect(tidy("/corporate/")).toBe("/corporate");
    expect(tidy("/corporate?ref=x#top")).toBe("/corporate");
    expect(tidy("/")).toBe("/");
  });
});

describe("nextTrail", () => {
  it("adds a new page", () => expect(nextTrail(["/"], "/corporate")).toEqual(["/", "/corporate"]));
  it("ignores the same page again", () => expect(nextTrail(["/", "/corporate"], "/corporate")).toEqual(["/", "/corporate"]));
  it("pops on a step back", () => expect(nextTrail(["/", "/corporate", "/corporate/security"], "/corporate")).toEqual(["/", "/corporate"]));
  it("never grows past the cap", () => {
    const long = Array.from({ length: TRAIL_MAX }, (_, i) => `/p${i}`);
    const next = nextTrail(long, "/new");
    expect(next).toHaveLength(TRAIL_MAX);
    expect(next.at(-1)).toBe("/new");
  });
});

describe("backStep", () => {
  it("goes back to the page before, by name", () => {
    expect(backStep("/corporate", ["/", "/corporate"])).toEqual({ href: "/", label: "Back to home", history: true });
    expect(backStep("/corporate/security", ["/corporate", "/corporate/security"])).toEqual({
      href: "/corporate", label: "Back to Corporate", history: true,
    });
  });

  it("names a page that is not on the list plainly", () => {
    expect(backStep("/cyberheroes", ["/cyberheroes/login", "/cyberheroes"])?.label).toBe("Back to previous page");
  });

  it("falls back to the parent for somebody who landed straight on the page", () => {
    expect(backStep("/cyberheroes", ["/cyberheroes"])).toEqual({ href: "/", label: "Back to home", history: false });
    expect(backStep("/corporate/uk-gdpr", [])).toEqual({ href: "/corporate", label: "Back to Corporate", history: false });
  });

  it("shows nothing on the homepage with nowhere earlier to go", () => {
    expect(backStep("/", ["/"])).toBeNull();
  });

  it("offers the way back on the homepage after browsing", () => {
    expect(backStep("/", ["/schools", "/"])).toEqual({ href: "/schools", label: "Back to Schools", history: true });
  });

  it("shows nothing off the public pages", () => {
    expect(backStep("/lesson/2", ["/", "/lesson/2"])).toBeNull();
  });
});
