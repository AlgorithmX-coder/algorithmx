import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { DESK_SIDE_MAX, DeskSwitch, freshSide, sideInFront } from "./deskSide";

/* Cyber Awareness on a phone: the desk and the iPhone side by side left
 * Outlook 88px wide at 390. A narrow screen now shows one at a time with a
 * two-way switch; these tests pin the rule and its wiring. */
const src = (f: string) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const block = (s: string, query: string) => {
  const at = s.indexOf(query);
  expect(at, query).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = s.indexOf("{", at); i < s.length; i++) {
    if (s[i] === "{") depth++;
    if (s[i] === "}" && --depth === 0) return s.slice(at, i + 1);
  }
  return "";
};

describe("the side in front", () => {
  it("is the side the step needs", () => {
    expect(sideInFront("phone", 3, null)).toBe("phone");
    expect(sideInFront("computer", 3, null)).toBe("computer");
  });
  it("is the learner's own pick during that step", () => {
    expect(sideInFront("computer", 3, { step: 3, side: "phone" })).toBe("phone");
  });
  it("goes back to the step's side when a new step starts", () => {
    expect(sideInFront("phone", 4, { step: 3, side: "computer" })).toBe("phone");
  });
});

describe("the dot for something new", () => {
  it("marks the other side only", () => {
    expect(freshSide("computer", { phone: true })).toBe("phone");
    expect(freshSide("phone", { phone: true })).toBe(null);
    expect(freshSide("phone", { computer: true, phone: true })).toBe("computer");
    expect(freshSide("computer", {})).toBe(null);
  });
});

describe("the switch", () => {
  it("names both sides, presses the one in front, and says which has something new", () => {
    const html = renderToStaticMarkup(<DeskSwitch side="computer" onSide={() => {}} fresh={{ phone: true }} />);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Computer</);
    expect(html).toMatch(/aria-pressed="false"[^>]*data-fresh="true"[^>]*>Phone<i class="ibx-switch-dot"/);
    expect(html).toContain('<span class="ibx-sr">, something new</span>');
    expect(html).toContain('role="group" aria-label="Show"');
  });
  it("can rename a side", () => {
    const html = renderToStaticMarkup(<DeskSwitch side="phone" onSide={() => {}} labels={{ computer: "Photo" }} />);
    expect(html).toContain(">Photo<");
  });
});

describe("the narrow rule in inbox.css", () => {
  const css = src("app/corporate-v2/inbox/inbox.css");
  it("names the screen as a container", () => {
    expect(css).toMatch(/\.ibx-screen \{[^}]*container: ibx \/ size;/);
  });
  it("shows one side at a time at or under the width, with the switch", () => {
    const b = block(css, `@container ibx (max-width: ${DESK_SIDE_MAX}px)`);
    expect(b).toMatch(/\.ibx-switch \{\s*position: absolute;[^}]*display: flex;/);
    expect(b).toMatch(/\.ibx-screen\[data-side="phone"\] > \.ibx-monitor,\s*\.ibx-screen\[data-side="phone"\] > \.cm8-scene,\s*\.ibx-screen\[data-side="computer"\] > \.ibx-phone \{\s*display: none;/);
  });
  it("hides the switch on a wide screen and leaves the side by side layout alone", () => {
    const outside = css.replace(block(css, `@container ibx (max-width: ${DESK_SIDE_MAX}px)`), "");
    expect(outside).toMatch(/\.ibx-switch \{\s*display: none;\s*\}/);
    expect(outside).not.toMatch(/\[data-side/);
  });
});

describe("every practice with the desk and the iPhone", () => {
  const files = [
    "app/corporate-v2/inbox/Inbox.tsx",
    "app/corporate-v2/modules/cyber-m1/MomentsPractice.tsx",
    "app/corporate-v2/modules/cyber-m6/Payments.tsx",
    "app/corporate-v2/modules/cyber-m8/ReportsPractice.tsx",
  ];
  it.each(files)("%s puts the switch on its screen and says which side is in front", (f) => {
    const s = src(f);
    expect(s).toMatch(/className="ibx-screen[^"]*"[^>]*data-side=\{sides\.side\}/);
    expect(s).toContain("{sides.sw}");
    expect(s).toContain("useDeskSwitch(");
  });
  it("covers every screen that draws the iPhone beside the desk", () => {
    const all = ["app/corporate-v2/inbox/Inbox.tsx", ...files.slice(1), "app/corporate-v2/modules/cyber-m5/Outbox.tsx", "app/corporate-v2/modules/cyber-m2/TellsLearn.tsx", "app/corporate-v2/modules/fluent-learn/office.tsx"];
    for (const f of all) {
      const s = src(f);
      if (s.includes('className="ibx-phone')) expect(files, f).toContain(f);
    }
  });
});

/* Module 3 draws its own screen (.cm3): at 09:03 the iPhone covered the
 * laptop's sign-in number. It now has the same switch, and the iPhone
 * side repeats the number while the sign-in waits. */
describe("Module 3's laptop and iPhone", () => {
  const tsx = src("app/corporate-v2/modules/cyber-m3/PhonePractice.tsx");
  const css = src("app/corporate-v2/modules/cyber-m3/cyber-m3.css");
  it("puts the switch on its screen and says which side is in front", () => {
    expect(tsx).toMatch(/className="cm3"[^>]*data-side=\{sides\.side\}/);
    expect(tsx).toContain("{sides.sw}");
    expect(tsx).toContain("useDeskSwitch(desk ? \"computer\" : \"phone\"");
    expect(css).toMatch(/\.cm3 \{[^}]*container: ibx \/ size;/);
  });
  it("shows one side at a time at the same width as the other practices", () => {
    const b = block(css, `@container ibx (max-width: ${DESK_SIDE_MAX}px)`);
    expect(b).toMatch(/\.cm3\[data-side="computer"\] \.cm3-phone \{\s*display: none;/);
    expect(b).toMatch(/\.cm3\[data-side="phone"\] \.cm3-peek \{[^}]*display: flex;/);
    expect(css.replace(b, "")).not.toMatch(/\[data-side/);
  });
  /* On the iPhone side the laptop is hidden, so the strip is the only place
   * a screen reader can find the number: it is not aria-hidden. */
  it("repeats the laptop's number on the iPhone side, read out, and hidden on a wide screen", () => {
    expect(tsx).toMatch(/className="cm3-peek">[\s\S]{0,80}\{number\}/);
    expect(tsx).not.toMatch(/className="cm3-peek"[^>]*aria-hidden/);
    expect(block(css, ".cm3-peek {")).toContain("display: none;");
  });
});
