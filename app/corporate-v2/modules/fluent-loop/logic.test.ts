import { describe, expect, it } from "vitest";
import { accountLine, OWN_WORK_SAVE_NOTE, PLAYBOOK_LEAD } from "./logic";
import { practisesOf, resolveTrack, TRACKS, type LoopPractise, type Track } from "@/app/ai-cleared/engine/types";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { AGED_DEBTORS, MONTH_END_STANDUP, SUPPLIER_QUERY, SUPPLIER_STATEMENT } from "@/app/ai-fluent/desks/finance";
import { WEEK_INBOX, WEEK_PLAN } from "@/app/ai-fluent/desks/general";
import { FLEXIBLE_THREAD } from "@/app/ai-fluent/desks/hr";
import {
  adjustText,
  bestIndex,
  cellOf,
  dayOf,
  draftParagraphs,
  fileOf,
  introLine,
  mailOf,
  materialApp,
  nextLabel,
  notesOf,
  placeOf,
  scoredOn,
  sendTurnOf,
  senderOf,
  sheetName,
  sheetOf,
  transcriptOf,
  ukDate,
  waitsForNewChat,
  wordBlocks,
} from "./logic";

/* Every loop practice the course has, by module and desk. */
function loops(): { n: number; track: Track; loop: LoopPractise }[] {
  const out: { n: number; track: Track; loop: LoopPractise }[] = [];
  for (let n = 1; n <= 9; n++) {
    const m = getFluentModule(n)!;
    for (const t of TRACKS) {
      const { track, block } = resolveTrack(m, t);
      if (track !== t) continue;
      for (const pr of practisesOf(block)) if (pr.kind === "loop") out.push({ n, track, loop: pr });
    }
  }
  return out;
}

describe("where the loop runs", () => {
  it("puts the material in the app that holds it", () => {
    expect(materialApp(AGED_DEBTORS)).toBe("excel");
    expect(materialApp(WEEK_INBOX)).toBe("outlook");
    expect(materialApp(MONTH_END_STANDUP)).toBe("teams");
    expect(materialApp(WEEK_PLAN)).toBe("word");
    expect(materialApp(SUPPLIER_STATEMENT)).toBe("pdf");
  });

  it("runs Copilot inside the Office app and every other tool in Edge beside it", () => {
    const word = { office: "word" as const, material: WEEK_PLAN };
    expect(placeOf(word, "copilot")).toEqual({ app: "word", inApp: true, edge: false, pdf: false });
    expect(placeOf(word, "chatgpt")).toEqual({ app: "word", inApp: false, edge: true, pdf: false });
    expect(placeOf({ material: AGED_DEBTORS }, "copilot")).toEqual({ app: "excel", inApp: false, edge: true, pdf: false });
    expect(placeOf({ material: SUPPLIER_STATEMENT }, "gemini")).toEqual({ app: null, inApp: false, edge: true, pdf: true });
    expect(placeOf({}, "claude")).toEqual({ app: null, inApp: false, edge: true, pdf: false });
  });

  it("follows the rollout design for every module and desk", () => {
    const all = loops();
    expect(all.length).toBeGreaterThanOrEqual(2 * 3 + 9 * 6);
    for (const { n, track, loop } of all) {
      const p = placeOf(loop, "copilot");
      const want = n <= 3 || n === 7 ? null : n === 4 ? "word" : n === 5 ? "outlook" : n === 6 ? "excel" : n === 8 ? "teams" : track === "finance" ? "excel" : track === "general" ? "outlook" : "word";
      if (want) expect([n, track, p.app, p.inApp]).toEqual([n, track, want, true]);
      else expect([n, track, p.edge, p.inApp]).toEqual([n, track, true, false]);
      if (n === 7) expect(loop.webMode).toBe(true);
    }
  });
});

