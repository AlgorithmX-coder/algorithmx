import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, back() {}, prefetch() {} }),
  usePathname: () => "/ai-cleared/course",
  useSearchParams: () => new URLSearchParams(),
}));
import ConsoleHome from "../ConsoleHome";
import CourseAside from "../CourseAside";
import { COURSES } from "./courses";
import { CountWord, aboutLength, countWord, courseLengthLine, totalMinutes } from "./courseLength";
import { moduleListFor } from "@/app/lib/courseModules";

/* The course home once said "Seven modules, about ninety minutes, in five
 * short modules": the count came from the module list and the rest from a
 * fixed string. Both now come from the list. */

const LISTS = ["ai-cleared", "cyber-awareness"] as const;

function home(course: (typeof LISTS)[number]): string {
  const modules = moduleListFor(course).map((m) => ({ ...m, available: true, done: false }));
  return renderToStaticMarkup(
    <ConsoleHome course={course} learnerName="Sam" track="general" trackLocked={false} modules={modules} resumeN={null} complete={false} />,
  ).replace(/&#x27;|&rsquo;/g, "'");
}

describe("course length", () => {
  it("is said from the module list", () => {
    const list = [{ minutes: 20 }, { minutes: 22 }, { minutes: 24 }];
    expect(totalMinutes(list)).toBe(66);
    expect(courseLengthLine(list)).toBe("Three modules, about 66 minutes");
    expect(countWord(7)).toBe("seven");
    expect(CountWord(12)).toBe("Twelve");
    expect(countWord(14)).toBe("14");
  });

  it("is said in minutes under two hours, and in hours to the nearest half hour from two", () => {
    expect(aboutLength(66)).toBe("about 66 minutes");
    expect(aboutLength(119)).toBe("about 119 minutes");
    expect(aboutLength(120)).toBe("about two hours");
    expect(aboutLength(146)).toBe("about two and a half hours");
    expect(aboutLength(180)).toBe("about three hours");
    expect(courseLengthLine([{ minutes: 20 }, { minutes: 22 }, { minutes: 20 }, { minutes: 24 }, { minutes: 20 }, { minutes: 20 }, { minutes: 20 }])).toBe("Seven modules, about two and a half hours");
    expect(courseLengthLine([{ minutes: 15 }, { minutes: 15 }, { minutes: 30 }, { minutes: 20 }, { minutes: 10 }, { minutes: 15 }, { minutes: 15 }])).toBe("Seven modules, about two hours");
  });

  it.each(LISTS)("%s: the course home says one count and one length, both from its modules", (course) => {
    const list = moduleListFor(course);
    const html = home(course);
    expect(html).toContain(`${courseLengthLine(list)}.`);
    const counts = [...html.matchAll(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)( short)? modules\b/gi)].map((m) => m[1].toLowerCase());
    for (const w of counts) expect(w).toBe(countWord(list.length));
    expect(html).not.toMatch(/ninety|90 minutes/);
  });

  it.each(LISTS)("%s: the side card agrees with the home", (course) => {
    const list = moduleListFor(course);
    const html = renderToStaticMarkup(<CourseAside course={course} showModules />);
    expect(html).toContain(`${CountWord(list.length)} modules · ${aboutLength(totalMinutes(list))}`);
  });

  it.each(LISTS)("%s: the course's own facts match its module list", (course) => {
    const list = moduleListFor(course);
    expect(COURSES[course].modules).toBe(list.length);
    expect(COURSES[course].length).toContain(`${countWord(list.length)} short modules`);
    expect(list.some((m) => m.n === COURSES[course].finalModule)).toBe(true);
  });

  it("AI Cleared's own length is the total of its modules", () => {
    expect(COURSES["ai-cleared"].length).toContain(aboutLength(totalMinutes(moduleListFor("ai-cleared"))));
    expect(COURSES["ai-cleared"].length).toBe("about two hours, in seven short modules");
  });
});
