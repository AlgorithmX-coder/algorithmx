import { describe, expect, it } from "vitest";
import { adaptEvent, type CheckResult, type SimEvent, type StepEvent } from "../shell/sim";
import {
  accuracy,
  exactReason,
  fileNameReason,
  findFileStep,
  firstNameReason,
  moveStep,
  oopsUndoStep,
  openStep,
  orderReason,
  saveAsStep,
  saveReason,
  selectStep,
  sentenceStep,
  windowStep,
  wordsPerMinute,
  copyPasteStep,
  deleteThenUndoStep,
} from "./m0Checks";
import { COPY_DO, COPY_SEED, EMAIL, KEYBOARD_DO, MOUSE_DO, SAVE_DO, SAVE_FOLDER, SAVE_NAME, SAVE_ORDER, TYPING_DO, UNDO_SEED, WINDOWS_DO } from "./m0Steps";

let t = 0;
const ev = (e: Omit<SimEvent, "t">): StepEvent => adaptEvent({ t: (t += 100), ...e } as SimEvent);
const typing = (text: string, app = "notepad"): StepEvent[] => [...text].map((_, i) => ev({ type: "typed", app, text: text.slice(0, i + 1) }));
const run = (check: (c: { events: StepEvent[] }) => CheckResult, events: StepEvent[]) => check({ events });
const reasonOf = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? r.nudge ?? "" : "");

describe("exact typing (tester case: the email address)", () => {
  it("fails the tester's mixed-case email with a reason naming the letter", () => {
    const r = exactReason(EMAIL, "Dave.MoRrIs@norTHfielD.co.UK");
    expect(r).not.toBeNull();
    expect(r).toContain("The D at the start should be a small d");
    expect(r).toContain("Small and capital letters must match exactly");
  });
  it("fails it through the real step check too", () => {
    const step = KEYBOARD_DO.steps.find((s) => s.id === "m0-keys-email");
    if (!step || step.kind !== "sim") throw new Error("missing step");
    const res = run(step.check, typing("Dave.MoRrIs@norTHfielD.co.UK"));
    expect(res.status).toBe("fail");
    expect(reasonOf(res)).toContain("small d");
  });
  it("passes the exact address, ignoring only spaces at the ends", () => {
    expect(exactReason(EMAIL, EMAIL)).toBeNull();
    expect(exactReason(EMAIL, `  ${EMAIL} \n`)).toBeNull();
  });
  it("says what is missing, extra or wrong", () => {
    expect(exactReason(EMAIL, "dave.morris@northfield.co")).toContain("Not finished yet");
    expect(exactReason(EMAIL, "dave.morris@northfield.co.uk.")).toContain("something extra at the end");
    expect(exactReason(EMAIL, "davemorris@northfield.co.uk")).toContain("needs a full stop");
    expect(exactReason(EMAIL, "dave.morriss@northfield.co.uk")).toContain("extra character");
    expect(exactReason(EMAIL, "dave.morris\"northfield.co.uk")).toContain("the @ sign");
    expect(exactReason(EMAIL, "")).toContain("empty");
  });
  it("spots Caps Lock", () => {
    expect(exactReason(EMAIL, EMAIL.toUpperCase())).toContain("Caps Lock");
  });
  it("does not accept a phone number without its spaces", () => {
    expect(exactReason("01632 960 418", "01632960418")).toContain("except the spaces");
    expect(exactReason("01632 960 418", "01632  960 418")).toContain("except the spaces");
  });
});

describe("first name", () => {
  it("passes a capitalised name", () => {
    expect(firstNameReason("Dave")).toBeNull();
    expect(firstNameReason("Anne-Marie")).toBeNull();
  });
  it("fails a small first letter, all capitals, two words and numbers", () => {
    expect(firstNameReason("dave")).toContain("capital letter");
    expect(firstNameReason("DAVE")).toContain("Caps Lock");
    expect(firstNameReason("Dave Morris")).toContain("one word");
    expect(firstNameReason("Dave2")).toContain("numbers");
  });
});

