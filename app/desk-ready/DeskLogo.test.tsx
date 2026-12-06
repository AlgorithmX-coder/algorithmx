import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DeskLockup, DeskTile, DESK_READY_BLUE } from "./DeskLogo";
import { DeskWordmark } from "./DeskHeader";

describe("Desk Ready logo", () => {
  it("draws the click mark: a ringed tick, a ripple and a pointer on a night chip", () => {
    const html = renderToStaticMarkup(<DeskTile />);
    expect(html).toContain("xcm-desk");
    expect(html).toContain("xcm-d-tick");
    expect(html).toContain("xcm-d-rip");
    expect(html).toContain("xcm-d-ptr");
    expect(html).toContain("width:30px");
  });

  it("drops the ripple and draws heavier at small sizes", () => {
    const small = renderToStaticMarkup(<DeskTile size={16} />);
    expect(small).toContain("data-small");
    expect(small).not.toContain("xcm-d-rip");
    expect(small).toContain('stroke-width="5"');
    expect(renderToStaticMarkup(<DeskTile size={30} />)).toContain('stroke-width="3.4"');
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
