import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { markArt, markBox, sparkPath } from "./chip";
import CyberLattice, { LATTICE } from "./CyberLattice";
import WorkDesk from "./WorkDesk";

const marks = [CyberLattice, WorkDesk];

describe("homepage subject marks", () => {
  it("fill the homepage's 72px icon slot with the family's 11/38 corner", () => {
    expect(markBox(72)).toMatchObject({ width: 72, height: 72, borderRadius: 21 });
    expect(markArt(72)).toBe(56);
  });

  it("are decoration only: an aria-hidden span holding an svg, at the size asked", () => {
    for (const Mark of marks) {
      const html = renderToStaticMarkup(<Mark size={72} />);
      expect(html).toMatch(/^<span[^>]*aria-hidden="true"[^>]*><svg /);
      expect(html).toContain("width:72px;height:72px");
    }
  });

  it("give every gradient and clip an id of its own, so two on a page never clash", () => {
    for (const Mark of marks) {
      const html = renderToStaticMarkup(<><Mark /><Mark /></>);
      const found = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
      expect(found.length).toBeGreaterThan(0);
      expect(new Set(found).size).toBe(found.length);
      for (const f of found) expect(html).toContain(`url(#${f})`);
    }
  });

  it("light exactly one lattice cell at the centre, with six around it", () => {
    expect(LATTICE.filter((c) => c.ring === 0)).toHaveLength(1);
    expect(LATTICE.filter((c) => c.ring === 1)).toHaveLength(6);
  });

  it("draw a closed four-point spark", () => {
    expect(sparkPath(5)).toMatch(/^M0 -5 .* Z$/);
  });
});
