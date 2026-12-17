import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type WeekRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { FLUENT_MODULE_301, PEOPLE, WEEK } from "./module301";

/* Module 301: hand the AI the week, then the four checks. One practice in
 * a mail and diary screen, with three planted faults: a deadline in the
 * low pile, a brief that says more than its email, and a draft that
 * promises a signing on the learner's day of leave. Apart from those,
 * every name, date and figure agrees across the emails, briefs, diary and
 * drafts. */

const M = FLUENT_MODULE_301;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as WeekRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const mail = (id: string) => P.mails.find((m) => m.id === id)!;
const text = (id: string) => [mail(id).subject, ...mail(id).body].join(" ");

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const weekdayOf = (d: number, month: string) => DAYS[new Date(Date.UTC(WEEK.year, MONTHS.indexOf(month), d)).getUTCDay()];

describe("AI Fluent 301, Sort out a messy week", () => {
  it("is picked by task: the title names no job, and the week is the learner's own", () => {
    expect(M.title).toBe("Sort out a messy week");
    expect(M.title).not.toMatch(/manager|assistant|director|PA\b/i);
    expect(P.scene).toContain(`you are ${PEOPLE.me}`);
    /* the browser profile letter follows the person the learner plays */
    expect(P.playing).toBe(PEOPLE.me);
    expect(P.scene).toMatch(/your 25 new emails/);
    /* the learner is not cast as someone's assistant, and no copy speaks of "your manager's" week */
    expect(all).not.toMatch(/assistant to|your manager's/i);
  });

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

  it("keeps every card to about 60 words, and sources every figure", () => {
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        if (/\d/.test(c.body)) expect(c.sources?.length, c.title).toBeGreaterThan(0);
      }
    }
  });

  it("dates agree with the calendar: every weekday named with a date is that day in January 2027", () => {
    const found = [...all.matchAll(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) (\d{1,2}) (January|February|March)\b/g)];
    expect(found.length).toBeGreaterThan(8);
    for (const [, day, d, month] of found) expect(`${day} ${d} ${month}`, `${day} ${d} ${month}`).toBe(`${weekdayOf(+d, month)} ${d} ${month}`);
    for (const x of P.diary) {
      const [short, d] = x.day.split(" ");
      expect(weekdayOf(+d, "January").slice(0, 3), x.day).toBe(short);
    }
    for (const m of P.mails) expect(m.at.startsWith("Mon "), m.id).toBe(true);
    expect(P.scene).toContain(WEEK.mon);
  });

  it("sorts 25 emails 6, 7 and 12, and plants exactly one deadline in the low pile", () => {
    expect(P.mails).toHaveLength(25);
    expect(new Set(P.mails.map((m) => m.id)).size).toBe(25);
    const count = (pile: string) => P.mails.filter((m) => m.ai === pile).length;
    expect([count("now"), count("week"), count("read")]).toEqual([6, 7, 12]);
    const planted = P.mails.filter((m) => m.ai !== m.belongs);
    expect(planted.map((m) => m.id)).toEqual(["e14"]);
    expect(planted[0].ai).toBe("read");
    expect(planted[0].belongs).toBe("now");
    /* the deadline is in this week, and the coach's words match the email */
    expect(text("e14")).toContain(`17:00 on ${WEEK.wed}`);
    expect(text("e14")).toContain(WEEK.fri);
    expect(P.stages.sort.why).toContain(`17:00 on ${WEEK.wed}`);
    expect(P.stages.sort.why).toContain(WEEK.fri);
    /* nothing else in the low pile carries a date to act on */
    for (const m of P.mails.filter((x) => x.ai === "read" && x.id !== "e14")) expect(text(m.id), m.id).not.toMatch(/\bby \d|deadline|\bby (Monday|Tuesday|Wednesday|Thursday|Friday)\b/i);
  });

  it("briefs: every fact but the planted one says only what its email says", () => {
    const facts = P.meetings.flatMap((m) => m.facts);
    expect(facts).toHaveLength(8);
    expect(facts.filter((f) => !f.right).map((f) => f.id)).toEqual(["f7"]);
    for (const f of facts) {
      expect(P.mails.some((m) => m.id === f.source), f.id).toBe(true);
      /* the source is the email as it arrived: who sent it, from where, and what it says */
      const src = [mail(f.source).from, mail(f.source).org, text(f.source)].join(" ");
      /* every figure, time and name in a fact appears in its source */
      const tokens = f.text.match(/£[\d,]+|\d+(?::\d+)?(?:st|nd|rd|th)?|\b[A-Z][a-z]+ [A-Z][a-z]+\b/g) ?? [];
      for (const t of tokens) expect(src, `${f.id}: ${t}`).toContain(t);
    }
    /* the planted fact says "agreed" where the email only offers to discuss */
    expect(P.meetings[1].facts.find((f) => f.id === "f7")!.text).toMatch(/agreed/);
    expect(text("e04")).toMatch(/discuss a rent-free period/);
    expect(text("e04")).not.toMatch(/agree/);
    /* the briefs' meetings are the diary's meetings, with the people in the emails */
    for (const m of P.meetings) {
      const short = `${m.day.split(" ")[0].slice(0, 3)} ${m.day.split(" ")[1]} Jan`;
      expect(P.diary.some((d) => d.day === short && d.time === m.time && d.title.startsWith(m.title)), m.id).toBe(true);
    }
    expect(text("e02")).toContain(`${WEEK.tue} at 10:00`);
    expect(P.meetings[0].with.join(" ")).toContain(PEOPLE.supplier);
    expect(P.meetings[1].with.join(" ")).toContain(PEOPLE.landlord);
  });

  it("drafts: each answers its sender, and only the planted one breaks the diary or legal's note", () => {
    expect(P.drafts).toHaveLength(4);
    expect(P.drafts.filter((d) => !d.ok).map((d) => d.id)).toEqual(["d3"]);
    const leave = P.diary.find((d) => /leave/i.test(d.title))!;
    expect(leave.day).toBe("Fri 15 Jan");
    for (const d of P.drafts) {
      expect(d.to, d.id).toBe(mail(d.re).from);
      const body = d.lines.join(" ");
      if (d.ok) {
        expect(body, d.id).not.toContain(WEEK.fri);
        expect(body, d.id).not.toMatch(/\bsign (it|the lease)\b/);
      }
    }
    const bad = P.drafts.find((d) => d.id === "d3")!.lines.join(" ");
    expect(bad).toContain(WEEK.fri);
    expect(bad).toMatch(/sign/);
    /* the two things the bad draft breaks: the diary's leave day, and legal's note */
    expect(P.drafts.find((d) => d.id === "d3")!.why).toContain(`on leave on ${WEEK.fri}`);
    expect(text("e01")).toMatch(/nothing gets signed on the Corran lease until legal has read it/);
    expect(mail("e01").from).toBe(PEOPLE.legal);
    /* the times promised match the diary */
    expect(P.drafts.find((d) => d.id === "d2")!.lines[0]).toContain(`09:30 on ${WEEK.thu}`);
    expect(P.diary.some((d) => d.day === "Thu 14 Jan" && d.time === "09:30")).toBe(true);
    expect(P.drafts.find((d) => d.id === "d4")!.lines[0]).toContain("12:00 on Tuesday");
    expect(text("e05")).toContain("12:00 on Tuesday");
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
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    expect(all).not.toMatch(/\b301\b/);
    expect(all).not.toMatch(/@(?!\w+\.example\b)[\w.-]+\.\w+/);
    expect(M.sim?.company).toBe("Stavenor Freight");
  });
  it("says what Linklaters says about recording, and keeps our advice separate and tagged", () => {
    const cards = M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
    const theirs = cards.find((c) => c.title === "Recording meetings")!;
    expect(theirs.body).toMatch(/consider a framework/);
    expect(theirs.body).toMatch(/may sit outside it/);
    expect(theirs.body).not.toMatch(/Do not|default/);
    expect(theirs.sources![0].href).toMatch(/linklaters\.com/);
    const ours = cards.find((c) => c.title === "Before you press record")!;
    expect(ours.tag).toBe("Our reading");
    expect(ours.sources).toBeUndefined();
  });
});
