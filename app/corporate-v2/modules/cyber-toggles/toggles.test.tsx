import { describe, expect, it, vi } from "vitest";

/* Learn reaches the AI tools, and Gemini loads its typeface through
 * next/font, which only runs under Next. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_FIRM, type LearnScreen } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { MODULE_1 as CLEARED_MODULE_1 } from "@/app/ai-cleared/manifests/module1";
import { FLUENT_MODULE_2 } from "@/app/ai-fluent/manifests/module2";
import { FLUENT_MODULE_5 } from "@/app/ai-fluent/manifests/module5";
import { partsOf, sliceFor, softwareKind } from "@/app/corporate-v2/player/screens";
import { learnView } from "@/app/corporate-v2/player/learn/Learn";
import { isCyberM2Tells } from "@/app/corporate-v2/modules/cyber-m2/logic";
import { buildTells, COURIER, LOOKALIKE, ONEDRIVE_LINK, SERVICE_DESK } from "@/app/corporate-v2/modules/cyber-m2/logic";
import { isReadingToggles, splitTag } from "./logic";

type Toggles = Extract<LearnScreen, { kind: "toggles" }>;
const FIRM = { ...DEFAULT_FIRM, name: "Marlow Fenwick LLP", contactName: "Priya Nair", contactRole: "Head of IT and Security" };
const NAMES = { P: "Public", I: "Internal", C: "Confidential", R: "Restricted" } as const;

function cyberToggles(): { n: number; L: Toggles }[] {
  return AWARENESS_MODULE_LIST.flatMap((m) => getAwarenessModule(m.n)!.learn.filter((l): l is Toggles => l.kind === "toggles").map((L) => ({ n: m.n, L })));
}

function render(L: LearnScreen, part: number, parts: number, flipped?: Record<number, boolean>) {
  const v = learnView({
    L,
    part,
    parts,
    firm: FIRM,
    names: NAMES,
    t: (s) => s,
    st: flipped ? { flipped } : {},
    setSt: () => {},
    next: () => {},
    learnerName: "Hannah",
    tool: "copilot",
    coach: null,
    setCoach: () => {},
  });
  return { v, html: renderToStaticMarkup(<>{v.page}</>) };
}

describe("Cyber Awareness toggles on the v2 player", () => {
  it("finds the three toggles screens: M2, M7 and M8", () => {
    expect(cyberToggles().map((x) => x.n)).toEqual([2, 7, 8]);
  });

  it("renders every one with a built component, never the placeholder", () => {
    for (const { n, L } of cyberToggles()) {
      const parts = partsOf(L, FIRM);
      for (let part = 0; part < parts; part++) {
        const { html } = render(L, part, parts);
        expect(html, `module ${n}`).not.toContain('data-learn="TogglesLearn"');
        expect(html, `module ${n}`).not.toContain("Placeholder");
        if (n === 2) expect(html).toContain("ct-m2");
        else expect(html).toContain("ct-flips");
      }
    }
  });

  it("treats M2 as software and M7, M8 as reading pages", () => {
    for (const { n, L } of cyberToggles()) {
      expect(isCyberM2Tells(L)).toBe(n === 2);
      expect(isReadingToggles(L)).toBe(n !== 2);
      expect(softwareKind(L)).toBe(n === 2 ? "toggles" : null);
    }
  });

  it("leaves AI Cleared M1 and AI Fluent M2 and M5 switches as software", () => {
    for (const m of [CLEARED_MODULE_1, FLUENT_MODULE_2, FLUENT_MODULE_5]) {
      for (const L of m.learn.filter((l): l is Toggles => l.kind === "toggles")) {
        expect(isReadingToggles(L)).toBe(false);
        expect(softwareKind(L)).toBe("toggles");
        expect(partsOf(L, FIRM)).toBe(1);
      }
    }
  });

  it("splits the reading pages at most four to a screen and loses no switch", () => {
    for (const { n, L } of cyberToggles()) {
      if (n === 2) continue;
      const parts = partsOf(L, FIRM);
      const shown = Array.from({ length: parts }, (_, p) => sliceFor(L.toggles, p, parts));
      expect(shown.flat()).toEqual(L.toggles);
      for (const s of shown) expect(s.length).toBeLessThanOrEqual(4);
    }
    expect(partsOf(getAwarenessModule(7)!.learn.find((l) => l.kind === "toggles")!, FIRM)).toBe(2);
    expect(partsOf(getAwarenessModule(8)!.learn.find((l) => l.kind === "toggles")!, FIRM)).toBe(2);
  });

  it("holds Continue until each switch on the part has been flipped once", () => {
    const L = getAwarenessModule(8)!.learn.find((l): l is Toggles => l.kind === "toggles")!;
    expect(render(L, 0, 2).v.next.disabled).toBe(true);
    expect(render(L, 0, 2).v.hint).toBe("Flip each switch once");
    /* flipped on then off again still counts, as in the live player */
    expect(render(L, 0, 2, { 0: true, 1: false }).v.next.disabled).toBe(true);
    expect(render(L, 0, 2, { 0: true, 1: false, 2: true }).v.next.disabled).toBe(false);
    expect(render(L, 1, 2, { 0: true, 1: true, 2: true, 3: true }).v.next.disabled).toBe(true);
    expect(render(L, 1, 2, { 3: true, 4: true }).v.next.disabled).toBe(false);
    /* the note goes in the coach on the last part only */
    expect(render(L, 0, 2).v.coachNote).toBeUndefined();
    expect(render(L, 1, 2).v.coachNote).toBe(L.note);
  });

  it("shows the off words, then the on words, unchanged", () => {
    const L = getAwarenessModule(7)!.learn.find((l): l is Toggles => l.kind === "toggles")!;
    const off = render(L, 0, 2).html;
    const on = render(L, 0, 2, { 0: true }).html;
    const g = L.toggles[0];
    const words = (s: string) => {
      const { tag, text } = splitTag(s);
      return [tag, text].filter(Boolean) as string[];
    };
    for (const w of words(g.off)) expect(off).toContain(w);
    for (const w of words(g.on)) expect(on).toContain(w);
    for (const x of [...L.toggles, ...getAwarenessModule(8)!.learn.find((l): l is Toggles => l.kind === "toggles")!.toggles]) {
      for (const s of [x.off, x.on]) {
        const { tag, text } = splitTag(s);
        expect(tag ? `${tag}: ${text}` : text).toBe(s);
      }
    }
  });
});

