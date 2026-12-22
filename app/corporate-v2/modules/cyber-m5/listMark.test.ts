import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { practisesOf, resolveTrack, type OutboxPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_5 } from "@/app/cyber-awareness/manifests/module5";
import { listMark } from "./logic";

/* UAT 12-22, Module 5 practice 2: the tester sent the holiday email as it
 * was, on purpose, and the list still showed a green tick. A wrong call
 * now shows a cross; a right one keeps the tick. */
const items = (practisesOf(resolveTrack(AWARENESS_MODULE_5, "general").block)[0] as OutboxPractise).items;
const holiday = items.findIndex((i) => i.title === "Opening hours over the holidays");
const letter = items.findIndex((i) => !i.fault?.length && i.kind === "email");

describe("the outbox list's marks", () => {
  it("crosses the tester's call: the holiday email sent as it was", () => {
    expect(listMark(items[holiday], { act: "send" }, false)).toBe("done miss");
  });
  it("ticks the right call: the To or Bcc line fixed", () => {
    expect(listMark(items[holiday], { act: "fix", part: "bcc" }, false)).toBe("done");
    expect(listMark(items[holiday], { act: "fix", part: "to" }, true)).toBe("done");
  });
  it("crosses a fine item held back, and ticks it sent", () => {
    expect(listMark(items[letter], { act: "fix", part: "to" }, false)).toBe("done miss");
    expect(listMark(items[letter], { act: "send" }, false)).toBe("done");
  });
  it("rings the open item and leaves the rest blank until decided", () => {
    expect(listMark(items[holiday], undefined, true)).toBe("now");
    expect(listMark(items[holiday], undefined, false)).toBe("");
  });
  it("draws the cross in the shell's list style", () => {
    const css = readFileSync("app/corporate-v2/shell/v2.css", "utf8");
    expect(css).toMatch(/\.cv2-list li\.done\.miss::before \{[^}]*var\(--cv2-crit\)/);
  });
});

describe("the holiday email's label (UAT 12-22)", () => {
  it("is PUBLIC: an opening-hours notice for 40 outside clients is not INTERNAL", () => {
    expect(items[holiday].cls).toBe("P");
    /* The lesson is the To line, not the message. */
    expect(items[holiday].why).toMatch(/The message is harmless; the list is not/);
  });
});
