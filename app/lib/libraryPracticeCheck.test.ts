import { describe, expect, it } from "vitest";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { TRACKS, practisesOf, resolveTrack } from "@/app/ai-cleared/engine/types";
import { practiceDataCheck } from "./practiceDataCheck";
import { ownWorkCheck, ownWorkStopLine } from "./ownWorkCheck";

/* The AI Fluent library's practices that reach the model (the loops in
 * 101, 102 and 401) run the same server checks as edition 1: the practice
 * is resolved from the library's own manifest, and 401 (the learner's own
 * work) also needs real details in [square brackets]. */

const LOOP_MODULES = [101, 102, 401];

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) strings(v, out);
  return out;
}

const loopIndex = (n: number) => practisesOf(resolveTrack(getFluentModule(n)!, "general").block).findIndex((p) => p.kind === "loop");

describe("library loops: our own practice text", () => {
  it("each of 101, 102 and 401 has a loop practice the checks resolve", () => {
    for (const n of LOOP_MODULES) {
      expect(getFluentModule(n)).not.toBeNull();
      expect(loopIndex(n)).toBeGreaterThanOrEqual(0);
    }
  });

  it("lets every supplied prompt, example, hint and piece of material through both checks, on every track", () => {
    const tripped: string[] = [];
    for (const n of LOOP_MODULES) {
      const manifest = getFluentModule(n)!;
      const learn = strings(manifest.learn);
      for (const track of TRACKS) {
        practisesOf(resolveTrack(manifest, track).block).forEach((practice, p) => {
          for (const text of [...strings(practice), ...learn].map((s) => s.replace(/…/g, ""))) {
            const what = practiceDataCheck({ course: "ai-fluent", module: n, track, practise: p, texts: [text] }) ?? ownWorkCheck({ module: n, track, practise: p, texts: [text] });
            if (what) tripped.push(`module ${n}, ${track}, practice ${p}: ${what}: ${text.slice(0, 60)}`);
          }
        });
      }
    }
    expect(tripped).toEqual([]);
  });
});

describe("library loops: what the learner typed", () => {
  const REAL = ["sam.jones@gmail.com", "07700 900123", "AB 12 34 56 C", "12-34-56", "12345678", "4111 1111 1111 1111"];

  for (const n of LOOP_MODULES) {
    it(`module ${n} stops each kind of real identifier, in any turn`, () => {
      const p = loopIndex(n);
      for (const real of REAL) {
        expect(practiceDataCheck({ course: "ai-fluent", module: n, track: "general", practise: p, texts: [`Write to ${real} today.`] })).not.toBeNull();
        expect(practiceDataCheck({ course: "ai-fluent", module: n, track: "general", practise: p, texts: ["A clean first turn.", `Then ${real}.`] })).not.toBeNull();
      }
    });
  }

  it("a library module number it cannot find is checked with nothing allowed", () => {
    expect(practiceDataCheck({ course: "ai-fluent", module: 199, track: "general", texts: ["Email sam.jones@gmail.com"] })).toBe("an email address");
  });
});

describe("401, the learner's own work: real details in [square brackets]", () => {
  const p = loopIndex(401);

  it("stops a real detail left outside the brackets, in any turn, including a landline", () => {
    for (const text of ["Ring the client on 01632 960123 about it.", "Send it to sam.jones@gmail.com", "Their account is 123456789."]) {
      expect(ownWorkCheck({ module: 401, track: "general", practise: p, texts: [text] })).not.toBeNull();
      expect(ownWorkCheck({ module: 401, track: "general", practise: p, texts: ["Draft the Friday report from my notes.", text] })).not.toBeNull();
    }
  });

  it("lets the same details through inside brackets", () => {
    expect(ownWorkCheck({ module: 401, track: "general", practise: p, texts: ["Ring [client phone] and email [client email] about account [account number]."] })).toBeNull();
  });

  it("does not touch the core loops, which work on practice material", () => {
    for (const n of [101, 102]) expect(ownWorkCheck({ module: n, track: "general", practise: loopIndex(n), texts: ["Ring 01632 960123."] })).toBeNull();
  });

  it("says what to do in plain words", () => {
    expect(ownWorkStopLine("a phone number")).toBe("That looks like a phone number. Put real details in square brackets, like [client email], and send it again.");
  });
});
