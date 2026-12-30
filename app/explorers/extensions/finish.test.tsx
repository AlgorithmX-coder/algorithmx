import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import CaseFinishChoice from "./CaseFinishChoice";
import { caseLabel, extensionForCase } from "./index";

/* The choice at the end of every case: move on, or try the extension. Cases
 * 1-5, 6-10, 11-15 and 16-20 each run in their own player, and until
 * 2026-12-30 only the first of the four offered it. No DOM in this repo's
 * vitest, so the players are read as text and the card as markup. */
const SRC = import.meta.glob(["../page.tsx", "../engine/MissionRuntime.tsx", "../phone/PhoneRuntime.tsx", "../console/ConsoleRuntime.tsx", "../warroom/WarRoomRuntime.tsx"], { eager: true, query: "?raw", import: "default" }) as Record<string, string>;
const PAGE = SRC["../page.tsx"];
const PLAYERS = [
  ["MissionRuntime", "../engine/MissionRuntime.tsx", "RewardsScene", "onNextCase"],
  ["PhoneRuntime", "../phone/PhoneRuntime.tsx", "Debrief", "onNext"],
  ["ConsoleRuntime", "../console/ConsoleRuntime.tsx", "Debrief", "onNext"],
  ["WarRoomRuntime", "../warroom/WarRoomRuntime.tsx", "Debrief", "onNext"],
] as const;

describe.each(PLAYERS)("%s offers the extension at the finish", (name, file, scene, next) => {
  it("is given the extension by the page", () => {
    const tag = PAGE.slice(PAGE.indexOf(`<${name}`));
    expect(PAGE).toContain(`<${name}`);
    expect(tag.slice(0, tag.indexOf("/>"))).toContain("extension={extension}");
  });
  it("hands it to its finish screen, which shows the choice with every way on", () => {
    const src = SRC[file];
    expect(src).toMatch(new RegExp(`<${scene} [^\\n]*extension=\\{extension\\} />`));
    const finish = src.slice(src.indexOf(`function ${scene}(`));
    expect(finish).toContain(
      `<CaseFinishChoice ext={extension.ext} done={extension.done} nextCase={extension.nextCase} onNextCase={${next}} onExtension={extension.onOpen} onExit={onExit} />`,
    );
  });
});

describe("the choice itself", () => {
  const draw = (caseNo: number, done = false) =>
    renderToStaticMarkup(
      <CaseFinishChoice
        ext={extensionForCase(caseNo)!}
        done={done}
        nextCase={caseNo < 20 ? `${caseLabel(caseNo + 1)} · The next one` : undefined}
        onNextCase={caseNo < 20 ? () => {} : undefined}
        onExtension={() => {}}
        onExit={() => {}}
      />,
    );
  it.each(Array.from({ length: 19 }, (_, i) => i + 1))("Case %i: the next case first, then its own optional extension", (n) => {
    const html = draw(n);
    expect(html).toContain(`${caseLabel(n)} closed`);
    expect(html).toContain(`${caseLabel(n)} Extension: `);
    expect(html.indexOf("START THE NEXT CASE")).toBeGreaterThan(0);
    expect(html.indexOf("TRY THE EXTENSION")).toBeGreaterThan(html.indexOf("START THE NEXT CASE"));
    expect(html).toContain("optional");
    expect(html).toContain("BACK TO MISSIONS");
  });
  it("Case 20, the last: back to the case board in place of a next case", () => {
    const html = draw(20);
    expect(html).toContain("OPEN THE CASE BOARD");
    expect(html).toContain("TRY THE EXTENSION");
    expect(html).not.toContain("START THE NEXT CASE");
  });
  it("says so when the extension is already done", () => {
    expect(draw(6, true)).toContain("Extension done · play it again");
  });
});
