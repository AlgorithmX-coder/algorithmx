import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

/* The Player reaches the AI tools, and Gemini loads its typeface through
 * next/font, which only runs under Next; the router needs the app. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }) }));

import { DEFAULT_FIRM, type ModuleManifest, type Phase } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_LIST, getFluentModule } from "@/app/ai-fluent/manifests";
import { MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { keyCardLabel, keyCardSetOf, keyCardSets, keyCardShown } from "./keyCards";
import KeyCardDrawer from "./KeyCardDrawer";
import Player from "../Player";

/* AI Fluent's Key card (UAT 12-14, point 20). */

const fluent = (n: number) => getFluentModule(n)!;
const t = (s: string) => s;
const unescape = (h: string) => h.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

describe("which Learn screen is each module's key card", () => {
  it("every AI Fluent module names one, and it is a real Learn screen", () => {
    for (const m of FLUENT_MODULE_LIST) {
      const man = fluent(m.n);
      expect(man.keyCards?.length, `module ${m.n}`).toBeGreaterThan(0);
      for (const i of man.keyCards!) expect(man.learn[i], `module ${m.n} learn[${i}]`).toBeDefined();
    }
  });

  it("Module 3's is the four ways to iterate; Module 4's opens on the Before/After summary", () => {
    expect(keyCardLabel(fluent(3).learn[fluent(3).keyCards![0]], fluent(3).title)).toBe("Four ways to iterate");
    expect(fluent(4).learn[fluent(4).keyCards![0]].kind).toBe("beforeAfter");
    expect(keyCardLabel(fluent(2).learn[fluent(2).keyCards![0]], fluent(2).title)).toBe("The eight elements");
  });

  it("AI Cleared and Cyber Awareness have none, so their player shows no button", () => {
    for (const m of MODULE_LIST) expect(keyCardSets(getModule(m.n)!, MODULE_LIST, getModule, MODULE_LIST.map((x) => x.n))).toEqual([]);
    for (const m of AWARENESS_MODULE_LIST) expect(keyCardSets(getAwarenessModule(m.n)!, AWARENESS_MODULE_LIST, getAwarenessModule, [1, 2, 3])).toEqual([]);
  });
});

describe("what the drawer lists", () => {
  it("this module first, then the earlier modules reached, in course order", () => {
    const sets = keyCardSets(fluent(5), FLUENT_MODULE_LIST, getFluentModule, [4, 1, 3, 5, 7]);
    expect(sets.map((s) => s.n)).toEqual([5, 1, 3, 4]);
    expect(sets[0]).toEqual(keyCardSetOf(fluent(5)));
  });

  it("lists no earlier module the learner has not reached, and never a later one", () => {
    expect(keyCardSets(fluent(3), FLUENT_MODULE_LIST, getFluentModule, []).map((s) => s.n)).toEqual([3]);
    expect(keyCardSets(fluent(3), FLUENT_MODULE_LIST, getFluentModule, [9, 8]).map((s) => s.n)).toEqual([3]);
  });

  it("the cards are the Learn screens themselves, not a copy", () => {
    const m = fluent(3);
    expect(keyCardSetOf(m)!.screens[0]).toBe(m.learn[2]);
  });
});

describe("when the button shows", () => {
  it.each<[Phase, boolean]>([
    ["learn", true],
    ["practise", true],
    ["prove", false],
    ["done", false],
  ])("%s: %s", (phase, shown) => expect(keyCardShown(phase)).toBe(shown));
});

describe("the drawer", () => {
  const html = unescape(
    renderToStaticMarkup(<KeyCardDrawer sets={keyCardSets(fluent(5), FLUENT_MODULE_LIST, getFluentModule, [1, 2, 3, 4])} t={t} firm={DEFAULT_FIRM} onClose={() => {}} returnFocus={{ current: null }} />),
  );

  it("is a labelled modal dialog with a close button", () => {
    expect(html).toMatch(/role="dialog"/);
    expect(html).toMatch(/aria-modal="true"/);
    const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain('aria-label="Close key card"');
  });

  it("shows this module's card open, every word from the Learn screen", () => {
    const L = fluent(5).learn[2];
    if (L.kind !== "cards") throw new Error("Module 5's key card is a cards screen");
    for (const c of L.cards!) {
      expect(html).toContain(c.title);
      expect(html).toContain(c.detail!);
    }
  });

  it("lists earlier modules folded, by number and title", () => {
    expect(html).toContain("Earlier modules");
    for (const n of [1, 2, 3, 4]) expect(html).toContain(`Module ${n}: ${fluent(n).title}`);
    expect(html).toContain("Four replies that always move the work on.");
    expect(html.match(/<details/g)?.length).toBe(4);
  });

  it("Module 4 puts the After prompt and its structure first", () => {
    const m4 = unescape(renderToStaticMarkup(<KeyCardDrawer sets={keyCardSets(fluent(4), FLUENT_MODULE_LIST, getFluentModule, [])} t={t} firm={DEFAULT_FIRM} onClose={() => {}} returnFocus={{ current: null }} />));
    const L = fluent(4).learn[1];
    if (L.kind !== "beforeAfter") throw new Error("Module 4's key card is the Before/After");
    expect(m4).toContain(L.after.prompt);
    expect(m4).toContain("<strong>Two decisions</strong>");
    expect(m4.indexOf(L.after.prompt)).toBeLessThan(m4.indexOf(L.before.prompt));
  });
});

describe("the player's top bar", () => {
  const render = (m: ModuleManifest, phase: Phase, withCards = true) =>
    renderToStaticMarkup(
      <Player
        manifest={m}
        track="finance"
        firm={DEFAULT_FIRM}
        learnerName="Hannah"
        courseMap={FLUENT_MODULE_LIST.map((x) => ({ ...x, done: false }))}
        initialPhase={phase}
        live={false}
        keyCards={withCards ? keyCardSets(m, FLUENT_MODULE_LIST, getFluentModule, []) : []}
      />,
    );

  it("has Key card on Learn and Practise", () => {
    expect(render(fluent(3), "learn")).toContain(">Key card</button>");
    expect(render(fluent(3), "practise")).toContain(">Key card</button>");
  });

  it("has no Key card on Prove, where it would give answers away", () => {
    expect(render(fluent(3), "prove")).not.toContain("Key card");
  });

  it("has no Key card on a course without key cards", () => {
    expect(render(getModule(1)!, "learn", false)).not.toContain("Key card");
  });

  it("is closed until pressed", () => {
    expect(render(fluent(3), "practise")).not.toContain('role="dialog"');
  });
});
