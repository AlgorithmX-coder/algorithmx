import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* A Prove item that shows a window: on a phone its question is shown above
 * the window too, hidden from screen readers so it is heard once, from the
 * coach. On a laptop the copy is not shown. */
const src = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");
const player = src("app/corporate-v2/player/Player.tsx");
const css = src("app/corporate-v2/player/player.css");

describe("the question above a Prove window on a phone", () => {
  it("is a copy the screen reader skips, with the stem and any scenario", () => {
    const ask = player.slice(player.indexOf('<div className="cvp-sim-ask"'), player.indexOf("<BrowserFrame", player.indexOf('<div className="cvp-sim-ask"')));
    expect(ask).toContain('aria-hidden="true"');
    expect(ask).toContain("{t(q.stem)}");
    expect(ask).toContain("{t(q.scenario)}");
  });

  it("leaves the coach's own question and options in place", () => {
    expect(player).toContain('{sim && <p className="cvp-coach-stem">{t(q.stem)}</p>}');
    expect(player).toMatch(/\{sim && \(\s*\/\* a simulated screen fills the main card, so its answers stay here \*\/\s*<div className="cvp-opts"/);
  });

  it("shows only on an AI Cleared or AI Fluent phone", () => {
    expect(css).toMatch(/^\.cvp-sim-ask \{ display: none; \}$/m);
    const phone = css.slice(css.indexOf(".cvp-sim-ask { display: none; }"));
    const block = phone.slice(phone.indexOf("@media (max-width: 1080px)"), phone.indexOf("}\n}") + 3);
    expect(block).toContain('.cv2[data-look="cleared"] .cvp-sim-ask,\n  .cv2[data-look="fluent"] .cvp-sim-ask { display: block;');
    expect(block).not.toMatch(/data-look="awareness"/);
  });
});
