import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackGoal, trackOnce } from "./plausible";

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: () => null,
    length: 0,
  } as unknown as Storage;
}

type Win = { plausible?: unknown; sessionStorage: Storage; location?: { href: string } };
const g = globalThis as unknown as { window?: Win };

describe("plausible goals", () => {
  const savedDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const savedId = process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
    delete process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID;
    g.window = { sessionStorage: fakeStorage() };
  });

  afterEach(() => {
    delete g.window;
    if (savedDomain === undefined) delete process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
    else process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN = savedDomain;
    if (savedId === undefined) delete process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID;
    else process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID = savedId;
  });

  it("does nothing on the server", () => {
    delete g.window;
    expect(() => trackGoal("Sign Up")).not.toThrow();
    expect(() => trackOnce("k", "Purchase")).not.toThrow();
  });

  it("does nothing and stores nothing when Plausible is not configured", () => {
    trackGoal("Sign Up");
    trackOnce("purchase:x", "Purchase");
    expect(g.window!.plausible).toBeUndefined();
    expect(g.window!.sessionStorage.getItem("plausible:purchase:x")).toBeNull();
  });

  it("calls window.plausible with name, props and revenue", () => {
    const fn = vi.fn();
    g.window!.plausible = fn;
    trackGoal("Purchase", { props: { course: "cyber-heroes" }, revenue: { currency: "GBP", amount: 99 } });
    trackGoal("School Enquiry");
    expect(fn).toHaveBeenNthCalledWith(1, "Purchase", { props: { course: "cyber-heroes" }, revenue: { currency: "GBP", amount: 99 } });
    expect(fn).toHaveBeenNthCalledWith(2, "School Enquiry", {});
  });

  it("sends the page address grouped by route with every goal", () => {
    const fn = vi.fn();
    g.window!.plausible = fn;
    g.window!.location = { href: "https://algorithmx.io/schools/join/k9m8n7b6v5c4x3z2?confirm=1&utm_source=mail" };
    trackGoal("Sign Up", { props: { course: "ai-cleared" } });
    expect(fn).toHaveBeenCalledWith("Sign Up", {
      props: { course: "ai-cleared" },
      url: "https://algorithmx.io/schools/join/invite?utm_source=mail",
    });
  });

  it("sends nothing and stores nothing from the staff console", () => {
    const fn = vi.fn();
    g.window!.plausible = fn;
    g.window!.location = { href: "https://algorithmx.io/admin/schools" };
    trackGoal("Sign Up");
    trackOnce("k", "Purchase");
    expect(fn).not.toHaveBeenCalled();
    expect(g.window!.sessionStorage.getItem("plausible:k")).toBeNull();
    g.window!.location = { href: "https://algorithmx.io/" };
    trackGoal("Sign Up");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("never throws when Plausible itself throws", () => {
    g.window!.plausible = () => {
      throw new Error("boom");
    };
    expect(() => trackGoal("Sign Up")).not.toThrow();
    expect(() => trackOnce("k", "Sign Up")).not.toThrow();
  });

  it("trackOnce fires once per key, then stores the key", () => {
    const fn = vi.fn();
    g.window!.plausible = fn;
    trackOnce("purchase:cyber-heroes", "Purchase");
    trackOnce("purchase:cyber-heroes", "Purchase");
    trackOnce("purchase:cyber-pro", "Purchase");
    expect(fn).toHaveBeenCalledTimes(2);
    expect(g.window!.sessionStorage.getItem("plausible:purchase:cyber-heroes")).toBe("1");
  });

  it("trackOnce still fires when storage is blocked", () => {
    const fn = vi.fn();
    g.window!.plausible = fn;
    g.window!.sessionStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    expect(() => trackOnce("k", "Purchase")).not.toThrow();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("queues goals sent before the script loads when the domain is set", () => {
    process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN = "example.test";
    trackGoal("Purchase", { props: { course: "cyber-heroes" } });
    const stub = g.window!.plausible as { q?: unknown[][] };
    expect(typeof stub).toBe("function");
    expect(stub.q).toEqual([["Purchase", { props: { course: "cyber-heroes" } }]]);
  });

  it("queues goals when only the per-site script id is set", () => {
    process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID = "pa-test";
    trackGoal("School Enquiry");
    const stub = g.window!.plausible as { q?: unknown[][] };
    expect(stub.q).toEqual([["School Enquiry", {}]]);
  });
});