describe("type oops then undo it (tester case)", () => {
  const check = oopsUndoStep("oops");
  it("passes oops then undo", () => {
    expect(run(check, [...typing("oops"), ev({ type: "undone", app: "notepad", text: "" })]).status).toBe("pass");
  });
  it("fails typing anything else then undo, saying what was typed", () => {
    const r = run(check, [...typing("hello"), ev({ type: "undone", app: "notepad", text: "" })]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain('You typed "hello", not oops');
  });
  it("fails undo with nothing typed", () => {
    const r = run(check, [ev({ type: "undone", app: "notepad", text: "" })]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain("Undo had nothing to take back");
  });
  it("fails Oops with a capital", () => {
    const r = run(check, [...typing("Oops"), ev({ type: "undone", app: "notepad", text: "" })]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain("small letters");
  });
  it("fails removing oops with Backspace instead of undo", () => {
    const back = [ev({ type: "typed", app: "notepad", text: "oop" }), ev({ type: "typed", app: "notepad", text: "oo" }), ev({ type: "typed", app: "notepad", text: "o" }), ev({ type: "typed", app: "notepad", text: "" })];
    const r = run(check, [...typing("oops"), ...back]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain("Backspace");
  });
  it("nudges when undo only took back part of it, then passes on the next undo", () => {
    const part = [...typing("oops"), ev({ type: "undone", app: "notepad", text: "oop" })];
    expect(run(check, part).status).toBe("pending");
    expect(run(check, [...part, ev({ type: "undone", app: "notepad", text: "" })]).status).toBe("pass");
  });
  it("passes a retry after a wrong first go", () => {
    const events = [...typing("hello"), ev({ type: "undone", app: "notepad", text: "" }), ...typing("oops"), ev({ type: "undone", app: "notepad", text: "" })];
    expect(run(check, events).status).toBe("pass");
  });
});

describe("save as (tester case: the timesheet name)", () => {
  it("fails TimeSheEt 12-12-2022 with the date and the capitals named", () => {
    const r = saveReason(SAVE_NAME, SAVE_FOLDER, "Documents/Timesheets", "TimeSheEt 12-12-2022");
    expect(r.status).toBe("fail");
    const why = reasonOf(r);
    expect(why).toContain("The date should be 14-11-2026, not 12-12-2022");
    expect(why).toContain("you typed TimeSheEt");
  });
  it("fails the tester's name through the real step check, from a saved event", () => {
    const step = SAVE_DO.steps.find((s) => s.id === "m0-save-as");
    if (!step || step.kind !== "sim") throw new Error("missing step");
    const r = run(step.check, [ev({ type: "saved", path: "Documents/Timesheets/TimeSheEt 12-12-2022.txt", folder: "Documents/Timesheets", name: "TimeSheEt 12-12-2022.txt" })]);
    expect(r.status).toBe("fail");
  });
  it("passes the exact name in the right folder, with or without .txt", () => {
    expect(saveReason(SAVE_NAME, SAVE_FOLDER, "Documents/Timesheets", "Timesheet 14-11-2026").status).toBe("pass");
    expect(run(saveAsStep(SAVE_NAME, SAVE_FOLDER), [ev({ type: "saved", path: "Documents/Timesheets/Timesheet 14-11-2026.txt", folder: "Documents/Timesheets", name: "Timesheet 14-11-2026.txt" })]).status).toBe("pass");
  });
  it("fails the right name in the wrong folder", () => {
    const r = saveReason(SAVE_NAME, SAVE_FOLDER, "Documents/Invoices", SAVE_NAME);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain("It belongs in the Timesheets folder");
  });
  it("fails the computer's made-up name", () => {
    expect(fileNameReason(SAVE_NAME, "Untitled")).toContain("the name the computer made up");
  });
  it("fails a missing date", () => {
    expect(fileNameReason(SAVE_NAME, "Timesheet")).toContain("missing");
  });
  it("waits until something is saved", () => {
    expect(run(saveAsStep(SAVE_NAME, SAVE_FOLDER), []).status).toBe("pending");
  });
});

describe("mouse on the desktop", () => {
  it("select passes the Recycle Bin and fails another icon", () => {
    expect(run(selectStep("Recycle Bin"), [ev({ type: "selected", name: "Recycle Bin" })]).status).toBe("pass");
    expect(run(selectStep("Recycle Bin"), [ev({ type: "selected", name: "Rotas" })]).status).toBe("fail");
  });
  it("open nudges after one click and passes after a double-click", () => {
    expect(run(openStep("Rotas"), [ev({ type: "selected", name: "Rotas" })]).status).toBe("pending");
    expect(run(openStep("Rotas"), [ev({ type: "selected", name: "Rotas" }), ev({ type: "opened", app: "explorer", name: "Rotas", path: "Desktop/Rotas" })]).status).toBe("pass");
  });
  it("drag passes into Finance and fails anywhere else", () => {
    expect(run(moveStep("Invoice 4417.pdf", "Finance"), [ev({ type: "moved", name: "Invoice 4417.pdf", from: "Desktop", to: "Desktop/Finance" })]).status).toBe("pass");
    expect(run(moveStep("Invoice 4417.pdf", "Finance"), [ev({ type: "moved", name: "Invoice 4417.pdf", from: "Desktop", to: "Desktop/Rotas" })]).status).toBe("fail");
  });
});

describe("windows: the right button", () => {
  it("maximise passes the square and fails the line, naming it", () => {
    const check = windowStep("explorer", "maximised");
    expect(run(check, [ev({ type: "maximised", app: "explorer" })]).status).toBe("pass");
    const r = run(check, [ev({ type: "minimised", app: "explorer" })]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain("Minimise (the line)");
  });
  it("minimise fails the X", () => {
    const r = run(windowStep("notepad", "minimised"), [ev({ type: "closed", app: "notepad" })]);
    expect(reasonOf(r)).toContain("Close (the X)");
  });
  it("the wrong window is named", () => {
    const r = run(windowStep("explorer", "closed"), [ev({ type: "closed", app: "notepad" })]);
    expect(reasonOf(r)).toContain("That was Notepad");
  });
  it("switching accepts a restore of the right app", () => {
    expect(run(windowStep("notepad", "focused"), [ev({ type: "restored", app: "notepad" })]).status).toBe("pass");
  });
});

describe("copy and paste", () => {
  const check = copyPasteStep(COPY_SEED, "Order 5520", "Order number:");
  it("passes a copy then a paste in the right place", () => {
    expect(run(check, [ev({ type: "copied", text: "Order 5520" }), ev({ type: "typed", app: "notepad", text: COPY_SEED + " Order 5520" }), ev({ type: "pasted", app: "notepad", text: "Order 5520" })]).status).toBe("pass");
  });
  it("fails copying too much", () => {
    const r = run(check, [ev({ type: "copied", text: "Order 5520 arrive" })]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain('You copied "Order 5520 arrive"');
  });
  it("fails typing it instead of pasting", () => {
    const r = run(check, [ev({ type: "typed", app: "notepad", text: COPY_SEED + " Order 5520" })]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain("You typed it");
  });
  it("fails a paste in the wrong place", () => {
    const r = run(check, [ev({ type: "copied", text: "Order 5520" }), ev({ type: "typed", app: "notepad", text: "Order 5520" + COPY_SEED }), ev({ type: "pasted", app: "notepad", text: "Order 5520" })]);
    expect(reasonOf(r)).toContain("wrong place");
  });
});

describe("delete then undo", () => {
  const check = deleteThenUndoStep(UNDO_SEED, "Friday");
  it("passes delete then undo", () => {
    const events = [ev({ type: "typed", app: "notepad", text: "The pallets arrive on  morning." }), ev({ type: "undone", app: "notepad", text: UNDO_SEED })];
    expect(run(check, events).status).toBe("pass");
  });
  it("fails undo before deleting anything", () => {
    expect(run(check, [ev({ type: "undone", app: "notepad", text: UNDO_SEED })]).status).toBe("fail");
  });
  it("fails typing the word back in", () => {
    const events = [ev({ type: "typed", app: "notepad", text: "The pallets arrive on  morning." }), ev({ type: "typed", app: "notepad", text: UNDO_SEED })];
    const r = run(check, events);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).toContain("You typed Friday back in");
  });
});

describe("find the file", () => {
  it("passes opening Invoice 4420, and says search ignores case", () => {
    const r = run(findFileStep("Invoice 4420.pdf"), [ev({ type: "searched", query: "invoice 4420" }), ev({ type: "opened", app: "pdf", name: "Invoice 4420.pdf" })]);
    expect(r.status).toBe("pass");
    expect(r.status === "pass" && r.note).toContain("does not mind small or capital letters");
  });
  it("fails another invoice", () => {
    expect(run(findFileStep("Invoice 4420.pdf"), [ev({ type: "opened", app: "pdf", name: "Invoice 4417.pdf" })]).status).toBe("fail");
  });
});

describe("order the steps", () => {
  it("passes the right order and fails another without giving the answer", () => {
    expect(orderReason(SAVE_ORDER, SAVE_ORDER)).toBeNull();
    const wrong = [SAVE_ORDER[0], SAVE_ORDER[2], SAVE_ORDER[1], SAVE_ORDER[3]];
    const r = orderReason(SAVE_ORDER, wrong);
    expect(r).toContain("is not number 2");
  });
});

describe("typing practice", () => {
  it("measures speed and accuracy", () => {
    expect(wordsPerMinute(200, 60000)).toBe(40);
    expect(accuracy("abcd", "abxd")).toBe(0.75);
  });
  it("a sentence must be exact", () => {
    const s = "Please find the timesheet attached.";
    expect(run(sentenceStep(s), typing("please find the timesheet attached.")).status).toBe("fail");
    expect(run(sentenceStep(s), typing(s)).status).toBe("pass");
  });
});

describe("step data", () => {
  const all = [MOUSE_DO, KEYBOARD_DO, WINDOWS_DO, COPY_DO, SAVE_DO, TYPING_DO];
  it("every lesson has steps, two hints each, and a Do it for me", () => {
    for (const d of all) {
      expect(d.steps.length).toBeGreaterThan(0);
      for (const s of d.steps) {
        expect(s.hints).toHaveLength(2);
        if (s.kind === "sim") expect(s.perform.length).toBeGreaterThan(0);
      }
    }
  });
  it("formats differ across the six lessons", () => {
    expect(new Set(all.map((d) => d.format)).size).toBe(6);
  });
  it("no user copy has an em-dash", () => {
    expect(JSON.stringify(all)).not.toMatch(/\u2014/);
  });
});

/* The simulator's own event shapes (app/desk-ready/v2/win11/types.ts), so the
 * adapter and the checks stay aligned with what it really emits. */
describe("with the simulator's real event shapes", () => {
  const raw = (e: Record<string, unknown>) => adaptEvent({ t: (t += 100), ...e } as SimEvent);
  it("a paste arrives as typed (whole box) then pasted (the clip), and passes", () => {
    const check = copyPasteStep(COPY_SEED, "Order 5520", "Order number:");
    const events = [
      raw({ type: "copied", source: "notepad", text: "Order 5520" }),
      raw({ type: "typed", windowId: "w1", text: COPY_SEED + " ", inserted: " ", removed: "" }),
      raw({ type: "typed", windowId: "w1", text: COPY_SEED + " Order 5520", inserted: "Order 5520", removed: "" }),
      raw({ type: "pasted", target: "notepad", text: "Order 5520" }),
    ];
    expect(run(check, events).status).toBe("pass");
  });
  it("undo with nothing typed, as the simulator logs it, fails", () => {
    const r = run(oopsUndoStep("oops"), [raw({ type: "undone", app: "notepad", windowId: "w1", text: "", before: "" })]);
    expect(r.status).toBe("fail");
  });
  it("typing oops then undo, as the simulator logs it, passes", () => {
    const typed = ["o", "oo", "oop", "oops"].map((x) => raw({ type: "typed", windowId: "w1", text: x, inserted: x.slice(-1), removed: "" }));
    expect(run(oopsUndoStep("oops"), [...typed, raw({ type: "undone", app: "notepad", windowId: "w1", text: "", before: "oops" })]).status).toBe("pass");
  });
  it("a save reads the folder, not the file's own path", () => {
    const e = raw({ type: "saved", path: "Documents/Timesheets/TimeSheEt 12-12-2022.txt", name: "TimeSheEt 12-12-2022.txt", folder: "Documents/Timesheets", content: "", replaced: false, via: "saveAs" });
    const r = run(saveAsStep(SAVE_NAME, SAVE_FOLDER), [e]);
    expect(r.status).toBe("fail");
    expect(reasonOf(r)).not.toContain("It belongs in");
    const ok = raw({ type: "saved", path: "Documents/Timesheets/Timesheet 14-11-2026.txt", name: "Timesheet 14-11-2026.txt", folder: "Documents/Timesheets", content: "", replaced: false, via: "saveAs" });
    expect(run(saveAsStep(SAVE_NAME, SAVE_FOLDER), [ok]).status).toBe("pass");
  });
  it("desktop selection, file opening, moves and right-clicks are read", () => {
    expect(run(selectStep("Recycle Bin"), [raw({ type: "selected", where: "desktop", paths: ["Recycle Bin"] })]).status).toBe("pass");
    expect(run(openStep("Rotas"), [raw({ type: "opened", app: "explorer", windowId: "w2", path: "Desktop/Rotas" })]).status).toBe("pass");
    expect(run(findFileStep("Invoice 4420.pdf"), [raw({ type: "fileOpened", path: "Documents/Invoices/Invoice 4420.pdf", name: "Invoice 4420.pdf", app: "none" })]).status).toBe("pass");
    expect(run(moveStep("Invoice 4417.pdf", "Finance"), [raw({ type: "moved", name: "Invoice 4417.pdf", from: "Desktop", to: "Desktop/Finance", path: "Desktop/Finance/Invoice 4417.pdf", how: "drag" })]).status).toBe("pass");
  });
});

describe("fixes found in the live play-through", () => {
  it("pressing maximise by mistake says how to undo it", () => {
    const r = run(windowStep("notepad", "minimised"), [ev({ type: "maximised", app: "notepad" })]);
    expect(reasonOf(r)).toContain("Press the same square again");
  });
});
