import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { WinCaps } from "./Desktop";

/* A maximised window's caption buttons: drawn only by default (every app
 * that has always drawn them stays the same), working when the caller
 * gives Minimise or Close something to do (UAT 12-22: Excel in the Module 5
 * outbox). */
describe("WinCaps", () => {
  it("stays a drawing when nothing is passed", () => {
    const html = renderToStaticMarkup(<WinCaps />);
    expect(html).toMatch(/^<div class="ibw-caps" aria-hidden="true">/);
    expect(html).not.toContain('role="button"');
    expect(html.match(/data-sim-label="(Minimise|Maximise|Close)"/g)).toHaveLength(3);
  });

  it("makes Minimise and Close real buttons when given", () => {
    const html = renderToStaticMarkup(<WinCaps onMinimise={() => {}} onClose={() => {}} />);
    expect(html).toMatch(/^<div class="ibw-caps">/);
    expect(html).toMatch(/role="button"[^>]*aria-label="Minimise"/);
    expect(html).toMatch(/data-cap="close" role="button"[^>]*aria-label="Close"/);
    /* Maximise does nothing, so it is not offered as a button. */
    expect(html).toMatch(/aria-hidden="true" data-sim-label="Maximise"/);
  });
});
