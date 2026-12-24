import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { holderSize } from "./holderSize";

/* A long name ran under the seal beside it on the on-screen certificate.
 * The name's box stops short of the seal and a long name steps down a size
 * (the Night foil certificate, night-certificate.css, .nfc-name). */
const css = readFileSync("app/components/certificate/night-certificate.css", "utf8").replace(/\r\n/g, "\n");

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
    /* the text column ends 300 units from the right, the seal box starts 262 in */
    expect(css).toContain(".nfc-in{position:absolute;inset:calc(18 * var(--u));padding:calc(44 * var(--u)) calc(300 * var(--u))");
    expect(css).toContain(".nfc-sealbox{position:absolute;right:calc(62 * var(--u));top:calc(150 * var(--u));width:calc(200 * var(--u))");
    expect(css).toMatch(/\.nfc-name\{[^}]*overflow-wrap:anywhere/);
    for (const s of ["m", "l", "xl"]) expect(css).toMatch(new RegExp(`\\.nfc-name\\[data-size="${s}"\\]\\{font-size:`));
    const tsx = readFileSync("app/components/certificate/NightCertificate.tsx", "utf8");
    expect(tsx).toContain('data-size={heroes ? undefined : holderSize(sheet.holder)}');
  });
});