describe("Cyber Awareness M2's tells on Outlook", () => {
  const w = buildTells({ firmName: FIRM.name, learnerName: "Hannah Price" });
  const L = getAwarenessModule(2)!.learn.find((l): l is Toggles => l.kind === "toggles")!;

  it("puts the manifest's addresses and button on the screen", () => {
    expect(w.mails).toHaveLength(L.toggles.length);
    expect(w.mails[0].from).toMatchObject({ name: "IT Service Desk", address: SERVICE_DESK });
    expect(L.toggles[0].on).toContain(SERVICE_DESK);
    expect(w.mails[1].from.address).toBe(COURIER);
    expect(L.toggles[1].off).toContain(COURIER);
    expect(COURIER).toContain(LOOKALIKE);
    const btn = w.mails[2].body.find((p) => typeof p !== "string");
    expect(btn).toMatchObject({ label: "Open in OneDrive", href: ONEDRIVE_LINK, style: "button" });
    expect(L.toggles[2].on).toContain(ONEDRIVE_LINK);
    expect(w.mails[3].from.name).toBe("Leah Brennan");
    expect(w.mails[3].subject).toBe('Leah Brennan shared "Q4 bonus figures.xlsx" with you');
    expect(w.mails[4].body).toContain("Our system is down, so send the client list to my personal email for now.");
  });

  it("sends the reply outside the firm, so Outlook shows its MailTip", () => {
    expect(w.reply.to.every((r) => r.external)).toBe(true);
    expect(w.mails[4].from.address.endsWith("@marlowfenwick.example")).toBe(true);
  });

  it("writes no em-dash and no course wording on the screen", () => {
    const words = JSON.stringify(w);
    expect(words).not.toMatch(/—/);
    expect(words).not.toMatch(/practice|example details|tell\b/i);
  });
});
