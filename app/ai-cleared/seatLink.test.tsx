import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh() {}, push() {} }),
  usePathname: () => "/ai-cleared/course",
  useSearchParams: () => new URLSearchParams(),
}));

import ConsoleHome from "./ConsoleHome";
import FluentHome from "@/app/ai-fluent/home/FluentHome";
import { fluentHome } from "@/app/ai-fluent/home/model";
import { FLUENT_MODULE_LIST } from "@/app/ai-fluent/manifests";
import { moduleListFor } from "@/app/lib/courseModules";

/* "All my courses" opens the company seat's home (/cyber-secured), so the
 * three workplace course homes offer it to someone with a seat and leave it
 * out for someone who bought the course for themselves. */

const LINK = 'href="/cyber-secured"';

const consoleHome = (course: "ai-cleared" | "cyber-awareness", individual: boolean) =>
  renderToStaticMarkup(
    <ConsoleHome course={course} learnerName="Sam" track="general" trackLocked={false} modules={moduleListFor(course).map((m) => ({ ...m, available: true, done: false }))} resumeN={null} complete={false} individual={individual} />,
  );
const fluent = (individual: boolean) =>
  renderToStaticMarkup(
    <FluentHome model={fluentHome(FLUENT_MODULE_LIST, [], false)} learnerName="Sam" track="general" trackLocked={false} playbookCount={0} tool="copilot" individual={individual} />,
  );

describe("All my courses", () => {
  it.each([
    ["AI Cleared", (i: boolean) => consoleHome("ai-cleared", i)],
    ["Cyber Awareness", (i: boolean) => consoleHome("cyber-awareness", i)],
    ["AI Fluent", fluent],
  ])("%s shows it with a company seat, and not to an individual buyer", (_name, html) => {
    expect(html(false)).toContain(LINK);
    expect(html(true)).not.toContain(LINK);
  });
});