describe("the material in each app", () => {
  it("names the file as the app would", () => {
    expect(fileOf(AGED_DEBTORS, "excel")).toEqual({ name: "Aged debtors, month end.xlsx", kind: "Spreadsheet" });
    expect(fileOf(WEEK_PLAN, "word").name).toBe("Office week plan.docx");
  });

  it("lays a document out as Word paragraphs", () => {
    const b = wordBlocks(WEEK_PLAN);
    expect(b[0]).toEqual({ id: "title", style: "title", text: "Office week plan" });
    expect(b.filter((x) => x.style === "heading1").map((x) => x.text)).toEqual(WEEK_PLAN.sections.map((s) => s.heading));
  });

  it("holds money and counts as numbers in the sheet", () => {
    expect(cellOf("£42,300")).toEqual({ n: 42300, money: true, b: undefined });
    expect(cellOf("61")).toEqual({ n: 61, money: false, b: undefined });
    expect(cellOf("Within terms")).toBe("Within terms");
    const s = sheetOf(AGED_DEBTORS);
    expect(s.name).toBe("Aged debtors");
    expect(s.rows[2]).toEqual(AGED_DEBTORS.table!.columns.map((v) => ({ v, b: true })));
    expect(s.rows[s.rows.length - 1][2]).toEqual({ n: 82870, money: true, b: true });
    expect(s.widths).toHaveLength(AGED_DEBTORS.table!.columns.length);
    expect(sheetName("A very long title that runs well past the limit, here")).toHaveLength(31);
  });

  it("splits a sender into the person and the company", () => {
    expect(senderOf("Jon Reilly, Ashgrove Print")).toEqual({ name: "Jon Reilly", company: "Ashgrove Print", external: true });
    expect(senderOf("Penrose Office Supplies").external).toBe(true);
    expect(senderOf("Sam Kerrigan").external).toBe(false);
  });

  it("gives each email its own body and keeps the learner's notes out of Outlook", () => {
    const inbox = mailOf(WEEK_INBOX);
    expect(inbox[0].subject).toBe("Quote Q-2291, brochures");
    expect(inbox[0].body[0]).toMatch(/^Hello, quote attached/);
    expect(inbox[2].body).toEqual([WEEK_INBOX.emails![2].preview]);
    const q = mailOf(SUPPLIER_QUERY);
    expect(q[0].body.join(" ")).not.toMatch(/never delivered/);
    expect(notesOf(SUPPLIER_QUERY).map((n) => n.heading)).toEqual(["What you know"]);
    expect(notesOf(AGED_DEBTORS)).toEqual([]);
  });

  it("shows a thread newest first, each message with its own section", () => {
    const t = mailOf(FLEXIBLE_THREAD);
    expect(t.map((m) => m.time)).toEqual(["8th", "6th", "2nd", "1st"]);
    expect(t[0].body[0]).toMatch(/^I could train Lena/);
    expect(t[3].body[0]).toMatch(/^I would like to request/);
  });

  it("spreads the transcript over the meeting", () => {
    const lines = transcriptOf(MONTH_END_STANDUP);
    expect(lines).toHaveLength(MONTH_END_STANDUP.transcript!.length);
    expect(lines[0].at).toBe("0:04");
    const last = lines[lines.length - 1].at.split(":").map(Number);
    expect(last[0] * 60 + last[1]).toBeLessThan(14 * 60);
  });

  it("dates a material on the weekday it names", () => {
    const thu = new Date(2026, 11, 3);
    expect(ukDate(dayOf("Meeting recap, Tuesday, 14 minutes", thu))).toBe("01/12/2026");
    expect(ukDate(dayOf("Meeting recap, Thursday", thu))).toBe("03/12/2026");
    expect(ukDate(dayOf("Spreadsheet", thu))).toBe("03/12/2026");
  });
});

