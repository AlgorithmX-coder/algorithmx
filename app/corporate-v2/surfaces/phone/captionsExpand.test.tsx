import { describe, expect, it } from "vitest";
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
