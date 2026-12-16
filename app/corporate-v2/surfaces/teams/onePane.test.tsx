import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { TeamsSurface, type TeamsChat } from "./Teams";

/* Teams on a phone: the chat list left the open chat about 60px at 390.
 * A narrow Teams window now shows one pane at a time with a back arrow to
 * the list, the title bar's company name no longer runs under the search
 * box, and a narrow desk's taskbar no longer puts the clock over the apps.
 * These tests pin the rules and their wiring. */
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
const css = src("app/corporate-v2/inbox/teams.css");

const chat: TeamsChat = {
  id: "c1",
  who: { name: "Dan Okafor", address: "dan.okafor@marlowfenwick.example" },
  messages: [{ id: "m1", time: "09:20", lines: ["Morning!"] }],
};
const render = (openId: string | null) => renderToStaticMarkup(<TeamsSurface me={{ name: "Hana Lee" }} firmName="Marlow Fenwick LLP" chats={[chat]} openId={openId} />);

describe("the shared Teams surface on a phone", () => {
  it("puts the open chat in front, with a back arrow to the list", () => {
    const html = render("c1");
    expect(html).toContain('data-show="chat"');
    expect(html).toContain('aria-label="Back to Chat"');
  });
  it("shows the list when no chat is open", () => {
    expect(render(null)).toContain('data-show="list"');
  });
});

describe("the one-pane rule", () => {
  const narrow = block(css, "@container ibt (max-width: 700px) {\n  .ibt[data-show");
  it("hides the other pane only in a narrow window", () => {
    expect(narrow).toContain('.ibt[data-show="chat"] .ibt-list');
    expect(narrow).toContain('.ibt[data-show="list"] .ibt-conv');
    expect(narrow).toContain('.ibt[data-show="chat"] .ibt-back');
    const outside = css.replace(narrow, "");
    expect(outside).not.toContain("[data-show");
    expect(block(outside, ".ibt-back {")).toContain("display: none");
  });
  it("is wired into both Teams windows", () => {
    for (const f of ["app/corporate-v2/surfaces/teams/Teams.tsx", "app/corporate-v2/inbox/Teams.tsx"]) {
      const s = src(f);
      expect(s, f).toMatch(/data-show=\{/);
      expect(s, f).toContain('className="ibt-ibtn ibt-back"');
    }
  });
});

describe("the title bar", () => {
  it("hides the company name where it would run under the search box", () => {
    expect(block(css, "@container ibt (max-width: 960px)")).toContain(".ibt-me-org");
    expect(block(css, ".ibt-me-org {\n  max-width")).toContain("text-overflow: ellipsis");
  });
  it("puts the search box in the row on a phone-width window", () => {
    expect(block(css, "@container ibt (max-width: 500px)")).toMatch(/\.ibt-search \{[^}]*position: static/);
  });
});

describe("a tap on a name", () => {
  it("opens the card and cancels the close a touch pointer leaves behind", () => {
    for (const f of ["app/corporate-v2/inbox/Teams.tsx", "app/corporate-v2/inbox/Outlook.tsx"]) {
      const s = src(f);
      expect(s, f).not.toMatch(/onClick=\{\(\) => setCard\(/);
      expect(s, f).toMatch(/if \(leaveT\.current\) clearTimeout\(leaveT\.current\);\n\s+setCard\(/);
    }
  });
});

describe("a narrow desk's taskbar", () => {
  it("lines the apps up from the left and keeps only the clock in the tray", () => {
    const tb = block(src("app/corporate-v2/inbox/desktop.css"), "@container ibscreen (max-width: 660px)");
    expect(tb).toContain(".ibw-tb-right > .ibw-tray:not(.ibw-clock)");
    expect(tb).toMatch(/\.ibw-tb-centre \{[^}]*transform: none/);
  });
});
