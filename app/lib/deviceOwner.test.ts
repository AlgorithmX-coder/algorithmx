import { describe, expect, it } from "vitest";
import { switchDeviceOwner } from "./deviceOwner";

function store(init: Record<string, string> = {}, room = Infinity) {
  const m = new Map(Object.entries(init));
  return {
    m,
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (m.size >= room && !m.has(k)) throw new Error("QuotaExceeded");
      m.set(k, v);
    },
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("switchDeviceOwner", () => {
  it("hides one child's saved place from the next", () => {
    const s = store();
    switchDeviceOwner(s, "ada");
    s.setItem("explorers:progress:case-5", "boss");
    switchDeviceOwner(s, "tom");
    expect(s.getItem("explorers:progress:case-5")).toBeNull();
  });

  it("gives it back when they return, and keeps both apart", () => {
    const s = store();
    switchDeviceOwner(s, "ada");
    s.setItem("explorers:progress:case-5", "ada's");
    switchDeviceOwner(s, "tom");
    s.setItem("explorers:progress:case-5", "tom's");
    switchDeviceOwner(s, "ada");
    expect(s.getItem("explorers:progress:case-5")).toBe("ada's");
    switchDeviceOwner(s, "tom");
    expect(s.getItem("explorers:progress:case-5")).toBe("tom's");
  });

  it("gives work from before this existed to nobody", () => {
    const s = store({ "explorers:checkpoint:m01": "somebody's" });
    switchDeviceOwner(s, "ada");
    expect(s.getItem("explorers:checkpoint:m01")).toBeNull();
  });

  it("leaves the machine's own settings alone", () => {
    const s = store({ "explorers:voiceRate": "1.2", "algorithmx-audio-muted": "true", "explorers:qa": "1" });
    switchDeviceOwner(s, "ada");
    expect(s.getItem("explorers:voiceRate")).toBe("1.2");
    expect(s.getItem("algorithmx-audio-muted")).toBe("true");
    expect(s.getItem("explorers:qa")).toBe("1");
  });

  it("changes nothing for the same child again", () => {
    const s = store();
    switchDeviceOwner(s, "ada");
    s.setItem("x", "1");
    switchDeviceOwner(s, "ada");
    expect(s.getItem("x")).toBe("1");
  });

  it("never throws, and never shows another child's place, when storage is full", () => {
    const s = store({ a: "1", b: "2" }, 2);
    expect(() => switchDeviceOwner(s, "ada")).not.toThrow();
    expect(s.getItem("a")).toBeNull();
    expect(s.getItem("b")).toBeNull();
  });
});
