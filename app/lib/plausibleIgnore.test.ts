import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackGoal, trackOnce } from "./plausible";
import { ignoreThisBrowser, isCountingIgnored } from "./plausibleIgnore";
import { transformRequest } from "./plausibleInit";

const store = (initial: Record<string, string> = {}) => {
  const m = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((k: string) => m.get(k) ?? null),
    setItem: vi.fn((k: string, v: string) => void m.set(k, v)),
  };
};
type Store = ReturnType<typeof store>;
type Win = { localStorage: Store; sessionStorage: Store; plausible?: unknown; location: { href: string } };
const g = globalThis as unknown as { window?: Win };

describe("skipping staff browsers", () => {
  let win: Win;
  let sent: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sent = vi.fn();
    win = {
      localStorage: store(),
      sessionStorage: store(),
      plausible: sent,
      location: { href: "https://algorithmx.io/schools" },
    };
    g.window = win;
  });
  afterEach(() => {
    delete g.window;
  });

  it("sets Plausible's flag once", () => {
    expect(isCountingIgnored()).toBe(false);
    ignoreThisBrowser();
    ignoreThisBrowser();
    expect(win.localStorage.setItem.mock.calls).toEqual([["plausible_ignore", "true"]]);
    expect(isCountingIgnored()).toBe(true);
  });

  it("survives blocked storage, and goals still go", () => {
    Object.defineProperty(win, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    });
    expect(() => ignoreThisBrowser()).not.toThrow();
    expect(isCountingIgnored()).toBe(false);
    trackGoal("Sign Up");
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("does nothing on the server", () => {
    delete g.window;
    expect(() => ignoreThisBrowser()).not.toThrow();
    expect(isCountingIgnored()).toBe(false);
  });

  it("sends nothing once the flag is set", () => {
    const page = () => ({ n: "pageview", u: "https://algorithmx.io/schools" });
    expect(transformRequest(page())).toEqual(page());
    ignoreThisBrowser();
    expect(transformRequest(page())).toBeNull();
    trackGoal("Sign Up");
    trackOnce("purchase:x", "Purchase");
    expect(sent).not.toHaveBeenCalled();
    expect(win.sessionStorage.setItem).not.toHaveBeenCalled();
  });

  it("leaves everyone else counted, with nothing written", () => {
    trackGoal("Sign Up");
    expect(sent).toHaveBeenCalledTimes(1);
    expect(win.localStorage.setItem).not.toHaveBeenCalled();
  });
});
