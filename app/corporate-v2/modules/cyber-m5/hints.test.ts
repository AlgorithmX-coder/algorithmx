import { describe, expect, it } from "vitest";
import { practisesOf, resolveTrack, type OutboxPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_5 } from "@/app/cyber-awareness/manifests/module5";

/* UAT 12-22, Module 5 practice 3: the Look closer hints gave the answer
 * away before the learner decided ("Check for hidden tabs", "the right
 * Rowan"). Before deciding, a hint says where to look and what is there,
 * never whether it is right; the reveal after deciding is unchanged. */
const items = (practisesOf(resolveTrack(AWARENESS_MODULE_5, "general").block)[0] as OutboxPractise).items;
const looks = items.flatMap((it) => it.parts.filter((p) => p.look).map((p) => ({ it, p, look: p.look! })));
const VERDICT = /\b(right|wrong|correct|meant|mistake|risk|risky|safe|fine|hidden|nothing hidden|should|breach)\b/i;

describe("the outbox's Look closer hints", () => {
  it("say what is there before you decide, with no verdict", () => {
    for (const { it, p, look } of looks) {
      expect(look.seen, `${it.title} · ${p.label}: has a neutral hint`).toBeTruthy();
      expect(look.seen!, `${it.title} · ${p.label}`).not.toMatch(VERDICT);
      expect(look.action, `${it.title} · ${p.label}`).not.toMatch(VERDICT);
    }
  });

  it("keep the reveal after you decide as it was", () => {
    const by = (t: string, id: string) => items.find((i) => i.title === t)!.parts.find((p) => p.id === id)!.look!;
    expect(by("Project cost summary", "to").found).toBe("Rowan Tate, director of Tate Joinery: your client, and the right Rowan.");
    expect(by("Project cost summary", "file").found).toMatch(/^A third tab is hidden: Staff rates/);
    expect(by("Budget draft for a second look", "file").found).toMatch(/nothing hidden\.$/);
  });

  it("ask the same of every workbook, hidden tab or not", () => {
    const books = looks.filter(({ p }) => p.id === "file" && /[.]xlsx\b/.test(p.value));
    expect(books.length).toBe(2);
    expect(new Set(books.map(({ look }) => look.action)).size).toBe(1);
  });

  it("offer the same look on both shares, fine or not", () => {
    const shares = items.filter((i) => i.kind === "share");
    expect(shares.length).toBe(2);
    for (const s of shares) expect(s.parts.find((p) => p.id === "access")?.look?.action, s.title).toBe("Check who it opens for");
  });
});
