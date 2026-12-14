import { describe, expect, it, vi } from "vitest";

/* The registry reaches the AI tools, and Gemini loads its typeface through
 * next/font, which only runs under Next. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
import { DEFAULT_FIRM, TRACKS, practisesOf, resolveTrack, type ModuleManifest, type ProveItem } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { FLUENT_MODULE_LIST, getFluentModule } from "@/app/ai-fluent/manifests";
import { MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";
import { MODULE_2 } from "@/app/ai-cleared/manifests/module2";
import { buildScreens, CARD_BUDGET, itemCount, legacyPractiseScreens, partsFor, partsOf, screenWeight, sliceFor, startOf, withoutTapLine } from "./screens";
import { drawProve, isRight, scoreProve, stableProve } from "./prove";
import { resumeIndex } from "./resume";
import { bestOfFluent, bestOfVerdict, screenBody } from "./progress";
import { defaultToolFor, pickTool } from "./toolChoice";
import { isShowpieceInbox } from "./practice/InboxAdapter";
import { PRACTICES } from "./practice/registry";

const FIRM = { ...DEFAULT_FIRM, name: "Marlow Fenwick LLP", contactName: "Priya Nair", contactRole: "Head of IT and Security" };

function modules(): ModuleManifest[] {
  return AWARENESS_MODULE_LIST.map((m) => getAwarenessModule(m.n)!);
}

/* Every AI Fluent and AI Cleared module. */
function workplaceModules(): ModuleManifest[] {
  return [...FLUENT_MODULE_LIST.map((m) => getFluentModule(m.n)!), ...MODULE_LIST.map((m) => getModule(m.n)!)];
}

describe("splitting learn screens", () => {
  it("keeps four or fewer on one screen and splits more evenly", () => {
    expect([1, 2, 3, 4, 5, 6, 8, 9].map(partsFor)).toEqual([1, 1, 1, 1, 2, 2, 2, 3]);
    const five = [1, 2, 3, 4, 5];
    expect([sliceFor(five, 0, 2), sliceFor(five, 1, 2)]).toEqual([[1, 2, 3], [4, 5]]);
    expect([sliceFor([1, 2, 3, 4, 5, 6], 0, 2), sliceFor([1, 2, 3, 4, 5, 6], 1, 2)]).toEqual([[1, 2, 3], [4, 5, 6]]);
  });

  it("never puts more than four cards on a screen, and loses none, on any Cyber Awareness module", () => {
    for (const m of modules()) {
      const { block } = resolveTrack(m, "general");
      const screens = buildScreens(m, practisesOf(block), block.prove.length, FIRM);
      m.learn.forEach((L, i) => {
        if (L.kind !== "cards" || !L.cards || L.cards.some((c) => c.sim)) return;
        const parts = screens.filter((s) => s.kind === "learn" && s.i === i);
        const shown = parts.flatMap((s) => (s.kind === "learn" ? sliceFor(L.cards!, s.part, s.parts) : []));
        expect(shown).toEqual(L.cards);
        for (const s of parts) if (s.kind === "learn") expect(sliceFor(L.cards!, s.part, s.parts).length).toBeLessThanOrEqual(4);
      });
    }
  });

  it("splits a cards screen whose words outrun one screen, and leaves lighter ones whole", () => {
    const m6 = getAwarenessModule(6)!;
    /* "Four habits that stop it": four long cards */
    expect(partsOf(m6.learn[4], FIRM)).toBe(2);
    /* "Three reports": heavy, but fits */
    expect(partsOf(getAwarenessModule(1)!.learn[1], FIRM)).toBe(1);
    expect(screenWeight(getAwarenessModule(1)!.learn[1], FIRM)).toBeLessThan(CARD_BUDGET);
    /* never more parts than cards */
    for (const m of modules()) m.learn.forEach((L) => expect(partsOf(L, FIRM)).toBeLessThanOrEqual(Math.max(1, itemCount(L, FIRM))));
  });

  it("drops only the tap-to-open sentence from a heading", () => {
    expect(withoutTapLine("Three reports. Tap each one.")).toBe("Three reports.");
    expect(withoutTapLine("The lure gets your attention. The action is what they want. Tap each action.")).toBe("The lure gets your attention. The action is what they want.");
    expect(withoutTapLine("Six shapes, one ask: pay somewhere new. Tap each.")).toBe("Six shapes, one ask: pay somewhere new.");
    expect(withoutTapLine("Pause. Then check through a channel you already trust.")).toBe("Pause. Then check through a channel you already trust.");
  });
});

