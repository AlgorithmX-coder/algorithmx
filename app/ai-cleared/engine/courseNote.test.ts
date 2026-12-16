import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { COURSE_NOTE, LIBRARY_COURSE_NOTE, courseNoteFor } from "./courseNote";
import { practisesOf, resolveTrack } from "./types";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { FINISH_MODULE } from "@/app/ai-fluent/library/catalogue";

/* The footer line follows what the course really asks for. */
describe("the course pages' footer line", () => {
  it("is the library's on AI Fluent edition 2 and the usual one elsewhere", () => {
    expect(courseNoteFor(true)).toBe(LIBRARY_COURSE_NOTE);
    expect(courseNoteFor(false)).toBe(COURSE_NOTE);
    expect(`${COURSE_NOTE} ${LIBRARY_COURSE_NOTE}`).not.toMatch(/—/);
  });

  it("the library's last module is the only one on the learner's own work; edition 1 has none", () => {
    const own = (n: number) => practisesOf(resolveTrack(getFluentModule(n)!, "general").block).some((p) => p.kind === "loop" && !!p.bracketCheck);
    expect(own(FINISH_MODULE)).toBe(true);
    for (let n = 1; n <= 9; n++) expect(own(n), `module ${n}`).toBe(false);
  });

  it("every Fluent page that knows the learner is on the library passes the library's line", () => {
    const src = (p: string) => readFileSync(p, "utf8");
    expect(src("app/ai-fluent/home/FluentHome.tsx")).toContain("courseNote={courseNoteFor(!!library)}");
    expect(src("app/ai-fluent/playbook/page.tsx")).toContain("courseNote={courseNoteFor(!!view.list)}");
    expect(src("app/ai-fluent/start/page.tsx")).toContain("courseNote={LIBRARY_COURSE_NOTE}");
    expect(src("app/ai-cleared/certificate/CertificateView.tsx")).toContain("foot={[courseNoteFor(library)]}");
  });
});