describe("the loop's turns", () => {
  it("words the coach as the live player does", () => {
    expect(scoredOn(["task", "reader", "scope"])).toBe("Scored on: task, reader, one thing at a time.");
    expect(introLine(3, "Copilot", true)).toBe("3 sends. Each one is scored on the rubric the moment you send it; Copilot answers after the score. The conversation is kept between sends, so reply to what it gave you.");
    expect(introLine(1, "ChatGPT", false)).toMatch(/^1 send\. .*Each send starts a fresh chat\.$/);
    expect(introLine(1, "Copilot", false, true)).toBe("1 send. You see what worked as soon as you send; Copilot answers after that. Each send starts a fresh chat.");
    expect(introLine(2, "Claude", true, true)).not.toMatch(/rubric/);
    expect([nextLabel(0, 3, true), nextLabel(2, 3, true), nextLabel(2, 3, false)]).toEqual(["Next send", "Save to my playbook", "Continue to Prove"]);
    expect(nextLabel(0, 1, false, true)).toBe("Continue");
  });

  it("keeps the best-scoring send for the playbook, the first on a tie", () => {
    expect(bestIndex([])).toBe(-1);
    expect(bestIndex([{ score: 40 }, { score: 90 }, { score: 90 }])).toBe(1);
  });

  it("knows which send the composer is on", () => {
    expect(sendTurnOf(-1, 3, 0)).toBe(0);
    expect(sendTurnOf(-1, 3, 1)).toBe(-1);
    expect(sendTurnOf(0, 3, 0)).toBe(0);
    expect(sendTurnOf(0, 3, 1)).toBe(1);
    expect(sendTurnOf(1, 3, 1)).toBe(1);
    expect(sendTurnOf(0, 3, 2)).toBe(-1);
    expect(sendTurnOf(2, 3, 3)).toBe(-1);
    expect(sendTurnOf(3, 3, 3)).toBe(-1);
  });

  it("waits for the real New chat before a fresh-chat send", () => {
    const base = { followUp: false, turn: 1, sent: 1, chatLength: 2, hasNewChat: true };
    expect(waitsForNewChat(base)).toBe(true);
    expect(waitsForNewChat({ ...base, chatLength: 0 })).toBe(false);
    expect(waitsForNewChat({ ...base, followUp: true })).toBe(false);
    expect(waitsForNewChat({ ...base, hasNewChat: false })).toBe(false);
    expect(waitsForNewChat({ ...base, turn: 0, sent: 0 })).toBe(false);
  });

  it("turns a reply into an email draft and Outlook's refine choices into words", () => {
    expect(draftParagraphs("**Position**: fine.\n\n- One\n- Two")).toEqual(["Position: fine.", "- One", "- Two"]);
    expect([adjustText({ kind: "shorter" }), adjustText({ kind: "tone", tone: "formal" }), adjustText({ kind: "custom", text: "Firmer" })]).toEqual(["Make it shorter", "Formal", "Firmer"]);
  });
});

describe("the playbook page lead", () => {
  it("says the company's admin does not see it, in both editions: no admin view shows playbook entries", () => {
    expect(PLAYBOOK_LEAD).toBe("Your best-scoring prompt from this practice, with one line on when to use it and the check that goes with it. Edit anything, then save it to your playbook. It is yours: your company's admin does not see it.");
  });

  it("the save note on own work asks for a placeholder in place of each detail", () => {
    expect(OWN_WORK_SAVE_NOTE).toBe("Leave out real details: write what each one is in square brackets, like [client name], then save.");
  });
});

describe("the account line under the brief", () => {
  it("a practice on the module's material keeps the line about the company account", () => {
    expect(accountLine("Copilot", undefined)).toBe("You are in Copilot on the account your company gave you, so work details can go in. Health, pay, bank details and client secrets wait for a yes from your company.");
  });

  it("the learner's own work (bracket check) asks for a placeholder in place of each detail, never says work details can go in", () => {
    expect(accountLine("Copilot", true)).toBe("This practice is not your company's account, so leave out real names, figures and clients. Write what each one is in square brackets, like [client name]. On the day, you fill them in on the account your company gave you.");
  });
});
