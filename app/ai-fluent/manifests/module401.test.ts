import { describe, expect, it } from "vitest";
import { practisesOf, type BinsPractise, type LoopPractise } from "@/app/ai-cleared/engine/types";
import { detectElements } from "@/app/ai-fluent/engine/rubric";
import { fluentTurnReply } from "@/app/ai-fluent/engine/scripted";
import { CORE_MODULES, FINAL_DRAWS_FROM, FINISH_MODULE, libraryModule } from "@/app/ai-fluent/library/catalogue";
import { drawFinal } from "@/app/corporate-v2/player/prove";
import { unbracketedRealData } from "@/app/ai-cleared/engine/rules";
import { getFluentModule } from "./index";
import { FINAL_BANK, FLUENT_MODULE_401, OWN_FLAT, OWN_LISTED, OWN_SHAPED } from "./module401";

/* Module 401, the finish: choosing a first job, the request for the
 * learner's own work, and the final assessment drawn from the core. */

const M = FLUENT_MODULE_401;
const block = M.tracks.general!;
const itemKey = (i: (typeof block.prove)[number]) => i.stem + ("scenario" in i && i.scenario ? i.scenario : "");
const practises = practisesOf(block);
const bins = practises[0] as BinsPractise;
const own = practises[1] as LoopPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");

describe("AI Fluent 401, Your own job", () => {
  it("is the finish, under its own number, with the catalogue's title and minutes", () => {
    expect(M.n).toBe(FINISH_MODULE);
    expect(getFluentModule(401)).toBe(M);
    expect(libraryModule(401)?.title).toBe(M.title);
    expect(libraryModule(401)?.minutes).toBe(M.minutes);
    expect(libraryModule(401)?.available).toBe(true);
  });

  it("has an intro, four Learn screens and the key card last", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length).toBe(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    expect(M.learn.at(-1)!.heading).toMatch(/Trust it with\. Never trust it with\. Who signs it off\./);
  });

  it("keeps to the house rules: no em-dashes, no 'firm', British spelling, no invented company", () => {
    expect(all).not.toMatch(/—|–/);
    expect(all).not.toMatch(/\bfirm\b(?!\.)/i);
    expect(all).not.toMatch(/\b(organize|summarize|color|favorite|center)\b/i);
    expect(M.sim).toBeUndefined();
  });

  it("states the account rule in full", () => {
    expect(all).toMatch(/Nothing from work goes in, ever/);
    expect(all).toMatch(/Client secrets, health records, pay and bank details only if your company says so\. Passwords never\./);
    expect(all).toMatch(/treat it as personal/);
  });
});

describe("practice 1: which job first", () => {
  it("sorts nine requests from nine different jobs into three bins, each bin used", () => {
    expect(bins.requests).toHaveLength(9);
    expect(new Set(bins.requests.map((r) => r.who)).size).toBe(9);
    for (const b of bins.bins) expect(bins.requests.some((r) => r.bin === b.id), b.id).toBe(true);
    for (const r of bins.requests) expect(bins.bins.map((b) => b.id)).toContain(r.bin);
  });

  it("asks its own question and leads on to the learner's own job, not to running one of them", () => {
    expect(bins.ask).toBe("Is it a good first job for your AI?");
    expect(bins.done).toBe("Now your own job");
  });

  it("plants two lookalikes: a safety sign-off that reads like admin, a summary that reads like a decision", () => {
    const traps = bins.requests.filter((r) => r.trap);
    expect(traps.map((r) => [r.id, r.bin])).toEqual([
      ["tender", "check"],
      ["boiler", "keep"],
    ]);
  });

  it("keeps people, health and safety decisions with people", () => {
    for (const id of ["applicants", "rash", "boiler"]) expect(bins.requests.find((r) => r.id === id)!.bin, id).toBe("keep");
  });

  it("asks for no pay or bank details in any request", () => {
    for (const r of bins.requests) expect(r.text, r.id).not.toMatch(/\b(pay|salary|wages|bank|sort code|payroll)\b/i);
  });
});

