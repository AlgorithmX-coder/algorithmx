import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DeskClick from "./DeskClick";
import FluentSpark from "./FluentSpark";
import AwarenessRadar from "./AwarenessRadar";
import ClearedChip from "./ClearedChip";
import { chipArt, chipBox, isSmallChip } from "./chip";

describe("course chips", () => {
  it("size the chip like the Cyber Secured shield: corner 11/38, art at 78%", () => {
    expect(chipBox(38)).toMatchObject({ width: 38, height: 38, borderRadius: 11 });
    expect(chipBox(34).borderRadius).toBe(10);
    expect(chipArt(34)).toBe(27);
    expect(isSmallChip(20)).toBe(true);
    expect(isSmallChip(21)).toBe(false);
  });

  it("are decoration only, so screen readers skip them", () => {
    for (const C of [DeskClick, FluentSpark, AwarenessRadar, ClearedChip]) {
      expect(renderToStaticMarkup(<C />)).toContain('aria-hidden="true"');
    }
  });

  it("give each radar lens a clip id of its own, so two on one page never clash", () => {
    const html = renderToStaticMarkup(
      <>
        <AwarenessRadar />
        <AwarenessRadar size={16} />
      </>,
    );
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(html).toContain(`url(#${id})`);
  });

  it("keep twelve pins on the AI chip, and eight at 20px and under", () => {
    const pins = (html: string) => html.match(/xcm-c-pin/g)?.length ?? 0;
    expect(pins(renderToStaticMarkup(<ClearedChip size={34} />))).toBe(12);
    expect(pins(renderToStaticMarkup(<ClearedChip size={20} />))).toBe(8);
  });

  it("draw the spark and the blip in every size", () => {
    expect(renderToStaticMarkup(<FluentSpark size={16} />)).toContain("xcm-f-sp");
    expect(renderToStaticMarkup(<AwarenessRadar size={16} />)).toContain("xcm-a-blip");
    expect(renderToStaticMarkup(<AwarenessRadar size={16} />)).not.toContain('r="9"');
  });
});
