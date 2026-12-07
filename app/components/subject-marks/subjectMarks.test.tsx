import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SUBJECT_MARKS, parseMarks, type MarkId } from "./index";
import { markArt, markBox, sparkPath } from "./chip";
import { LATTICE } from "./Lattice";
import { BLIPS } from "./Radar";

const ids = Object.keys(SUBJECT_MARKS) as MarkId[];

describe("subject mark candidates", () => {
  it("fill the homepage's 72px icon slot with the family's 11/38 corner", () => {
    expect(markBox(72)).toMatchObject({ width: 72, height: 72, borderRadius: 21 });
    expect(markArt(72)).toBe(56);
  });

  it("are decoration only and draw their chip at the size asked", () => {
    for (const id of ids) {
      const { Mark } = SUBJECT_MARKS[id];
      const html = renderToStaticMarkup(<Mark size={72} />);
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain("width:72px;height:72px");
    }
  });

  it("give every gradient, mask and clip an id of its own, so two on a page never clash", () => {
    for (const id of ids) {
      const { Mark } = SUBJECT_MARKS[id];
      const html = renderToStaticMarkup(<><Mark /><Mark /></>);
      const found = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(found).size).toBe(found.length);
      for (const f of found) expect(html).toContain(`url(#${f})`);
    }
  });

  it("read ?marks= into one pick per card and ignore anything else", () => {
    expect(parseMarks("C1,W1")).toEqual({ cyber: "C1", work: "W1" });
    expect(parseMarks("w3")).toEqual({ work: "W3" });
    expect(parseMarks("C2,C3,X9")).toEqual({ cyber: "C2" });
    expect(parseMarks(null)).toEqual({});
  });

  it("light exactly one lattice cell at the centre, with six around it", () => {
    expect(LATTICE.filter((c) => c.ring === 0)).toHaveLength(1);
    expect(LATTICE.filter((c) => c.ring === 1)).toHaveLength(6);
  });

  it("time each radar blip to the moment the sweep reaches it", () => {
    expect(BLIPS.map((b) => b.delay)).toEqual(["-4.028s", "-1.736s"]);
  });

  it("draw a closed four-point spark", () => {
    expect(sparkPath(5)).toMatch(/^M0 -5 .* Z$/);
  });
});