describe("practice 2: the request for your own job", () => {
  it("is two sends in the same chat, ending in the playbook", () => {
    expect(own.followUp).toBe(true);
    expect(own.turns).toHaveLength(2);
    expect(own.playbook?.workflow).toBe("My own job");
    expect(own.playbook?.check).toMatch(/Count it, open it, trace it/);
    expect(own.material).toBeUndefined();
  });

  it("says to write a placeholder in place of each real detail, never the detail in brackets", () => {
    expect(own.task).toBe("Write the request for one real piece of your own work. In place of each real name, figure and client, write what it is in square brackets, like [client name].");
    expect(own.brief).toBe("Pick one job from your own week that you do often and can check. Write the request you would send on Monday. Leave out real names, figures and clients, and write what each one is in square brackets, like [client name]. On the day, you fill them in on the account your company gave you.");
    expect(own.turns[0].instruction).toBe("Send the request for your job: who reads it, what you want, the shape, and what it works from. In place of each real detail, write what it is in square brackets.");
    const card = M.learn.flatMap((s) => (s.kind === "cards" ? s.cards : [])).find((c) => c?.title === "Practising here")!;
    expect(card.body).toBe("In this module, leave out real names, figures and clients. Write what each one is in square brackets instead, like [client name] or [total]. The request works the same, and you fill them in on the day.");
    const said = [own.task, own.brief, card.body, ...own.turns.map((t) => t.instruction)].join(" ");
    expect(said).not.toMatch(/real details in|put (every|it|them|real)[^.]*in (\[)?square brackets|keep real/i);
  });

  it("each placeholder meets its own rubric, and the shape keeps brackets", () => {
    for (const t of own.turns) {
      const e = detectElements(t.placeholder!);
      for (const k of t.rubric!.requires) expect(e[k], `${k} in ${t.placeholder}`).toBe(true);
      expect(t.shape).toMatch(/\[[^\]]+\]/);
    }
  });

  it("offline, a thin request gets the general reply and a good one the shaped reply", () => {
    expect(fluentTurnReply(own.turns[0], "Write something about my job.", 1)).toBe(OWN_FLAT);
    expect(fluentTurnReply(own.turns[0], own.turns[0].placeholder!, 1)).toBe(OWN_SHAPED);
    expect(fluentTurnReply(own.turns[1], own.turns[1].placeholder!, 2)).toBe(OWN_LISTED);
  });

  it("never pretends to know the learner's work: the offline replies hold no invented detail", () => {
    for (const r of [OWN_FLAT, OWN_SHAPED, OWN_LISTED]) expect(r).not.toMatch(/\d/);
    expect(OWN_LISTED).toMatch(/What I used/);
    expect(OWN_LISTED).toMatch(/could not find/);
  });
});

describe("the final assessment", () => {
  it("draws ten, two from this module and the rest from the core only, pass at eight", () => {
    expect(M.final).toMatchObject({ draw: 10, fromTrack: 2 });
    expect(M.passMark).toBe(8);
    expect(FINAL_DRAWS_FROM).toEqual(CORE_MODULES);
    for (const item of FINAL_BANK) expect(CORE_MODULES, JSON.stringify(item.from)).toContain(item.from);
    for (const n of CORE_MODULES) expect(FINAL_BANK.filter((i) => i.from === n).length, String(n)).toBeGreaterThanOrEqual(2);
  });

  it("every draw has ten items, no repeats, and spreads across the core", () => {
    for (let k = 0; k < 50; k++) {
      const set = drawFinal(M, block.prove);
      expect(set).toHaveLength(10);
      expect(new Set(set.map((i) => itemKey(i))).size).toBe(10);
      expect(set.filter((i) => i.from === undefined)).toHaveLength(2);
      const from = new Set(set.map((i) => i.from).filter((x) => x !== undefined));
      expect(from.size).toBeGreaterThanOrEqual(4);
    }
  });

  it("a retake draws a different set of questions", () => {
    const key = () => drawFinal(M, block.prove).map((i) => itemKey(i)).sort().join("|");
    let same = 0;
    for (let k = 0; k < 20; k++) if (key() === key()) same++;
    expect(FINAL_BANK.length).toBeGreaterThanOrEqual(20);
    expect(same).toBeLessThanOrEqual(1);
  });

  it("its own five items have one right answer each, options of similar length, the right one not always longest", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.3);
      if (lens[q.answer] === Math.max(...lens)) longest++;
    }
    expect(longest).toBeLessThan(5);
  });
});

describe("own work stays in brackets", () => {
  it("stops a real detail typed outside brackets, in the send and the playbook", () => {
    expect(own.bracketCheck).toBe(true);
    expect(unbracketedRealData("Email [the client] at sam@client.example about it")).toBe("an email address");
    expect(unbracketedRealData(OWN_SHAPED)).toBeNull();
    expect(unbracketedRealData(OWN_LISTED)).toBeNull();
    expect(unbracketedRealData(OWN_FLAT)).toBeNull();
  });
});

describe("own work on the server", () => {
  /* 20 s, not the 5 s default: this loads the grader and its manifests, which runs past 5 s when the
     whole suite loads a slow machine at once. Only this test is given more. */
  it("the grader refuses a send with a real detail outside brackets, before any model is asked", async () => {
    const { gradeFluent } = await import("@/app/lib/aiFluentGrader");
    const out = await gradeFluent({ module: 401, track: "general", tool: "copilot", practise: 1, turns: ["For my manager: summarise [the weekly sheet] and copy in jo@client.example"] });
    expect(out).toEqual({ halted: "an email address" });
  }, 20_000);
});
