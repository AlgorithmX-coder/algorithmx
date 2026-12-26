import { describe, expect, it } from "vitest";
import { simHandles } from "./simHandles";

const sim = (name: string) => ({ name });

describe("simHandles (which practice computer Do it for me works on)", () => {
  it("UAT 26 Dec, M11 L3 step 3: a late event from the step before's computer does not take over", () => {
    const k = simHandles<{ name: string }>();
    const step2 = sim("step 2");
    const step3 = sim("step 3");
    k.take(step2);
    expect(k.fromEvent(step2)).toBe(true);
    /* Next step: step 3 brings its own seed, so a fresh computer replaces it */
    k.take(null);
    k.take(step3);
    expect(k.fromEvent(step3)).toBe(true);
    /* 1.4 s after the approval the old Edge tab moves to the HR home page */
    expect(k.fromEvent(step2)).toBe(false);
    expect(k.current()).toBe(step3);
  });
  it("an event that arrives while no computer is on the page is still refused from one that left", () => {
    const k = simHandles<{ name: string }>();
    const a = sim("a");
    k.take(a);
    k.take(null);
    expect(k.fromEvent(a)).toBe(false);
    expect(k.current()).toBeNull();
  });
  it("the same computer handed back again (React mounting twice) is live again", () => {
    const k = simHandles<{ name: string }>();
    const a = sim("a");
    k.take(a);
    k.take(null);
    k.take(a);
    expect(k.fromEvent(a)).toBe(true);
    expect(k.current()).toBe(a);
  });
  it("events before the handle is handed over are taken, as before", () => {
    const k = simHandles<{ name: string }>();
    const a = sim("a");
    expect(k.fromEvent(a)).toBe(true);
    expect(k.current()).toBe(a);
  });
});
