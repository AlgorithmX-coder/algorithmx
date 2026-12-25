import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MODULE_6 } from "@/app/ai-cleared/manifests/module6";
import type { LearnScreen } from "@/app/ai-cleared/engine/types";
import ApprovalFigure from "./ApprovalFigure";

/* Module 5's "How to read an approval" (UAT 12-24): a still approval card
 * with numbered callouts that match the four cards. */
const screen = MODULE_6.learn.find((l): l is Extract<LearnScreen, { kind: "cards" }> => l.kind === "cards" && l.heading === "How to read an approval")!;
const t = (s: string) => s;

describe("How to read an approval: the figure", () => {
  it("is on the screen, with four cards to match", () => {
    expect(screen.figure?.kind).toBe("approvalCard");
    expect(screen.cards).toHaveLength(4);
  });

  it("draws the card with callouts 1 to 4 in order, and the practice's buttons", () => {
    const out = renderToStaticMarkup(<ApprovalFigure f={screen.figure!} tool="chatgpt" last={screen.cards!.length} t={t} />);
    const pins = [...out.matchAll(/cc6-fig-pin" aria-hidden="true">(\d)</g)].map((m) => Number(m[1]));
    expect(pins).toEqual([1, 2, 3, 4]);
    expect(out).toContain("ChatGPT wants to");
    expect(out).toContain(screen.figure!.action);
    for (const label of ["Allow once", "Always allow", "Deny", "Stop the run"]) expect(out).toContain(label);
    expect(out).not.toContain("<button");
  });
});
