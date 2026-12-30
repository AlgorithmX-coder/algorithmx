import { describe, expect, it } from "vitest";
import { manifestFor } from "@/app/lib/courseModules";
import { eyebrowText } from "./eyebrowText";

describe("eyebrowText", () => {
  it.each([
    ["Learn · People are the way in", "Learn: People are the way in"],
    ["Learn · technique 2 of 5", "Learn: technique 2 of 5"],
    ["Module 9 of 9 · about 22 minutes", "Module 9 of 9, about 22 minutes"],
    ["Add-on · about 7 minutes · optional", "Add-on, about 7 minutes, optional"],
    ["Practise · step 1 of 4 · the ask", "Practise: step 1 of 4, the ask"],
    ["Practise · 09:12 · Reception", "Practise: 09:12, Reception"],
    ["Practise · check 1 of 4: Count it", "Practise, check 1 of 4: Count it"],
    ["Step 1 of 3 · Ask for a summary", "Step 1 of 3: Ask for a summary"],
    ["Module 2 · Practise · triage the inbox", "Module 2, Practise, triage the inbox"],
    ["Learn · ", "Learn"],
    ["Prove", "Prove"],
    ["", ""],
  ])("%s", (raw, out) => expect(eyebrowText(raw)).toBe(out));

  it("leaves no dot on any Learn screen of the three workplace courses", () => {
    const left: string[] = [];
    let seen = 0;
    for (const course of ["ai-cleared", "ai-fluent", "cyber-awareness"] as const) {
      for (let n = 1; n < 500; n++) {
        for (const L of manifestFor(course, n)?.learn ?? []) {
          seen++;
          if (/·/.test(eyebrowText(L.eyebrow))) left.push(`${course} ${n}: ${L.eyebrow}`);
        }
      }
    }
    expect(seen).toBeGreaterThan(400);
    expect(left).toEqual([]);
  });
});
