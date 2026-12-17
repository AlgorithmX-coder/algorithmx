import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TeamsRecapSurface } from "./Recap";

/* The recap marks which pane is in front for a phone-width window (the
 * CSS decides by width): the meeting, with a back arrow to the chat list,
 * and the meeting's row in the list brings it back. Only the Join, the
 * Copilot button and the tabs are never marked as extras. */
const render = (layout?: "main" | "window") =>
  renderToStaticMarkup(
    <TeamsRecapSurface
      me={{ name: "Hannah Cole" }}
      firmName="Marlow Fenwick LLP"
      meeting={{ title: "Month-end stand-up", when: "Today 09:00", seconds: 600, attendees: [{ name: "Sam" }] }}
      notes={[]}
      tasks={[]}
      transcript={[]}
      tool="copilot"
      layout={layout}
    />,
  );

describe("Teams recap, one pane at a time", () => {
  it("starts with the meeting in front and a back arrow to the chat list", () => {
    const html = render();
    expect(html).toContain('data-show="meet"');
    expect(html).toMatch(/<button type="button" class="tmr-ib tmr-back" title="Back to Chat" aria-label="Back to Chat">/);
  });

  it("lets the meeting's row in the list bring the meeting back", () => {
    expect(render()).toMatch(/class="ibt-row tmr-row" data-active="true" role="button" tabindex="0" aria-label="Open Month-end stand-up"/);
  });

  it("marks only the extra buttons as extras", () => {
    const html = render();
    expect(html.match(/tmr-extra/g)).toHaveLength(4);
    expect(html).not.toMatch(/tmr-join[^"]*tmr-extra|tmr-extra[^"]*tmr-join/);
  });

  it("has no back arrow or pane marking in the popped-out window", () => {
    const html = render("window");
    expect(html).not.toContain("data-show=");
    expect(html).not.toContain("tmr-back");
  });
});
