import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import StagesPick from "./StagesPick";

/* No DOM in this repo's vitest, so the ticks are checked as markup. */
const draw = (value: ("PRIMARY" | "SECONDARY" | "COLLEGE")[]) =>
  renderToStaticMarkup(<StagesPick id="t" value={value} onChange={() => {}} />);

describe("StagesPick", () => {
  it("shows three ticks, each with the courses it opens", () => {
    const html = draw([]);
    expect(html.match(/type="checkbox"/g)).toHaveLength(3);
    expect(html).toContain("Primary<small>Cyber Heroes</small>");
    expect(html).toContain("Secondary<small>Cyber Explorers and Cyber Ops</small>");
    expect(html).toContain("College and university<small>Cyber Ops and Cyber Pro</small>");
  });

  it("asks for at least one while none is ticked", () => {
    expect(draw([])).toContain("Tick at least one.");
    expect(draw(["SECONDARY"])).not.toContain("Tick at least one.");
  });

  it("ticks exactly the stages it is given", () => {
    const html = draw(["PRIMARY", "COLLEGE"]);
    expect(html.match(/checked=""/g)).toHaveLength(2);
    expect(html).toMatch(/checked="" value="PRIMARY"/);
    expect(html).toMatch(/checked="" value="COLLEGE"/);
    expect(html).not.toMatch(/checked="" value="SECONDARY"/);
  });
});
