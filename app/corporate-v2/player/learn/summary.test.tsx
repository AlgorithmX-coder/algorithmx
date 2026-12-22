import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { LearnCard } from "@/app/ai-cleared/engine/types";
import { Card } from "./Learn";
import { cardWeight } from "../screens";
import { getAwarenessModule } from "@/app/cyber-awareness/manifests/index";

/* UAT 12-22, whole course: a short hand-written "In short" line at the top
 * of a long Learn card (owner: no live AI). Optional, so AI Cleared and AI
 * Fluent cards, which set none, render exactly as before. */

/* Learn.tsx reaches the tools, which load next/font: only Next runs it. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});

const t = (s: string) => s;
const CASE: LearnCard = {
  title: "Example case, 2025",
  tint: "crit",
  body: "A short hook.",
  summary: "One sentence that says what happened.",
  detail: "The long account of what happened, as reported.",
  sources: [{ label: "A report", href: "https://example.com/report" }],
};

describe("the In short line on a Learn card", () => {
  it("shows the summary, labelled, above the detail", () => {
    const html = renderToStaticMarkup(<Card c={CASE} t={t} layout="row" />);
    expect(html).toContain('class="cvp-card-sum"');
    expect(html).toContain("In short");
    expect(html.indexOf("One sentence that says what happened.")).toBeLessThan(html.indexOf("The long account"));
  });

  it("leaves a card without one exactly as it was", () => {
    const { summary: _drop, ...plain } = CASE;
    void _drop;
    const html = renderToStaticMarkup(<Card c={plain} t={t} layout="grid" />);
    expect(html).not.toContain("cvp-card-sum");
    expect(html).not.toContain("In short");
  });

  it("counts the line in the card's weight, so a screen still splits when it must", () => {
    const { summary: _drop, ...plain } = CASE;
    void _drop;
    expect(cardWeight(CASE)).toBeGreaterThan(cardWeight(plain) + CASE.summary!.length);
  });
});

describe("Cyber Awareness summaries", () => {
  const cards = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) =>
    getAwarenessModule(n)!.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []).map((c) => ({ n, c })) : [])),
  );
  const summed = cards.filter(({ c }) => c.summary);

  it("sit on long cards that have a detail to summarise", () => {
    expect(summed.length).toBeGreaterThan(0);
    for (const { c } of summed) expect(c.detail, c.title).toBeTruthy();
  });

  it("are short, plain and end cleanly", () => {
    for (const { c } of summed) {
      const s = c.summary!;
      expect(s.split(/\s+/).length, c.title).toBeLessThanOrEqual(25);
      expect(s, c.title).toMatch(/[.]$/);
      expect(s, c.title).not.toMatch(/\u2014|\bfirm\b/i);
    }
  });

  it("include every long real case the course reports", () => {
    const titles = summed.map(({ c }) => c.title);
    for (const want of ["Marks & Spencer, 2025", "Arup, 2024", "Uber, 2022", "The British Library, 2023", "Synnovis, 2024"]) expect(titles).toContain(want);
    for (const want of ["Police Service of Northern Ireland, 2023", "Central YMCA, 2024", "UK losses, 2025", "WPP, 2024", "Ferrari, 2024", "One phish, many inboxes"]) expect(titles).toContain(want);
  });
});
