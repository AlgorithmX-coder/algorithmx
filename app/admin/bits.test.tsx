import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Kpis, Meter, freshness, initialOf } from "./bits";

const NOW = new Date("2026-12-03T12:00:00Z").getTime();
const daysAgo = (n: number) => new Date(NOW - n * 86400000).toISOString();

describe("freshness", () => {
  it("buckets a last-seen time", () => {
    expect(freshness(null, NOW)).toBe("never");
    expect(freshness(daysAgo(0), NOW)).toBe("week");
    expect(freshness(daysAgo(7), NOW)).toBe("week");
    expect(freshness(daysAgo(8), NOW)).toBe("month");
    expect(freshness(daysAgo(30), NOW)).toBe("month");
    expect(freshness(daysAgo(31), NOW)).toBe("old");
  });
});

describe("Meter", () => {
  const html = (used: number, of: number) => renderToStaticMarkup(<Meter used={used} of={of} />);
  it("draws the share used, capped at full", () => {
    expect(html(15, 50)).toContain("--v:0.3");
    expect(html(80, 50)).toContain("--v:1");
    expect(html(3, 0)).toContain("--v:0");
  });
  it("marks a full allowance and an overspent one", () => {
    expect(html(50, 50)).toContain('data-full="true"');
    expect(html(51, 50)).toContain('data-over="true"');
    expect(html(10, 50)).not.toMatch(/data-(full|over)/);
  });
});

describe("Kpis", () => {
  it("gives a count the big numeral and a phrase the text style", () => {
    const out = renderToStaticMarkup(<Kpis items={[{ label: "Places", value: "40" }, { label: "Term", value: "Trial, to 4 Dec 2026" }]} />);
    expect(out).toContain('class="ad-kpi-value">40<');
    expect(out).toContain('class="ad-kpi-value is-text">Trial, to 4 Dec 2026<');
  });
});

describe("initialOf", () => {
  it("takes the first letter, or a question mark", () => {
    expect(initialOf(" amira")).toBe("A");
    expect(initialOf("")).toBe("?");
    expect(initialOf(null)).toBe("?");
  });
});

/* The owner asked for the free-course option to come out of the console
   (2026-12-03). The API route stays; nothing on a page may call it. */
describe("no page under /admin offers a free course", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [join(dir, e.name)] : [],
    );
  it.each(files(join(process.cwd(), "app", "admin")))("%s", (file) => {
    const src = readFileSync(file, "utf8");
    expect(src).not.toContain("/api/admin/individuals/grant");
    expect(src).not.toContain("GrantCourseButton");
  });
});
