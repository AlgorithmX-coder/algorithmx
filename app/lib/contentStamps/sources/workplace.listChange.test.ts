import { afterEach, describe, expect, it, vi } from "vitest";
import type { ModuleSummary } from "@/app/ai-cleared/moduleList";
import clearedStamps from "@/app/lib/contentStamps/ai-cleared.json";
import fluentStamps from "@/app/lib/contentStamps/ai-fluent.json";
import awarenessStamps from "@/app/lib/contentStamps/cyber-awareness.json";
import type { StampFile } from "@/app/lib/contentStamps/stamps";

/* A workplace module's stamp covers its own content only. Adding a module
 * to a course's list (or moving one) changes what manifestFor() derives
 * from the list (AI Cleared's place and "Module N of M" intro eyebrow),
 * and must not restart anyone part way through any other module. */

const hashesOf = (stamps: StampFile) => Object.fromEntries(Object.entries(stamps).map(([u, s]) => [u, s.hash]));

afterEach(() => {
  vi.doUnmock("@/app/ai-cleared/moduleList");
  vi.resetModules();
});

/* re-importing every manifest is slow on a loaded machine */
vi.setConfig({ testTimeout: 60_000 });

describe("workplace stamps ignore the course list", () => {
  it("AI Cleared: a new module in the list, placed third, leaves every other module's hash unchanged", async () => {
    vi.resetModules();
    vi.doMock("@/app/ai-cleared/moduleList", async () => {
      const actual = await vi.importActual<typeof import("@/app/ai-cleared/moduleList")>("@/app/ai-cleared/moduleList");
      const list: ModuleSummary[] = [...actual.MODULE_LIST];
      list.splice(2, 0, { n: 8, title: "A new module", minutes: 10, available: true });
      return { ...actual, MODULE_LIST: list, placeOf: (n: number, l: ModuleSummary[] = list) => actual.placeOf(n, l) };
    });
    const { getModule } = await import("@/app/ai-cleared/manifests");
    // the list change does reach the manifests: Module 3 is now 4 of 8
    const m3 = getModule(3)!;
    expect(m3.learn[0].kind === "intro" ? (m3.learn[0] as { eyebrow: string }).eyebrow : "").toMatch(/Module 4 of 8/);
    const { moduleHashes } = await import("./workplace");
    expect(moduleHashes("ai-cleared")).toEqual(hashesOf(clearedStamps as StampFile));
  });

  it("AI Fluent and Cyber Awareness hand back their manifests as written", async () => {
    const { moduleHashes } = await import("./workplace");
    expect(moduleHashes("ai-fluent")).toEqual(hashesOf(fluentStamps as StampFile));
    expect(moduleHashes("cyber-awareness")).toEqual(hashesOf(awarenessStamps as StampFile));
  });

  it("ownContent drops the list-derived fields and nothing else", async () => {
    const { ownContent } = await import("./workplace");
    const { getModule } = await import("@/app/ai-cleared/manifests");
    const m1 = getModule(1)!;
    const own = ownContent("ai-cleared", m1) as Record<string, unknown> & { learn: Record<string, unknown>[] };
    expect("place" in own).toBe(false);
    expect("eyebrow" in own.learn[0]).toBe(false);
    expect(own.learn.length).toBe(m1.learn.length);
    expect(own.title).toBe(m1.title);
    // an add-on's eyebrow is its own words, so it stays in the hash
    const addon = getModule(21)!;
    const ownAddon = ownContent("ai-cleared", addon) as { learn: Record<string, unknown>[] };
    if (addon.learn[0].kind === "intro") expect(ownAddon.learn[0].eyebrow).toBe((addon.learn[0] as { eyebrow: string }).eyebrow);
  });
});
