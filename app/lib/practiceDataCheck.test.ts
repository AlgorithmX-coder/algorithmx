import { describe, expect, it } from "vitest";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { TRACKS, practisesOf, resolveTrack } from "@/app/ai-cleared/engine/types";
import { practiceDataCheck, practiceStopLine } from "./practiceDataCheck";

const MODULES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) strings(v, out);
  return out;
}

describe("practice data check: our own practice text", () => {
  /* Everything a learner is given to copy or work from (the practice's
     starter, example prompts, shapes, hints, brief and material, and the
     module's Learn screens) must go through, on every module and track. */
  it("lets every supplied prompt, example and piece of material through", () => {
    const tripped: string[] = [];
    for (const n of MODULES) {
      const manifest = getFluentModule(n)!;
      const learn = strings(manifest.learn);
      for (const track of TRACKS) {
        const { block } = resolveTrack(manifest, track);
        practisesOf(block).forEach((practice, p) => {
          const supplied = [...strings(practice), ...learn].map((s) => s.replace(/…/g, ""));
          for (const text of supplied) {
            const what = practiceDataCheck({ course: "ai-fluent", module: n, track, practise: p, texts: [text] });
            if (what) tripped.push(`module ${n}, ${track}, practice ${p}: ${what}`);
          }
        });
      }
    }
    expect(tripped).toEqual([]);
  });

  it("lets the identifiers in the practice's own pack through", () => {
    /* Module 9's Finance desk pack invents a sort code, an account number,
       an email address and a mobile number. */
    const facts = resolveTrack(getFluentModule(9)!, "finance").block.dataPack!.facts;
    expect(practiceDataCheck({ course: "ai-fluent", module: 9, track: "finance", texts: [facts] })).toBeNull();
    expect(
      practiceDataCheck({ course: "ai-fluent", module: 9, track: "finance", texts: ["Remind n.ferreira@brightwater-logistics.example about the invoice."] }),
    ).toBeNull();
  });
});

describe("practice data check: what the learner typed", () => {
  const check = (texts: string[], module = 4) => practiceDataCheck({ course: "ai-fluent", module, track: "general", texts });

  it("stops each kind of real identifier", () => {
    expect(check(["Write to sam.jones@gmail.com about it."])).toBe("an email address");
    expect(check(["Her NI number is AB 12 34 56 C."])).toBe("a National Insurance number");
    expect(check(["Pay sort code 20-00-00."])).toBe("a sort code");
    expect(check(["Account 12345678 is overdue."])).toBe("an account number");
    expect(check(["Call me on 07123 456789."])).toBe("a mobile number");
  });

  it("checks every text, not only the first", () => {
    expect(check(["Summarise the report for the board.", "Now send it to sam.jones@gmail.com."])).toBe("an email address");
  });

  it("checks a module it cannot find, with no pack", () => {
    expect(practiceDataCheck({ course: "ai-fluent", module: 99, track: "general", texts: ["sam.jones@gmail.com"] })).toBe("an email address");
  });

  it("lets ordinary prompts through", () => {
    expect(check(["You are writing for the finance director. Summarise the report in 150 words, risks first."])).toBeNull();
  });
});

describe("practiceStopLine", () => {
  it("names the kind of thing in plain words", () => {
    expect(practiceStopLine("an email address")).toBe("That looks like a real email address. Swap it for a made-up one and send it again.");
    expect(practiceStopLine("a sort code")).toBe("That looks like a real sort code. Swap it for a made-up one and send it again.");
  });
});
