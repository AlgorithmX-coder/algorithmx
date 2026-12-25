import { describe, expect, it } from "vitest";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "./index";

/* Owner rule: say "your company", never "firm". The Quick reference (each
 * module's dock) says it in every heading and line. {{firm.contact}} is a
 * placeholder for the contact's name, not a word the learner reads. */
describe("Cyber Awareness Quick reference wording", () => {
  it("never says firm", () => {
    for (const { n } of AWARENESS_MODULE_LIST) {
      const m = getAwarenessModule(n)!;
      for (const d of m.dock ?? []) {
        for (const s of [d.label, ...d.lines]) expect(s.replace(/\{\{[^}]*\}\}/g, ""), `Module ${n}: ${s}`).not.toMatch(/\bfirms?\b|\bfirm's\b/i);
      }
    }
  });

  it("Module 8 points outside your company", () => {
    expect(getAwarenessModule(8)!.dock?.map((d) => d.label)).toContain("Outside your company");
  });
});

/* The same rule for every line the learner reads in the eight modules:
 * the learner's own employer is "your company". The kept uses below mean
 * some other business (a supplier, the wrong recipient's employer, the
 * companies in a news story) or businesses in general. */
const OTHER_FIRMS: RegExp[] = [
  /two large firms/,
  /her firm's own portal/,
  /the parking firm's logo/,
  /every person, firm\b/i,
  /The one that stops a firm/,
  /malware into a firm/,
  /many firms have rules/,
  /firms should set retention periods/,
  /The ICO suggests firms turn auto-complete off/,
  /Pay this new firm today/,
  /A firm does not pay anyone in gift card codes/,
  /\b(an)?other firm\b/,
];
const lines = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(lines) : []);

describe("Cyber Awareness lesson wording", () => {
  it.each(AWARENESS_MODULE_LIST.map(({ n }) => n))("Module %i says your company, never the firm", (n) => {
    for (const s of lines(getAwarenessModule(n))) {
      if (/^https?:\/\//.test(s)) continue;
      const left = OTHER_FIRMS.reduce((t, re) => t.replace(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"), ""), s.replace(/\{\{[^}]*\}\}/g, ""));
      expect(left, `Module ${n}: ${s}`).not.toMatch(/\bfirms?\b|\bfirm's\b/i);
    }
  });

  it("keeps the other-company uses as they were", () => {
    const all = AWARENESS_MODULE_LIST.flatMap(({ n }) => lines(getAwarenessModule(n)));
    for (const re of OTHER_FIRMS) expect(all.some((s) => re.test(s)), re.source).toBe(true);
  });

  it("names the practice's own places as your company's", () => {
    const all = AWARENESS_MODULE_LIST.flatMap(({ n }) => lines(getAwarenessModule(n)));
    expect(all).toContain("Your company's software app");
    expect(all).toContain("Fine inside your company, not outside it.");
    expect(all).toContain("Learn · reporting outside your company");
    expect(all.some((s) => s.includes("a way of paying your company never uses"))).toBe(true);
  });
});
