import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { InCall } from "./Call";

/* Tester, 22 Dec (Cyber Awareness): the Live Captions expand button did
 * nothing on the iPhone calls in Modules 1 and 8. Every call screen that
 * shows captions now has a working expand button, unless a screen turns it
 * off. */
const caps = [{ id: "c1", who: "Jamie", text: "Hi, it is Jamie on the service desk." }];

describe("the Live Captions expand button", () => {
  it("works on every call screen by default", () => {
    const html = renderToStaticMarkup(<InCall name="07700 900259" captions={caps} />);
    expect(html).toMatch(/<button[^>]*aria-label="Show all captions"/);
  });
  it("is drawn only when a screen turns it off", () => {
    const html = renderToStaticMarkup(<InCall name="07700 900259" captions={caps} expandableCaptions={false} />);
    expect(html).not.toContain("Show all captions");
    expect(html).toContain('class="iph-lc-btns" aria-hidden="true"');
  });
});

/* Tester, 24 Dec (Module 7): expanded, the captions window sat over the
 * call buttons and they showed through it. Expanded, it is solid; the
 * small window keeps its see-through look. */
describe("the expanded Live Captions window", () => {
  const css = readFileSync("app/corporate-v2/surfaces/phone/phone.css", "utf8").replace(/\r\n/g, "\n");
  const rule = (sel: string) => css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.[\]"=]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  it("is solid, in the same dark, with nothing blurred through", () => {
    const expanded = rule('.iph-lc-wrap[data-expanded="true"] .iph-lc');
    expect(expanded).toMatch(/background: rgb\(28, 28, 30\);/);
    expect(expanded).toMatch(/(^|\n)\s*backdrop-filter: none;/);
    expect(expanded).toMatch(/-webkit-backdrop-filter: none;/);
  });
  it("leaves the small window as it was", () => {
    const small = rule(".iph-lc");
    expect(small).toMatch(/background: rgba\(28, 28, 30, 0\.86\);/);
    expect(small).toMatch(/backdrop-filter: blur\(18px\);/);
  });
});
