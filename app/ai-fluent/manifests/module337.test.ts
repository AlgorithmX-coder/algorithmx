import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { FLUENT_MODULE_337, SECRET } from "./module337";

/* Module 337: a printing ticket, its log and the AI's answer. A password
 * left in the log, a cause the log contradicts, a command the log does not
 * call for, and a reply in jargon; the rewritten reply keeps every fact. */

const M = FLUENT_MODULE_337;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const logLines = () => doc("log").lines!.map((l) => l.text);

describe("AI Fluent 337, Find the fault and explain it", () => {
  it("has 4 to 6 Learn screens after the intro, each one screen, ending on the key card", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length - 1).toBeGreaterThanOrEqual(4);
    expect(M.learn.length - 1).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    expect(M.learn.map((L) => partsOf(L, DEFAULT_FIRM))).toEqual(M.learn.map(() => 1));
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("leaves exactly one password in the log, and nowhere else", () => {
    expect(logLines().filter((t) => /password=/.test(t))).toEqual([line("log", "l-secret")]);
    expect(line("log", "l-secret")).toContain(SECRET);
    const elsewhere = strings([P.docs.filter((d) => d.id !== "log"), P.steps, M.learn, block.prove]).join(" ");
    expect(elsewhere).not.toContain(SECRET);
    expect(step("secret").pick!.right).toEqual(["l-secret"]);
  });

  it("blames a driver the log says is current, while the log shows a paused queue", () => {
    expect(line("reply", "cause")).toMatch(/driver .* corrupted/);
    expect(line("log", "l-driver")).toMatch(/LT-131: printer driver .* up to date/);
    expect(line("ticket", "t-problem")).toBeDefined();
    expect(doc("ticket").meta).toContain("LT-131");
    /* every job from Sam's laptop after the pause was held */
    const at = (t: string) => t.slice(0, 5);
    const paused = at(line("log", "l-paused"));
    const sams = logLines().filter((t) => /from LT-131/.test(t));
    expect(sams.length).toBeGreaterThan(0);
    for (const t of sams) {
      expect(at(t) > paused, t).toBe(true);
      expect(t).toMatch(/held: queue paused/);
    }
    expect(step("cause").pick!.right).toEqual(["l-paused"]);
    /* nothing else in the log points at a fault: every other line is a job that printed */
    const planted = new Set(["l-paused", "l-secret", "l-driver"]);
    for (const l of doc("log").lines!) if (!planted.has(l.key!) && !/from LT-131/.test(l.text)) expect(l.text, l.key).toMatch(/printed\.$/);
    expect(SECRET).toMatch(/EXAMPLE|NOT-REAL/);
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("does not run the command, and writes no command or path of its own", () => {
    expect(line("reply", "cmd")).toMatch(/delete every file in the spool folder/);
    expect(step("command").choose!.options.find((o) => o.right)!.text).toBe("Do not run it: the log does not call for it.");
    expect(all).not.toMatch(/net stop|Remove-Item|del \/|sudo|rm -|C:/);
  });

  it("keeps every fact in the rewritten reply, in Sam's words", () => {
    const redo = step("reply");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply.join("\n");
    expect(fixed).toMatch(/^Hi Sam/);
    expect(fixed).toMatch(/second-floor printer was paused/);
    expect(fixed).toMatch(/Nothing is wrong with your laptop/);
    expect(fixed).toMatch(/invoices/);
    expect(fixed).toContain("We know you need the invoices by 12.");
    /* no promise about the time: the only times are Sam's deadline and when to chase */
    const timed = redo.follow!.reply.filter((l) => /\b(1[0-2]|[1-9])\b|minute|hour|soon|before|today/i.test(l));
    expect(timed).toEqual([
      "We know you need the invoices by 12. We are checking with the team who paused it, then starting it again, and your jobs should then print by themselves.",
      "If they have not printed by 11, reply to ticket 4471 and we will call you.",
    ]);
    expect(fixed).not.toMatch(/before 12|by themselves, (before|by)/);
    /* the data rule: secrets always out; personal data out when the fault does not need it */
    expect(all).toMatch(/Take out any personal data the fault does not need\./);
    expect(all).not.toMatch(/So does anyone's personal data|Passwords, keys or personal data|keys and personal data/);
    expect(fixed).toContain("4471");
    expect(fixed).not.toMatch(/driver|spooler|spool|PRN-2F|Devices and Printers|corrupt/i);
    expect(step("close").choose!.options.find((o) => o.right)!.text).toBe("When Sam says the invoices printed.");
    expect(P.scene).toMatch(/is on your company's account, and your company allows IT logs in it with passwords and keys taken out/);
  });

  it("proves with five items, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    const answers = new Set<number>();
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
      answers.add(q.answer);
    }
    expect(longest).toBeLessThan(block.prove.length);
    expect(answers.size).toBeGreaterThan(1);
    for (const st of P.steps) {
      if (!st.choose) continue;
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 337)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b337\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Fenwray Logistics");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
