import { describe, expect, it } from "vitest";
import { securedTrackView, type HomeEnrolment } from "./securedHome";
import { moduleListFor } from "./courseModules";
import { libraryModule } from "@/app/ai-fluent/library/catalogue";

const FLUENT = { slug: "ai-fluent" as const, base: "/ai-fluent", home: "/ai-fluent/course" };
const CLEARED = { slug: "ai-cleared" as const, base: "/ai-cleared", home: "/ai-cleared/course" };
const at = new Date("2026-12-01T10:00:00Z");
const row = (module: number, done: boolean, phase: "LEARN" | "PRACTISE" | "PROVE" | "DONE" = done ? "DONE" : "PRACTISE", screen = 2) => ({ module, phase, screen, completedAt: done ? at : null, updatedAt: at });

/* the Cyber Secured home's logic before edition 2, kept verbatim */
function oldView(slug: "ai-fluent" | "ai-cleared" | "cyber-awareness", base: string, e: { completedAt: Date | null; modules: readonly { module: number; completedAt: Date | null; updatedAt: Date }[] }) {
  const list = moduleListFor(slug).filter((m) => m.available);
  const doneSet = new Set(e.modules.filter((m) => m.completedAt).map((m) => m.module));
  const touched = new Set(e.modules.map((m) => m.module));
  const done = list.filter((m) => doneSet.has(m.n)).length;
  const next = list.find((m) => !doneSet.has(m.n) && touched.has(m.n)) ?? list.find((m) => !doneSet.has(m.n)) ?? null;
  return { total: list.length, done, complete: !!e.completedAt || (list.length > 0 && done === list.length), href: next ? `${base}/m/${next.n}` : null, label: next ? `Module ${next.n}: ${next.title}` : null };
}

describe("securedTrackView: edition 1 and other courses are exactly as before", () => {
  const cases: { name: string; t: typeof FLUENT | typeof CLEARED; e: HomeEnrolment }[] = [
    { name: "fluent edition 1, new", t: FLUENT, e: { completedAt: null, edition: 1, modules: [] } },
    { name: "fluent edition 1, part way", t: FLUENT, e: { completedAt: null, edition: 1, modules: [row(1, true), row(2, true), row(3, false)] } },
    { name: "fluent no edition stored", t: FLUENT, e: { completedAt: null, edition: null, modules: [row(1, true)] } },
    { name: "fluent edition 1, complete", t: FLUENT, e: { completedAt: at, edition: 1, modules: [row(1, true)] } },
    { name: "cleared, part way", t: CLEARED, e: { completedAt: null, modules: [row(1, true), row(2, false)] } },
    { name: "cleared with an add-on started", t: CLEARED, e: { completedAt: null, modules: [row(1, true), row(21, false)] } },
  ];
  for (const c of cases) {
    it(c.name, () => {
      const v = securedTrackView(c.t, c.e, false);
      const o = oldView(c.t.slug, c.t.base, c.e);
      expect({ total: v.total, done: v.done, complete: v.complete, href: v.next?.href ?? null, label: v.next?.label ?? null }).toEqual(o);
    });
  }
});

describe("securedTrackView: AI Fluent edition 2", () => {
  const picked = { completedAt: null, edition: 2, tool: "copilot", toolPlan: "company:m365-premium", picks: [201, 202, 203, 320] };

  it("before the picker, Continue goes to the course home", () => {
    const v = securedTrackView(FLUENT, { completedAt: null, edition: 2, tool: null, toolPlan: null, picks: [], modules: [] }, false);
    expect(v.next).toEqual({ href: "/ai-fluent/course", label: "Choose your modules" });
    expect(v.total).toBe(10);
    expect(v.done).toBe(0);
  });

  it("a tool with no plan has not finished the picker", () => {
    const v = securedTrackView(FLUENT, { completedAt: null, edition: 2, tool: "copilot", toolPlan: null, picks: [], modules: [] }, false);
    expect(v.next?.href).toBe("/ai-fluent/course");
  });

  it("counts out of 10 and resumes the begun module, named by its place", () => {
    const v = securedTrackView(FLUENT, { ...picked, modules: [row(101, true), row(102, true), row(103, false)] }, false);
    expect(v).toMatchObject({ total: 10, done: 2, complete: false });
    expect(v.next).toEqual({ href: "/ai-fluent/m/103", label: `Module 3: ${libraryModule(103)!.title}` });
  });

  it("after the core, resumes the first ticked module", () => {
    const v = securedTrackView(FLUENT, { ...picked, modules: [101, 102, 103, 104, 105].map((n) => row(n, true)) }, false);
    expect(v.done).toBe(5);
    expect(v.next).toEqual({ href: "/ai-fluent/m/201", label: `Module 6: ${libraryModule(201)!.title}` });
  });

  it("a merely opened module does not join the route", () => {
    const v = securedTrackView(FLUENT, { ...picked, modules: [...[101, 102, 103, 104, 105].map((n) => row(n, true)), row(205, false, "LEARN", 0)] }, false);
    expect(v.next?.href).toBe("/ai-fluent/m/201");
  });

  it("never links to an edition 1 module", () => {
    const v = securedTrackView(FLUENT, { ...picked, modules: [] }, false);
    expect(v.next?.href).toBe("/ai-fluent/m/101");
  });

  it("chosen modules count up to four only", () => {
    const v = securedTrackView(FLUENT, { ...picked, picks: [201, 202, 203, 204, 320], modules: [201, 202, 203, 204, 320].map((n) => row(n, true)) }, false);
    expect(v.done).toBe(4);
  });

  it("complete by the completion stamp, with nothing to continue", () => {
    const v = securedTrackView(FLUENT, { ...picked, completedAt: at, modules: [row(401, true)] }, false);
    expect(v.complete).toBe(true);
    expect(v.next).toBeNull();
  });
});

describe("securedTrackView: an AI Fluent edition 1 row never begun", () => {
  it("shows as the library, never 0 of 9: Continue goes to the course home, which moves it", () => {
    const v = securedTrackView(FLUENT, { completedAt: null, edition: 1, tool: "copilot", toolPlan: null, picks: [], modules: [], untouched: true }, false);
    expect(v).toMatchObject({ total: 10, done: 0, complete: false });
    expect(v.next).toEqual({ href: "/ai-fluent/course", label: "Choose your modules" });
  });

  it("a begun edition 1 row is the nine modules, as before", () => {
    const e = { completedAt: null, edition: 1, modules: [row(1, false)], untouched: false };
    expect(securedTrackView(FLUENT, e, false)).toMatchObject({ total: oldView("ai-fluent", "/ai-fluent", e).total });
  });
});
