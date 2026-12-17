import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LONG_PRESS_MS } from "./excel/Excel";

/* Cyber Awareness (and AI Cleared Module 5) on a phone: the windows that
 * ran off a 360 or 390 screen. Every rule sits inside a container query on
 * the window's own width, so a computer-width window is untouched. These
 * tests pin the rules and keep them inside their queries. */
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

describe("the Teams meeting window", () => {
  const css = src("app/corporate-v2/surfaces/teamscall/teamscall.css");
  const narrow = block(css, "@container tmc (max-width: 600px)");
  it("keeps Leave on the first row and the controls in equal cells under it", () => {
    expect(narrow).toMatch(/grid-auto-columns: minmax\(0, ?1fr\)/);
    expect(narrow).toContain(".tmc-body");
  });
  it("leaves the stage at full size beside the participant list on a wide window", () => {
    expect(css.replace(narrow, "")).not.toMatch(/\.tmc-gal \{[^}]*min-height: 120px/);
  });
  it("measures the self preview, so the gallery keeps room for it at any size", () => {
    const s = src("app/corporate-v2/surfaces/teamscall/Meeting.tsx");
    expect(s).toContain("const SELF_H = (self.h || 104) + 16;");
    expect(s).toContain("const SELF_W = (self.w || 184) + 16;");
  });
});

describe("Ledgerwell and the Edge flyouts", () => {
  it("stacks each table row and keeps the status chip off the date and the buttons", () => {
    const css = src("app/corporate-v2/surfaces/web/finance.css");
    const narrow = block(css, "@container fin (max-width: 560px)");
    expect(narrow).toMatch(/\.fin-main > \* \{\s*flex-shrink: 0;/);
    expect(narrow).toMatch(/\.fin \.fin-table \.wide \{\s*display: none;/);
    expect(css).toMatch(/\.fin \{[^}]*container: finapp \/ inline-size/);
  });
  it("keeps a flyout inside the browser window", () => {
    const css = src("app/corporate-v2/surfaces/web/edge.css");
    expect(css).toMatch(/\.edx \{[^}]*container: edx \/ inline-size/);
    expect(block(css, "@container edx (max-width: 560px)")).toMatch(/\.edx-fly \{[^}]*left: 8px;[^}]*right: 8px !important;/);
  });
});

describe("the OneDrive share dialog", () => {
  it("wraps a row rather than squeeze the person's name beside the External badge", () => {
    const css = src("app/corporate-v2/surfaces/web/share.css");
    const narrow = block(css, "@container shr (max-width: 560px)");
    expect(css).toContain(".shr { container: shr / inline-size; }");
    expect(narrow).toMatch(/\.shr-row \{[^}]*flex-wrap: wrap/);
    expect(narrow).toMatch(/\.shr-row > \.shr-rel \{ flex: 0 0 100%; \}/);
    expect(narrow).toMatch(/\.shr-rolemenu\.right \{ left: 0; right: auto; \}/);
    expect(narrow).toMatch(/\.shr-name \{[^}]*min-width: 5em/);
    expect(narrow).toMatch(/\.shr-dlg \{[^}]*max-height: calc\(100% - 16px\);[^}]*overflow-y: auto/);
  });
});

describe("Teams in the inbox", () => {
  const css = src("app/corporate-v2/inbox/teams.css");
  it("holds the report dialog inside the window", () => {
    expect(block(css, ".ibt-modal {")).toContain("grid-template-columns: minmax(0, 1fr);");
  });
  it("gives the message the compose box's full width, the tools under it", () => {
    const narrow = block(css, "beside four icons. */\n@container ibt (max-width: 500px)");
    expect(narrow).toMatch(/\.ibt-box \{[^}]*flex-wrap: wrap/);
    expect(narrow).toMatch(/\.ibt-box-input \{[^}]*flex: 1 1 100%;[^}]*min-width: 0/);
  });
});

describe("Outlook's title bar on a phone", () => {
  it("keeps the app name its own width, so the search box never covers it", () => {
    const css = src("app/corporate-v2/inbox/outlook.css");
    expect(block(css, "@container ibo (max-width: 480px)")).toMatch(/\.ibo-tb-left \{\s*flex: none;/);
  });
});

describe("Excel's sheet tabs on a touch screen", () => {
  const s = src("app/corporate-v2/surfaces/excel/Excel.tsx");
  it("opens the tab's menu on a press and hold, as a right-click does", () => {
    expect(LONG_PRESS_MS).toBe(500);
    expect(s).toMatch(/onPointerDown=\{[\s\S]{0,200}startPress\(e, i\)/);
    expect(s).toContain("onPointerMove={movePress}");
    expect(s).toContain("onPointerUp={endPress}");
    expect(s).toContain("onPointerCancel={endPress}");
  });
  it("leaves the mouse to its own right-click", () => {
    expect(s).toMatch(/const startPress = [^\n]*\n\s*if \(e\.pointerType === "mouse"\) return;/);
  });
  it("keeps the browser's own callout off the tab, and the Unhide dialog inside the window", () => {
    const css = src("app/corporate-v2/surfaces/excel/excel-x.css");
    expect(block(css, ".w11 .xl-stab {")).toContain("-webkit-touch-callout: none;");
    expect(block(css, ".xlx-dlg {")).toContain("max-width: calc(100% - 16px);");
  });
  it("is in the step's wording", () => {
    expect(src("app/corporate-v2/modules/cyber-m5/Outbox.tsx")).toContain("right-click a sheet tab, or press and hold it.");
  });
});

describe("Module 4's laptop on a phone", () => {
  it("steps the toasts aside while the coach asks about something else", () => {
    const css = src("app/corporate-v2/modules/cyber-m4/cyber-m4.css");
    expect(block(css, ".cm4-laptop {")).toContain("container: cm4l / inline-size;");
    expect(block(css, "@container cm4l (max-width: 600px)")).toMatch(/\.cm4-laptop\[data-aside\] \.wx-toasts \{\s*display: none;/);
    const tsx = src("app/corporate-v2/modules/cyber-m4/Laptop.tsx");
    expect(tsx).toContain('data-aside={show && show.thing !== "chat" && show.thing !== "restart" ? "" : undefined}');
  });
  it("gives the browser pop-up the whole page, inside the window", () => {
    const narrow = block(src("app/corporate-v2/modules/cyber-m4/cyber-m4.css"), "@container cm4l (max-width: 600px)");
    expect(narrow).toMatch(/\.cm4-laptop \.cm4-edge \.fup-veil \{\s*padding-right: 20px;\s*grid-template-columns: minmax\(0, 1fr\);/);
  });
});

describe("the taskbar on a 360 phone", () => {
  it("narrows the app buttons so the last app clears the VPN icon and the clock", () => {
    const css = src("app/corporate-v2/inbox/desktop.css");
    expect(block(css, "@container ibscreen (max-width: 380px)")).toMatch(/\.ibw-tbb \{\s*width: 36px;/);
    expect(block(css, ".ibw-tbb {")).toContain("width: 40px;");
  });
});
