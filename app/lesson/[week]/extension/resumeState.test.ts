import { describe, expect, it } from "vitest";
import { WEEK_1_EXTENSION } from "@/app/lesson/extensions/week1";
import { FINISH, FIRST_CHALLENGE, contentFingerprint, readStoredStep, resumeStepToOffer } from "./resumeState";

const fp = contentFingerprint(WEEK_1_EXTENSION);

describe("extension save and resume", () => {
  it("reads back a step saved for this content", () => {
    expect(readStoredStep({ hx: 1, v: fp, step: 3 }, fp)).toBe(3);
  });

  it("ignores a save from older content, another shape, or out of range", () => {
    expect(readStoredStep({ hx: 1, v: "old", step: 3 }, fp)).toBeNull();
    expect(readStoredStep({ step: 3 }, fp)).toBeNull();
    expect(readStoredStep({ hx: 1, v: fp, step: 0 }, fp)).toBeNull();
    expect(readStoredStep({ hx: 1, v: fp, step: FINISH }, fp)).toBeNull();
    expect(readStoredStep(null, fp)).toBeNull();
  });

  it("offers the resume card when a child comes back to a saved step", () => {
    expect(resumeStepToOffer({ choice: null, started: false, state: { hx: 1, v: fp, step: 2 }, fingerprint: fp })).toBe(2);
  });

  it("never brings the card back once play has started (first play saves as it goes)", () => {
    // A first play: no choice was ever made, and reaching the first challenge saves it.
    expect(resumeStepToOffer({ choice: null, started: true, state: { hx: 1, v: fp, step: FIRST_CHALLENGE }, fingerprint: fp })).toBeNull();
  });

  it("does not offer it again after the child has chosen", () => {
    expect(resumeStepToOffer({ choice: "carry", started: false, state: { hx: 1, v: fp, step: 2 }, fingerprint: fp })).toBeNull();
    expect(resumeStepToOffer({ choice: "fresh", started: false, state: { hx: 1, v: fp, step: 2 }, fingerprint: fp })).toBeNull();
  });

  it("changes the fingerprint when the content changes", () => {
    const changed = { ...WEEK_1_EXTENSION, title: `${WEEK_1_EXTENSION.title}!` };
    expect(contentFingerprint(changed)).not.toBe(fp);
  });
});
