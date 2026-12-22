import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { InCall } from "./Call";

/* Tester, 22 Dec (Cyber Awareness Module 7): after End the call stayed on
 * screen while the reply came up, so End looked dead. A call just ended
 * shows "Call Ended", as iOS does, with no captions and its buttons out of
 * reach. Without `ended` the call screen is as before. */
const call = (ended?: boolean) =>
  renderToStaticMarkup(<InCall name="IT Service Desk" startAt={1} captions={[{ id: "c1", who: "IT Service Desk", text: "Hi, it is Dev." }]} ended={ended} />);

describe("an iPhone call just ended", () => {
  it("says Call Ended, marks the screen ended (the captions are hidden) and puts the buttons out of reach", () => {
    const html = call(true);
    expect(html).toContain("Call Ended");
    expect(html).toContain("data-ended");
    expect(html).toMatch(/class="iph-call-foot iph-call-foot-on" inert=""/);
  });
  it("is unchanged without it", () => {
    const html = call();
    expect(html).not.toContain("Call Ended");
    expect(html).toContain("00:01");
    expect(html).not.toContain("inert");
  });
});
