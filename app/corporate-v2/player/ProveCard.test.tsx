import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ProveCard, { proveOptions, proveVerdict } from "./ProveCard";
import { CLASS_DEFAULT_NAME, type ProveItem } from "@/app/ai-cleared/engine/types";
import { restoreProve, drawProveRefs } from "./resume";
import { isRight } from "./prove";
import type { ModuleManifest } from "@/app/ai-cleared/engine/types";

/* A Prove item in the main card (layout B): the question with its answers
 * under it, the reason once one is picked. */

const names = CLASS_DEFAULT_NAME;
const t = (s: string) => s;

const CHOOSE: ProveItem = {
  kind: "choose",
  scenario: "A colleague says the summary just restated the plan.",
  stem: "What most likely happened?",
  options: ["The tool is bad at summaries.", "The prompt never said who it was for.", "The document was too long."],
  answer: 1,
  why: "A summary with no reader has no reason to leave anything out.",
};
const CLASSIFY: ProveItem = { kind: "classify", stem: "The client's bank details", options: ["P", "I", "C", "R"], answer: "R", why: "Bank details are restricted." };
const SCALE: ProveItem = { kind: "choose", fixedOrder: true, stem: "How many?", options: ["One", "Two", "Three"], answer: 2, why: "Three." };

const html = (q: ProveItem, picked: string | null) =>
  renderToStaticMarkup(<ProveCard q={q} picked={picked} onPick={() => {}} names={names} t={t} label="Item 1" />).replace(/&#x27;/g, "'");

describe("ProveCard, unanswered", () => {
  it("puts the situation, the question and every answer in the main card", () => {
    const out = html(CHOOSE, null);
    expect(out).toContain('data-layout="b"');
    expect(out).toContain('class="cvp-scenario"');
    expect(out).toContain('class="cvp-h1 cvp-stem"');
    expect(out).toContain('data-place="main"');
    expect(out).toContain('role="group" aria-label="Item 1"');
    for (const o of CHOOSE.options) expect(out).toContain(o);
    expect(out.indexOf("What most likely happened?")).toBeLessThan(out.indexOf(CHOOSE.options[0]));
  });

  it("lets every answer be picked and shows no reason yet", () => {
    const out = html(CHOOSE, null);
    expect(out).not.toContain("aria-disabled");
    expect(out).not.toContain('data-state="right"');
    expect(out).not.toContain("cvp-why ");
    expect(out).toContain('role="status"');
  });

  it("letters the answers for the eye only", () => {
    const out = html(CHOOSE, null);
    expect(out).toContain('<span class="cvp-opt-key" aria-hidden="true">A</span>');
    expect(out).toContain('<span class="cvp-opt-key" aria-hidden="true">C</span>');
  });

  it("a classify item asks for the class and offers the class names", () => {
    const out = html(CLASSIFY, null);
    expect(out).toContain("Which class is this?");
    expect(out).toContain("The client's bank details");
    for (const c of ["P", "I", "C", "R"] as const) expect(out).toContain(names[c]);
    expect(out).toContain('data-cls="R"');
  });

  it("a bare question has no situation line", () => {
    expect(html(SCALE, null)).not.toContain("cvp-scenario");
  });

  it("a long question with no situation is marked to read as bold ink; short or situated ones stay the heading", () => {
    const long = "A caller says he is from your bank's fraud team. He knows your name and the last four digits of your card, and says a payment goes out in minutes unless you read him the code he has just sent. What do you do next?";
    expect(html({ ...SCALE, stem: long }, null)).toContain('<h1 class="cvp-h1 cvp-stem" data-long="true">');
    expect(html(SCALE, null)).toContain('<h1 class="cvp-h1 cvp-stem">');
    expect(html({ ...CHOOSE, stem: long }, null)).toContain('<h1 class="cvp-h1 cvp-stem">');
  });
});

describe("ProveCard, answered", () => {
  it("a wrong pick marks it wrong, shows the right one and the reason beneath", () => {
    const out = html(CHOOSE, "0");
    expect(out).toMatch(/data-state="wrong"[^>]*>.*The tool is bad at summaries\./);
    expect(out).toMatch(/data-state="right"[^>]*>.*The prompt never said who it was for\./);
    expect(out).toContain("Not quite.");
    expect(out).toContain(CHOOSE.why);
    expect(out.indexOf(CHOOSE.options[2])).toBeLessThan(out.indexOf(CHOOSE.why));
  });

  it("locks the answers without taking them out of the tab order", () => {
    const out = html(CHOOSE, "1");
    expect(out.match(/aria-disabled="true"/g)?.length).toBe(3);
    expect(out).not.toContain("disabled=\"\"");
    expect(out).toContain("Correct.");
  });

  it("a wrong classify pick names the right class", () => {
    const out = html(CLASSIFY, "I");
    expect(out).toContain(`It is ${names.R}.`);
  });

  it("with the reason in the coach, the main card shows the marked answers and no reason", () => {
    const out = renderToStaticMarkup(<ProveCard q={CLASSIFY} picked="P" onPick={() => {}} names={names} t={t} label="Item 1" whyInCoach />);
    expect(out).toMatch(/data-state="wrong"/);
    expect(out).toMatch(/data-state="right"/);
    expect(out).not.toContain(CLASSIFY.why);
    expect(out).not.toContain("cvp-why");
  });
});

describe("proveOptions and proveVerdict", () => {
  it("hold the values prove.ts marks: the index for choose, the letter for classify", () => {
    expect(proveOptions(CHOOSE, null, names, t).map((o) => o.value)).toEqual(["0", "1", "2"]);
    expect(proveOptions(CLASSIFY, null, names, t).map((o) => o.value)).toEqual(["P", "I", "C", "R"]);
    for (const o of proveOptions(CHOOSE, null, names, t)) expect(isRight(CHOOSE, o.value)).toBe(o.value === "1");
  });

  it("keep a fixed-order item in its authored order", () => {
    expect(proveOptions(SCALE, null, names, t).map((o) => o.label)).toEqual(["One", "Two", "Three"]);
  });

  it("have no verdict until a pick", () => {
    expect(proveVerdict(CHOOSE, null, names)).toBeNull();
    expect(proveVerdict(CHOOSE, "1", names)).toEqual({ tone: "ok", title: "Correct." });
    expect(proveVerdict(CHOOSE, "2", names)).toEqual({ tone: "warn", title: "Not quite." });
  });
});

describe("ProveCard after a reload part way through", () => {
  it("shows a restored attempt in the same option order with the same answer marked", () => {
    const manifest = { n: 1, slug: "m1", title: "M", minutes: 5, promise: "", shuffleOptions: true, learn: [], tracks: {} } as unknown as ModuleManifest;
    const bank = [CHOOSE, SCALE];
    const drawn = drawProveRefs(manifest, bank);
    const answers = [String(drawn.items[0].kind === "choose" ? drawn.items[0].answer : 0), null];
    const back = restoreProve(manifest, bank, { refs: drawn.refs, answers });
    expect(back).not.toBeNull();
    const q = back!.items[0];
    expect(q.kind === "choose" && q.options).toEqual(drawn.items[0].kind === "choose" && drawn.items[0].options);
    const out = html(q, back!.answers[0]);
    expect(out).toContain("Correct.");
    expect(out).toMatch(/data-state="right"[^>]*>.*The prompt never said who it was for\./);
    /* the fixed-order item comes back in its authored order */
    expect(back!.items[1].kind === "choose" && back!.items[1].options).toEqual(["One", "Two", "Three"]);
  });
});
