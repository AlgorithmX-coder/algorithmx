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

type Win = { plausible?: unknown; sessionStorage: Storage };
const g = globalThis as unknown as { window?: Win };

describe("plausible goals", () => {
  const savedDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
    g.window = { sessionStorage: fakeStorage() };
  });

  afterEach(() => {
    delete g.window;
    if (savedDomain === undefined) delete process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
    else process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN = savedDomain;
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
    expect(fn).toHaveBeenNthCalledWith(2, "School Enquiry");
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
});
