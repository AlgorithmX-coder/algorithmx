import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { GradeBody } from "./GradeBody";
import { hasExactFeedback, partsLabel, verdictTitle, type ElementScore, type FluentGrade } from "@/app/ai-fluent/engine/grading";
import { rulesGrade } from "@/app/ai-fluent/engine/rubric";

/* UAT 12-14 points 11 and 18: the verdict counts parts, never a
 * percentage, and the panel says exactly what each part was looking for,
 * the learner's own words, and how the grader would word it. */

const html = (g: FluentGrade, send = 1) => renderToStaticMarkup(<GradeBody grade={g} send={send} />).replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

const part = (key: ElementScore["key"], met: boolean, quote: string | null, extra: Partial<ElementScore> = {}): ElementScore => ({
  key,
  score: met ? 2 : quote ? 1 : 0,
  why: `Looking for ${key}.`,
  met,
  quote,
  lookingFor: `Looking for ${key}.`,
  suggestion: met ? null : `Suggest ${key}.`,
  ...extra,
});

const grade = (elements: ElementScore[], extra: Partial<FluentGrade> = {}): FluentGrade => ({
  verdict: "nearly",
  score: 50,
  elements,
  turns: [{ i: 0, move: "moved", why: "The opening send.", quote: null }],
  coach: "Add the reader and send again.",
  source: "model",
  ...extra,
});

describe("the verdict title", () => {
  it("counts parts met out of the turn's rubric parts", () => {
    const g = grade([part("reader", false, null), part("task", true, "Summarise"), part("format", true, "a table"), part("length", false, "short")]);
    expect(verdictTitle(g)).toBe("Nearly · 2 of 4 parts");
    expect(verdictTitle({ ...g, verdict: "fluent", elements: g.elements.map((e) => ({ ...e, met: true })) })).toBe("Fluent · 4 of 4 parts");
    expect(verdictTitle({ ...g, verdict: "notyet", elements: g.elements.map((e) => ({ ...e, met: false })) })).toBe("Not yet · 0 of 4 parts");
    expect(partsLabel(grade([part("reader", true, null)]))).toBe("1 of 1 part");
  });
  it("is the verdict word alone on a turn with no rubric", () => {
    expect(verdictTitle(grade([]))).toBe("Nearly");
    expect(partsLabel(grade([]))).toBeNull();
  });
  it("never shows a percentage, even for the old 'Nearly · 0%' case", () => {
    const g = rulesGrade({ turns: ["Summarise the report.", "Summarise the report."], followUp: true });
    expect(g.score).toBe(0);
    expect(verdictTitle(g)).toBe("Nearly");
    expect(verdictTitle(g)).not.toMatch(/%/);
  });
  it("reads a grade saved before parts existed (score only) from its full marks", () => {
    const old = { verdict: "nearly" as const, elements: [{ key: "reader" as const, score: 2 as const, why: "The reader is named." }, { key: "length" as const, score: 1 as const, why: "Weak." }, { key: "format" as const, score: 0 as const, why: "No format." }] };
    expect(verdictTitle(old)).toBe("Nearly · 1 of 3 parts");
  });
});

describe("the exact feedback panel", () => {
  it("2 of 4: unmet parts first and opened out, met parts short", () => {
    const out = html(grade([part("task", true, "Summarise the report"), part("reader", false, null), part("format", true, "as a table"), part("length", false, "keep it short")]));
    const order = ["Who it is for", "How long", "What to produce", "The shape of the answer"].map((n) => out.indexOf(n));
    expect(order.every((x, i) => x >= 0 && (i === 0 || x > order[i - 1]))).toBe(true);
    expect(out).toContain('data-met="no"');
    expect(out).toContain("Looking for</dt><dd>Looking for reader.");
    expect(out).toContain("In your prompt</dt><dd><span class=\"fll-none\">Not there.</span>");
    expect(out).toContain("“keep it short”");
    expect(out).toContain("How I would word it</dt><dd class=\"fll-sugg\">Suggest reader.");
    /* a met part: tick, name, the learner's words; no looking-for, no suggestion */
    const met = out.slice(out.indexOf('data-met="yes"'));
    expect(met.slice(0, met.indexOf("</li>"))).toContain("“Summarise the report”");
    expect(met.slice(0, met.indexOf("</li>"))).not.toContain("Looking for");
    expect(out).toContain("Next move.</b> Add the reader and send again.");
    expect(out).not.toMatch(/%/);
  });
  it("gives every tick and cross a text alternative", () => {
    const out = html(grade([part("reader", false, null), part("task", true, null)]));
    expect(out).toContain('<span class="fll-sr">Not met:</span>');
    expect(out).toContain('<span class="fll-sr">Met:</span>');
    expect(out).toContain('aria-hidden="true"');
  });
  it("0 of 4: every row says Not there.", () => {
    const out = html(grade(["reader", "task", "format", "length"].map((k) => part(k as ElementScore["key"], false, null)), { verdict: "notyet" }));
    expect(out.match(/Not there\./g)?.length).toBe(4);
    expect(out.match(/How I would word it/g)?.length).toBe(4);
  });
  it("a rubric-less follow-up: what changed, the learner's words, how to word it", () => {
    const out = html(
      grade([], {
        turns: [
          { i: 0, move: "moved", why: "The opening send.", quote: null },
          { i: 1, move: "repeated", why: "You sent the same prompt again.", quote: "Summarise the report", suggestion: "Tell it the summary is too long." },
        ],
      }),
      2,
    );
    expect(out).toContain("Repeated the task");
    expect(out).toContain("What changed</dt><dd>You sent the same prompt again.");
    expect(out).toContain("“Summarise the report”");
    expect(out).toContain("How I would word it</dt><dd class=\"fll-sugg\">Tell it the summary is too long.");
    expect(out).not.toContain("fll-parts");
  });
  it("a moved follow-up shows no suggestion", () => {
    const out = html(grade([], { turns: [{ i: 0, move: "moved", why: "x" }, { i: 1, move: "moved", why: "You set a length.", quote: "five bullets", suggestion: null }] }), 2);
    expect(out).toContain("Moved the work on");
    expect(out).not.toContain("How I would word it");
  });
});

describe("the fallback (rules grade, or a grade saved before the exact feedback)", () => {
  it("renders the simple panel, never an empty one", () => {
    const g = rulesGrade({ turns: ["Summarise the attached report."], rubric: { requires: ["reader", "task", "length"], goal: "" }, followUp: false });
    expect(hasExactFeedback(g)).toBe(false);
    const out = html(g);
    expect(out).toContain('data-feedback="simple"');
    expect(out).toContain("Send 1:");
    expect(out).toContain("No reader named.");
    expect(out).toContain(g.coach);
  });
  it("an old saved grade (score and why only) still renders", () => {
    const old = { verdict: "nearly", score: 63, elements: [{ key: "reader", score: 2, why: "The reader is named." }], turns: [{ i: 0, move: "moved", why: "The opening send." }], coach: "Keep going.", source: "model" } as FluentGrade;
    const out = html(old);
    expect(out).toContain("The reader is named.");
    expect(out).not.toMatch(/63/);
  });
  it("a rubric-less turn on the rules grade still shows the move and the coaching", () => {
    const g = rulesGrade({ turns: ["Summarise the report.", "Summarise the report."], followUp: true });
    const out = html(g, 2);
    expect(out).toContain("Repeated the task.");
    expect(out).toContain(g.coach);
  });
});
