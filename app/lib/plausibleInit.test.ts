import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  plausibleMode,
  plausibleNavigation,
  resetPlausibleForTests,
  startPlausible,
  transformRequest,
} from "./plausibleInit";

type Stub = ((...args: unknown[]) => void) & { q?: unknown[][]; o?: { transformRequest?: (p: object) => object } };
type Win = { plausible?: Stub; location: { href: string; host: string } };
const g = globalThis as unknown as { window?: Win };

const PAGE = "https://algorithmx.io/ai-cleared/join/team-3f9a8b7c6d5e4f3a2b1c?confirm=1";

describe("plausibleMode", () => {
  it("prefers the per-site script, then the domain", () => {
    expect(plausibleMode("pa-abc_1", "algorithmx.io")).toBe("script-id");
    expect(plausibleMode("not-an-id", "algorithmx.io")).toBe("domain");
    expect(plausibleMode(undefined, "algorithmx.io")).toBe("domain");
    expect(plausibleMode(undefined, undefined)).toBeNull();
  });
});

describe("transformRequest", () => {
  it("groups the address and our own referrer", () => {
    const out = transformRequest(
      { n: "pageview", u: PAGE, r: "https://algorithmx.io/c/ABCD-EFG", d: "algorithmx.io" },
      "algorithmx.io",
    );
    expect(out).toEqual({
      n: "pageview",
      u: "https://algorithmx.io/ai-cleared/join/invite",
      r: "https://algorithmx.io/c/code",
      d: "algorithmx.io",
    });
  });

  it("leaves another site's referrer and a missing one as they are", () => {
    expect(transformRequest({ u: "https://algorithmx.io/", r: "https://duckduckgo.com/" })).toEqual({
      u: "https://algorithmx.io/",
      r: "https://duckduckgo.com/",
    });
    expect(transformRequest({ u: "https://algorithmx.io/", r: null })).toEqual({
      u: "https://algorithmx.io/",
      r: null,
    });
  });
});

describe("staff pages", () => {
  const SITE = "https://algorithmx.io";
  const STAFF = ["/admin", "/admin/", "/admin/schools/some-school?tab=1", "/admin-login", "/admin-login?from=x"];

  beforeEach(() => {
    resetPlausibleForTests();
    g.window = { location: { href: `${SITE}/admin`, host: "algorithmx.io" } };
  });
  afterEach(() => {
    delete g.window;
    resetPlausibleForTests();
  });

  it("transformRequest drops every event on them and keeps the rest", () => {
    for (const p of STAFF) {
      expect(transformRequest({ n: "pageview", u: SITE + p }), p).toBeNull();
      expect(transformRequest({ n: "Form: Submission", u: SITE + p }), p).toBeNull();
    }
    for (const p of ["/", "/administration", "/ai-cleared/admin", "/schools"]) {
      expect(transformRequest({ u: SITE + p }), p).toEqual({ u: SITE + p });
    }
  });

  it("the older script sends no page view for them, in or out", () => {
    startPlausible("domain");
    expect(g.window!.plausible!.q).toBeUndefined();
    plausibleNavigation("/", "push");
    plausibleNavigation("/admin/schools", "push");
    plausibleNavigation("/admin-login", "push");
    plausibleNavigation("/", "traverse");
    expect(g.window!.plausible!.q).toEqual([
      ["pageview", { u: `${SITE}/` }],
      ["pageview", { u: `${SITE}/` }],
    ]);
  });
});

describe("startPlausible", () => {
  beforeEach(() => {
    resetPlausibleForTests();
    g.window = { location: { href: PAGE, host: "algorithmx.io" } };
  });
  afterEach(() => {
    delete g.window;
    resetPlausibleForTests();
  });

  it("passes transformRequest to init for the per-site script", () => {
    startPlausible("script-id");
    const options = g.window!.plausible!.o!;
    expect(typeof options.transformRequest).toBe("function");
    expect(options.transformRequest!({ u: PAGE })).toEqual({ u: "https://algorithmx.io/ai-cleared/join/invite" });
    // The per-site script records navigations itself.
    plausibleNavigation("/c/ABCD-EFG", "push");
    expect(g.window!.plausible!.q).toBeUndefined();
  });

  it("sends grouped page views itself for the older script", () => {
    startPlausible("domain");
    plausibleNavigation("/c/ABCD-EFG?x=1", "push");
    plausibleNavigation("/lesson/3", "replace");
    plausibleNavigation("/schools/join/abc", "traverse");
    expect(g.window!.plausible!.q).toEqual([
      ["pageview", { u: "https://algorithmx.io/ai-cleared/join/invite" }],
      ["pageview", { u: "https://algorithmx.io/c/code" }],
      ["pageview", { u: "https://algorithmx.io/schools/join/invite" }],
    ]);
  });

  it("does nothing when Plausible is not configured", () => {
    startPlausible(null);
    plausibleNavigation("/c/ABCD-EFG", "push");
    expect(g.window!.plausible).toBeUndefined();
  });
});
