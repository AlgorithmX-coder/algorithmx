import { describe, expect, it } from "vitest";
import { getAwarenessModule } from "./index";

/* UAT 12-22, whole course: the long real-case cards in Modules 5 to 8
 * carry a hand-written "In short" line, led by the key figure. */

const cards = [5, 6, 7, 8].flatMap((n) => getAwarenessModule(n)!.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : [])));

describe("Cyber Awareness Modules 5 to 8: In short lines", () => {
  it("sit on every long real case", () => {
    const titles = cards.filter((c) => c.summary).map((c) => c.title);
    for (const want of ["Police Service of Northern Ireland, 2023", "Central YMCA, 2024", "Data gone to the wrong place", "UK losses, 2025", "Call a number you already hold", "WPP, 2024", "Ferrari, 2024", "One phish, many inboxes"]) expect(titles).toContain(want);
  });

  it("keep each case's headline figure on the card", () => {
    const text = (title: string) => {
      const c = cards.find((x) => x.title === title)!;
      return `${c.summary} ${c.detail}`;
    };
    expect(text("Police Service of Northern Ireland, 2023")).toMatch(/9,483[\s\S]*£750,000|£750,000[\s\S]*9,483/);
    expect(text("Central YMCA, 2024")).toMatch(/£7,500/);
    expect(text("Central YMCA, 2024")).toMatch(/£300,000/);
    expect(text("UK losses, 2025")).toMatch(/£41\.3m/);
  });
});