describe("screen order and the progress row", () => {
  it("keeps the live player's order: learn, practice, prove, result", () => {
    const m = getAwarenessModule(2)!;
    const { block } = resolveTrack(m, "general");
    const screens = buildScreens(m, practisesOf(block), 5, FIRM);
    const phases = screens.map((s) => s.phase);
    expect(phases.indexOf("practise")).toBeGreaterThan(phases.lastIndexOf("learn"));
    expect(phases.indexOf("prove")).toBeGreaterThan(phases.lastIndexOf("practise"));
    expect(phases[phases.length - 1]).toBe("done");
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("records the same screen numbers as the live player", () => {
    for (const m of modules()) {
      const { block } = resolveTrack(m, "general");
      const pr = practisesOf(block);
      const screens = buildScreens(m, pr, block.prove.length, FIRM);
      const learnN = m.learn.length;
      const practiseN = pr.reduce((n, p) => n + legacyPractiseScreens(p), 0);
      /* every split part of learn screen i records i */
      for (const s of screens) if (s.kind === "learn") expect(s.legacy).toBe(s.i);
      expect(screens.find((s) => s.kind === "practise")!.legacy).toBe(learnN);
      expect(screens.find((s) => s.kind === "prove")!.legacy).toBe(learnN + practiseN);
      expect(screens[screens.length - 1].legacy).toBe(learnN + practiseN + block.prove.length);
    }
  });

  it("resumes at the start of the saved phase when no screen is saved", () => {
    const m = getAwarenessModule(6)!;
    const { block } = resolveTrack(m, "general");
    const screens = buildScreens(m, practisesOf(block), block.prove.length, FIRM);
    expect(resumeIndex(screens, undefined, null)).toBe(0);
    expect(screens[resumeIndex(screens, { phase: "practise" }, null)].kind).toBe("practise");
    expect(resumeIndex(screens, { phase: "prove" }, null)).toBe(startOf(screens, "prove"));
    expect(screens[resumeIndex(screens, { phase: "prove" }, null)]).toMatchObject({ kind: "prove", i: 0 });
  });

  it("sends the live player's screen body", () => {
    expect(screenBody({ course: "cyber-awareness", module: 2, phase: "done", legacyScreen: 12, result: { proveScore: 4, proveTotal: 5, completed: true } })).toEqual({
      type: "screen",
      course: "cyber-awareness",
      module: 2,
      phase: "done",
      screen: 12,
      bestVerdict: undefined,
      bestFluent: undefined,
      proveScore: 4,
      proveTotal: 5,
      completed: true,
    });
  });

  it("keeps the best verdicts", () => {
    expect(bestOfVerdict("crit", "ok")).toBe("ok");
    expect(bestOfVerdict("ok", "warn")).toBe("ok");
    expect(bestOfVerdict(undefined, "warn")).toBe("warn");
    expect(bestOfFluent("notyet", "nearly")).toBe("nearly");
    expect(bestOfFluent("fluent", "notyet")).toBe("fluent");
  });
});

describe("prove", () => {
  it("keeps every item and option, and moves the answer with its option", () => {
    for (const m of modules()) {
      const { block } = resolveTrack(m, "general");
      const set = drawProve(m, block.prove);
      expect(set).toHaveLength(block.prove.length);
      set.forEach((q, i) => {
        const src = block.prove[i] as ProveItem;
        expect(q.stem).toBe(src.stem);
        if (q.kind === "choose" && src.kind === "choose") {
          expect([...q.options].sort()).toEqual([...src.options].sort());
          expect(q.options[q.answer]).toBe(src.options[src.answer]);
        }
      });
    }
  });

  it("renders the authored order before the draw, the same length as the draw", () => {
    for (const m of modules()) {
      const { block } = resolveTrack(m, "general");
      expect(stableProve(m, block.prove)).toEqual(block.prove);
      expect(drawProve(m, block.prove)).toHaveLength(stableProve(m, block.prove).length);
    }
  });

  it("shuffles the options on every AI Fluent and AI Cleared module, final assessments included", () => {
    for (const m of workplaceModules()) {
      expect(m.shuffleOptions, `${m.course ?? "ai-cleared"} module ${m.n}`).toBe(true);
    }
  });

  it("moves the answer with its option on every AI Fluent and AI Cleared draw, and leaves classify items alone", () => {
    for (const m of workplaceModules()) {
      for (const track of TRACKS) {
        const { block } = resolveTrack(m, track);
        const pool = [...block.prove, ...(m.final?.bank ?? [])];
        for (const q of drawProve(m, block.prove)) {
          const src = pool.find((p) => p.kind === q.kind && p.stem === q.stem && p.why === q.why && [...p.options].sort().join("|") === [...q.options].sort().join("|"));
          expect(src, `${m.course} module ${m.n} ${track}: "${q.stem}" comes from the module`).toBeTruthy();
          if (q.kind === "choose" && src!.kind === "choose") expect(q.options[q.answer]).toBe(src!.options[src!.answer]);
          if (q.kind === "classify") expect(q).toEqual(src);
        }
      }
    }
  });

  it("puts the right answer in every position across attempts", () => {
    const m = getFluentModule(1)!;
    const { block } = resolveTrack(m, "general");
    const seen = new Set<number>();
    for (let k = 0; k < 200; k++) {
      const q = drawProve(m, block.prove)[0];
      if (q.kind === "choose") seen.add(q.answer);
    }
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });

  it("marks and passes as the live player does", () => {
    const items: ProveItem[] = [
      { kind: "choose", stem: "a", options: ["x", "y"], answer: 1, why: "" },
      { kind: "classify", stem: "b", options: ["P", "C"], answer: "C", why: "" },
    ];
    expect(isRight(items[0], "1")).toBe(true);
    expect(isRight(items[0], "0")).toBe(false);
    expect(isRight(items[1], "C")).toBe(true);
    expect(isRight(items[1], null)).toBe(false);
    expect(scoreProve(items, ["1", "P"], 1)).toEqual({ correct: 1, passed: true });
    expect(scoreProve(items, ["1", "P"], 2)).toEqual({ correct: 1, passed: false });
  });
});

describe("the learner's tool", () => {
  it("prefers the stored pick, then the firm's tool, then Copilot", () => {
    expect(pickTool("claude", "chatgpt")).toBe("claude");
    expect(pickTool("nonsense", "chatgpt")).toBe("chatgpt");
    expect(pickTool(null, undefined)).toBe("copilot");
    expect(defaultToolFor({ ...FIRM, approvedTools: ["ChatGPT Enterprise"] })).toBe("chatgpt");
    expect(defaultToolFor(FIRM)).toBe("copilot");
  });
});

describe("the practice registry", () => {
  it("has an entry for every practice kind the manifests use", () => {
    for (const m of modules()) for (const pr of practisesOf(resolveTrack(m, "general").block)) expect(PRACTICES[pr.kind]).toBeDefined();
  });

  it("runs Module 2's inbox on the showpiece and nothing else on it", () => {
    const m2 = practisesOf(resolveTrack(getAwarenessModule(2)!, "general").block)[0];
    expect(isShowpieceInbox(m2)).toBe(true);
    expect(PRACTICES.inbox.built(m2)).toBe(true);
    expect(PRACTICES.inbox.ownsShell?.(m2)).toBe(true);
    const other = { ...m2, messages: [] } as typeof m2;
    expect(isShowpieceInbox(other)).toBe(false);
  });

  it("runs AI Cleared Module 2's sandbox on the paste test, in the player's shell", () => {
    expect(PRACTICES.sandbox.component).not.toBe(PRACTICES.sort.component);
    for (const m of modules()) for (const pr of practisesOf(resolveTrack(m, "general").block)) {
      if (pr.kind !== "sandbox") continue;
      expect(PRACTICES.sandbox.built(pr)).toBe(true);
      expect(PRACTICES.sandbox.ownsShell).toBeUndefined();
    }
  });
});
