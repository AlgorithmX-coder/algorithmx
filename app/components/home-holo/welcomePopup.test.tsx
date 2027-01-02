import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import WelcomePopup, { POPUP_COPY } from "./WelcomePopup";

const html = renderToStaticMarkup(<WelcomePopup />);

describe("homepage welcome pop-up", () => {
  it("is a labelled dialog that starts shut", () => {
    expect(html).toMatch(/^<dialog[^>]* aria-labelledby="wpop-heading"/);
    expect(html).not.toMatch(/^<dialog[^>]* open/);
    expect(html).toContain(`id="wpop-heading"`);
  });

  it("sends its one button to the courses section and has a named close button", () => {
    expect(html).toContain(`href="#subjects"`);
    expect(html).toContain(`aria-label="${POPUP_COPY.close}"`);
  });

  it("carries no price, number or hurry", () => {
    const words = Object.values(POPUP_COPY).join(" ");
    expect(words).not.toMatch(/[£\d]|only|left|hurry|ends|last chance|today/i);
    expect(words).not.toMatch(/[—·]/);
  });
});
