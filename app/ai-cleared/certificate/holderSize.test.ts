import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { holderSize } from "./holderSize";

/* A long name ran under the seal beside it on the on-screen certificate.
 * The name's box now stops short of the seal and a long name steps down a
 * size (light-table.css, .holder). */
const css = readFileSync("app/ai-cleared/certificate/light-table.css", "utf8").replace(/\r\n/g, "\n");

describe("the holder's name beside the seal", () => {
  it("keeps the full size for an ordinary name", () => {
    expect(holderSize("Sam Patel")).toBeUndefined();
    expect(holderSize("Hannah Whitworth")).toBeUndefined();
  });
  it("steps down for a long name, longest smallest", () => {
    expect(holderSize("Hannah Whitworth-Castellanos")).toBe("m");
    expect(holderSize("Maria Fernanda Whitworth-Castellanos Diaz")).toBe("xl");
    expect(holderSize("Alexandra Whitworth-Castellanos Okafor")).toBe("l");
    expect(holderSize("Maria Fernanda Alejandra Whitworth-Castellanos de la Cruz Ruiz")).toBe("xl");
  });
  it("counts an accented letter once, however it is stored", () => {
    const composed = "Zoë Ångström-Núñez";
    const decomposed = composed.normalize("NFD");
    expect(decomposed.length).toBeGreaterThan(composed.length);
    expect(holderSize(decomposed)).toBe(holderSize(composed));
  });
  it("stops the name's box short of the seal, and sizes each step", () => {
    expect(css).toContain(".lt-sheet .lt-seal{position:absolute;right:1.2cqw;top:10.5cqw;width:12cqw;height:12cqw}");
    expect(css).toContain(".lt-sheet .holder{max-width:calc(100% - 15cqw);overflow-wrap:anywhere;text-wrap:balance}");
    for (const s of ["m", "l", "xl"]) expect(css).toMatch(new RegExp(`\\.holder\\[data-size="${s}"\\]\\{font-size:`));
    const tsx = readFileSync("app/ai-cleared/certificate/LightTable.tsx", "utf8");
    expect(tsx).toContain('<div className="holder" data-size={holderSize(p.holder)}>{p.holder}</div>');
  });
});
