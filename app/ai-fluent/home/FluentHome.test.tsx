import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => "/ai-fluent/course" }));

import FluentHome from "./FluentHome";
import { fluentHome, libraryStages, type SavedModule } from "./model";
import { learnerMap } from "../library/learnerMap";
import { CORE_MODULES, FINISH_MODULE } from "../library/catalogue";
import { FLUENT_MODULE_LIST } from "../manifests";

/* The home's progress line: the learner's own count while they work; once
 * the library course is complete it says so, then what is left of what
 * they picked. Edition 1 is as it was. */

const at = new Date("2026-12-01T10:00:00Z");
const done = (n: number): SavedModule => ({ module: n, phase: "DONE", screen: 30, completedAt: at });
const PICKS = [201, 202, 203, 204, 205, 206];

function libraryHome(passed: number[], complete: boolean) {
  const saved = passed.map(done);
  const list = learnerMap(PICKS, saved, false);
  const model = fluentHome(list, saved, complete, libraryStages(list, CORE_MODULES, FINISH_MODULE));
  return { model, html: render(model, true) };
}
const render = (model: ReturnType<typeof fluentHome>, library: boolean) =>
  renderToStaticMarkup(
    <FluentHome model={model} learnerName="Sam" track="general" trackLocked={false} playbookCount={0} tool="copilot" library={library ? { changeHref: "/ai-fluent/start?step=work" } : undefined} />,
  ).replace(/<!-- -->/g, "");
const sum = (html: string) => html.match(/<span class="fh-sum">(.*?)<\/span>/)?.[1];

describe("the course home's progress line", () => {
  it("keeps the learner's own count while they are working", () => {
    const { html } = libraryHome([101, 102, 103], false);
    expect(sum(html)).toMatch(/^3 of 12 done · about .+ left$/);
  });

  it("says the course is complete, then the modules they picked that are left", () => {
    const { model, html } = libraryHome([...CORE_MODULES, 201, 202, 203, 204, FINISH_MODULE], true);
    expect(model.total - model.doneCount).toBe(2);
    expect(sum(html)).toBe(`Course complete. 2 more modules you picked, about ${model.leftMinutes} min.`);
    expect(html).not.toMatch(/10 of 12 done/);
    expect(html).toContain(`<span class="fh-eyebrow">Course complete</span>`);
  });

  it("is singular for one module left and says nothing extra when none are left", () => {
    const one = libraryHome([...CORE_MODULES, 201, 202, 203, 204, 205, FINISH_MODULE], true);
    expect(sum(one.html)).toBe(`Course complete. 1 more module you picked, about ${one.model.leftMinutes} min.`);
    const none = libraryHome([...CORE_MODULES, ...PICKS, FINISH_MODULE], true);
    expect(sum(none.html)).toBe("Course complete.");
  });

  it("is unchanged on edition 1", () => {
    const saved = FLUENT_MODULE_LIST.map((m) => done(m.n));
    const html = render(fluentHome(FLUENT_MODULE_LIST, saved, true), false);
    expect(sum(html)).toBe("9 of 9 done");
    expect(html).toContain(`<span class="fh-eyebrow">Course complete · 9 of 9 done</span>`);
    const working = render(fluentHome(FLUENT_MODULE_LIST, saved.slice(0, 2), false), false);
    expect(sum(working)).toMatch(/^2 of 9 done · about .+ left$/);
  });
});

describe("the course home's footer line on practice data", () => {
  const foot = (html: string) => html.match(/<footer class="cf-foot"><span>(.*?)<\/span>/)?.[1];

  it("the library says the practices are invented and the last module uses placeholders", () => {
    const { html } = libraryHome([101], false);
    expect(foot(html)).toBe("Every company, person and message in the practices is invented. In the last module you work on a job of your own, with [client name] in place of real details.");
    expect(html).not.toContain("Nothing in the course is real data");
  });

  it("edition 1 keeps its line: module 9 works on the invented desk files", () => {
    const html = render(fluentHome(FLUENT_MODULE_LIST, [], false), false);
    expect(foot(html)).toBe("Nothing in the course is real data, and practice chats are never stored.");
  });
});
