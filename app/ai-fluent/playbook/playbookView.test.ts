import { describe, expect, it } from "vitest";
import { playbookView, savesToPlaybook } from "./playbookView";
import { FLUENT_MODULE_LIST } from "@/app/ai-fluent/manifests";
import { libraryModule } from "@/app/ai-fluent/library/catalogue";

const row = (module: number, done = true) => ({ module, phase: done ? ("DONE" as const) : ("PRACTISE" as const), screen: 2, completedAt: done ? new Date() : null });

describe("playbookView: edition 1 is exactly as before", () => {
  for (const edition of [1, null, undefined]) {
    it(`edition ${String(edition)}`, () => {
      const v = playbookView({ edition, modules: [row(1), row(4)] }, false);
      expect(v.list).toBeUndefined();
      expect(v.moduleTitles).toEqual(Object.fromEntries(FLUENT_MODULE_LIST.map((m) => [m.n, m.title])));
      expect(v.moduleLabels[4]).toBe("Module 4");
      expect(v.lead).toBe("At the end of each workflow practice, Modules 4 to 9, you can save your best-scoring prompt here, with one line on when to use it and the check that goes with it. It is yours: your company's admin does not see it. Print it from the browser and keep it by your desk.");
      expect(v.empty).toBe("Your first entry arrives at the end of Module 4, Summarise. Until then the loop, the elements and iterating are the habits; the playbook is where the workflows land.");
      expect(v.footer).toBe("Everything here was written about invented practice material. The prompts are stored on your enrolment and deleted with it.");
    });
  }
});

describe("playbookView: edition 2 uses the learner's own map", () => {
  const e = { edition: 2, picks: [201, 202, 203, 320], modules: [row(101), row(102)] };
  const v = playbookView(e, false);

  it("the aside lists the core, their picks and the finish", () => {
    expect(v.list?.map((m) => m.n)).toEqual([101, 102, 103, 104, 105, 201, 202, 203, 320, 401]);
  });

  it("saved prompts go under their place in the map", () => {
    expect(v.moduleLabels[102]).toBe("Module 2");
    expect(v.moduleLabels[401]).toBe("Module 10");
  });

  it("a module not on their map goes under its title", () => {
    expect(v.moduleLabels[344]).toBe(libraryModule(344)!.title);
  });

  it("notes from any library module have a title", () => {
    for (const n of [102, 308, 344, 401]) expect(v.moduleTitles[n]).toBe(libraryModule(n)!.title);
  });

  it("names the first module on their map that saves, never edition 1's", () => {
    expect(savesToPlaybook(102)).toBe(true);
    expect(v.empty).toBe(`Your first entry arrives at the end of Module 2, ${libraryModule(102)!.title}.`);
    expect(v.lead).toContain(`starting with Module 2, ${libraryModule(102)!.title}`);
    expect(`${v.lead} ${v.empty}`).not.toMatch(/Modules 4 to 9|Summarise/);
  });

  it("says the admin does not see it, never that the admin sees it exists", () => {
    expect(v.lead).toContain("It is yours: your company's admin does not see it.");
    expect(v.lead).not.toContain("sees only that it exists");
  });

  it("the closing line: the learner's own, kept with the enrolment, what to leave out; no invented material", () => {
    expect(v.footer).toBe("Your prompts and notes are your own. They are kept with your enrolment and deleted with it. Leave out client names, personal details and passwords.");
    expect(v.footer).not.toMatch(/invented/);
  });
});
