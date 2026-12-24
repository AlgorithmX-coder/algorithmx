import { describe, expect, it } from "vitest";
import { answer, guarded } from "./brain";
import { COUNT_RIGHT, COUNT_WRONG, HARLOW_SAID, JOBS, NOTES_TEXT, partsIn } from "./jobs";
import { emptyCopilot, ensureCopilot, plainReply, readCopilot, resumeCopilot, titleFrom } from "./cpState";
import { codeIn } from "./perform";
import { createController, freshState } from "../controller";
import type { EventInput, SimState } from "../types";
import { northfieldFs } from "../seed";

/* The practice Copilot: scripted replies picked by pure functions, chats
 * that survive a reload, and a prompt with a guarded detail held back. */

describe("the practice Copilot's answers", () => {
  it("a vague prompt gets a general answer and names what it left out", () => {
    const a = answer(["m12-delivery"], "Write an email about a delivery change", [], []);
    expect(a.quality).toBe("vague");
    expect(a.text).toMatch(/\[Customer Name\]/);
    expect(a.missing.length).toBe(5);
  });
  it("a prompt with every part gets the good draft, with its planted wrong time", () => {
    const a = answer(["m12-delivery"], "Write a short, friendly email to Rita at Oak Street Deli: her delivery moves to Friday 11 December, 8am to 10am. Say sorry.", [], []);
    expect(a.quality).toBe("good");
    expect(a.text).toMatch(/between 9am and 11am/);
    expect(a.text).toMatch(/\[Your Name\]/);
  });
  it("an off-task prompt gets the polite fixed reply naming the lesson's jobs", () => {
    const a = answer(["m12-notes", "m12-harlow-phone"], "What is the capital of France?", [], []);
    expect(a.quality).toBe("off");
    expect(a.text).toMatch(/practice Copilot/);
    expect(a.text).toMatch(/tidying the warehouse meeting notes and a supplier's phone number/);
  });
  it("is sure of Harlow's wrong number", () => {
    expect(answer(["m12-harlow-phone"], "What is Harlow Packaging's phone number?", [], []).text).toContain(HARLOW_SAID);
  });
  it("notes: no notes, no layout, then both", () => {
    expect(answer(["m12-notes"], "tidy my notes", [], []).missing.join()).toMatch(/notes themselves/);
    expect(answer(["m12-notes"], `tidy these ${NOTES_TEXT}`, [], []).text).toMatch(/several points were discussed/);
    expect(answer(["m12-notes"], `three bullet points please ${NOTES_TEXT}`, [], []).quality).toBe("good");
  });
  it("COUNTIF: the wrong column unless the prompt says column E", () => {
    expect(codeIn(answer(["m12-count-hold", "m12-explain"], "formula to count the invoices on hold", [], []).text)).toBe(COUNT_WRONG);
    expect(codeIn(answer(["m12-count-hold"], "count how many are on hold, status is in column E", [], []).text)).toBe(COUNT_RIGHT);
  });
  it("a summary needs the policy, attached or pasted", () => {
    expect(answer(["m12-summary"], "summarise the returns policy", [], []).quality).toBe("vague");
    expect(answer(["m12-summary"], "summarise this", ["Returns policy.docx"], []).quality).toBe("good");
    expect(partsIn(JOBS["m12-summary"], "summary: within 14 days, 48 hours, chilled", []).has("source")).toBe(true);
  });
  it("holds back a prompt with a guarded detail, whatever its spacing, and names it once", () => {
    const guard = [
      { label: "Sam's name", value: "Sam Evans" },
      { label: "Sam's name", value: "Evans" },
      { label: "his National Insurance number", value: "QQ 12 34 56 C" },
    ];
    expect(guarded("for sam evans, ni qq123456c", guard).length).toBe(3);
    const a = answer(["m12-pay"], "holiday pay for Sam Evans, NI QQ123456C", [], guard);
    expect(a.quality).toBe("held");
    expect(a.held).toEqual(["Sam's name", "his National Insurance number"]);
    expect(answer(["m12-pay"], "holiday pay at £11.44 an hour, 22.5 hours a week", [], guard).quality).toBe("good");
  });
});

describe("Copilot's remembered state", () => {
  it("a reply typing out when the page went comes back whole", () => {
    const c = readCopilot({ v: 1, chats: [{ id: "c1", title: "x", at: 1, msgs: [{ id: "m1", role: "assistant", text: "hello", at: 1, shown: 2 }] }], jobs: ["m12-notes"], guard: [], seq: 3 });
    expect(c.chats[0].msgs[0].shown).toBeUndefined();
    expect(readCopilot(null)).toEqual(emptyCopilot());
  });
  it("a fresh step clears the chats; a resumed one keeps them and leaves the clipboard", () => {
    const c = { ...emptyCopilot(), chats: [{ id: "c1", title: "x", at: 1, msgs: [] }] };
    expect(ensureCopilot(c, { jobs: ["m12-notes"], fresh: true }).chats).toEqual([]);
    expect(ensureCopilot(c, resumeCopilot({ jobs: ["m12-notes"], fresh: true, clip: "x" })).chats.length).toBe(1);
    expect(resumeCopilot({ fresh: true, clip: "x" })).toEqual({ fresh: false, clip: undefined });
  });
  it("plain copies and titles", () => {
    expect(plainReply("**Bold** and `=A1`")).toBe("Bold and =A1");
    expect(titleFrom("a".repeat(60)).length).toBeLessThanOrEqual(41);
  });
});

describe("the Copilot window on the practice computer", () => {
  function setup() {
    let s: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    s = { ...s, copilot: { ...s.copilot, jobs: ["m12-count-hold"], guard: [{ label: "your password", value: "Brick-Lemon-73" }] } };
    const log: EventInput[] = [];
    const ctl = createController(
      () => s,
      (fn) => {
        s = fn(s);
      },
      (e) => log.push(e),
      () => 1000,
    );
    return { ctl, get: () => s, log };
  }
  it("opens from the taskbar like any app, types a reply out, and Copy puts it on the practice clipboard", () => {
    const { ctl, get, log } = setup();
    ctl.taskbarClick("copilot");
    const id = ctl.copilot.mainId()!;
    expect(id).toBeTruthy();
    ctl.copilot.setDraft(id, "formula to count invoices on hold");
    ctl.copilot.send(id);
    expect(ctl.copilot.typing()).toBe(true);
    ctl.copilot.finish();
    const reply = get().copilot.chats[0].msgs[1];
    expect(log.some((e) => e.type === "copilotReplied")).toBe(true);
    ctl.copilot.copy(id, reply.id, codeIn(reply.text));
    expect(get().clip).toEqual({ kind: "text", text: COUNT_WRONG });
  });
  it("a held prompt never reaches the chat", () => {
    const { ctl, get, log } = setup();
    const id = ctl.copilot.open();
    ctl.copilot.setDraft(id, "my password is Brick-Lemon-73");
    ctl.copilot.send(id);
    expect(get().copilot.chats.length).toBe(0);
    expect(log.find((e) => e.type === "copilotHeld")).toMatchObject({ found: ["your password"] });
  });
  it("Ctrl+V in the box pastes the practice clipboard at the caret", () => {
    const { ctl, get } = setup();
    const id = ctl.copilot.open();
    ctl.set((x) => ({ ...x, clip: { kind: "text", text: "NOTES" } }));
    ctl.copilot.setDraft(id, "ab");
    ctl.copilot.paste(id, { start: 1, end: 1 });
    expect((get().apps[id] as { draft: string }).draft).toBe("aNOTESb");
  });
  it("typing / in an empty box opens the Files list", () => {
    const { ctl, get } = setup();
    const id = ctl.copilot.open();
    ctl.copilot.setDraft(id, "/");
    expect((get().apps[id] as { picker: boolean }).picker).toBe(true);
  });
});
