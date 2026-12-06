import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DeskLockup, DeskTile, DESK_READY_BLUE } from "./DeskLogo";
import { DeskWordmark } from "./DeskHeader";

describe("Desk Ready logo", () => {
  it("draws the tile with a gradient id of its own, so two tiles never clash", () => {
    const html = renderToStaticMarkup(
      <>
        <DeskTile />
        <DeskTile size={16} />
      </>,
    );
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(html).toContain(`url(#${id})`);
  });

  it("draws the tick and desk line heavier at small sizes", () => {
    expect(renderToStaticMarkup(<DeskTile size={16} />)).toContain('stroke-width="4.6"');
    expect(renderToStaticMarkup(<DeskTile size={30} />)).toContain('stroke-width="4"');
  });

  it("reads Desk Ready, with the by AlgorithmX byline", () => {
    const html = renderToStaticMarkup(<DeskLockup />);
    expect(html).toMatch(new RegExp("Desk <span[^>]*>Ready</span>"));
    expect(html).toContain("AlgorithmX");
  });

  it("keeps the wordmark's ink working on dark and light pages", () => {
    const dark = renderToStaticMarkup(<DeskWordmark />);
    const light = renderToStaticMarkup(<DeskWordmark ink="#0e1626" />);
    expect(dark).toContain(DESK_READY_BLUE.dark);
    expect(light).toContain(DESK_READY_BLUE.light);
    expect(light).toContain("color:#0e1626");
  });
});
