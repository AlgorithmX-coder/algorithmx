import { describe, expect, it } from "vitest";
import { COPY_DO, KEYBOARD_DO, MOUSE_DO, SAVE_DO, TYPING_DO, WINDOWS_DO } from "./m0Steps";
import type { SimStep } from "../shell/types";
import { ensure, restore } from "../win11/ensure";
import { northfieldFs, northfieldMail } from "../win11/seed";
import { applyFs, findByPath } from "../win11/fs";

/* Module 0 on the ONE remembered computer (desk2:pc): no step brings its own
 * file system any more, and each step's needs make its starting point true
 * on a computer someone has already used (Module 1 played first, files
 * moved, practice notes saved over). */

const NOW = new Date(2026, 11, 2, 9, 0).getTime();
const sims = [MOUSE_DO, KEYBOARD_DO, WINDOWS_DO, COPY_DO, SAVE_DO, TYPING_DO].flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));

/** A computer after some careless use: the mouse lesson's folders gone, the
 * invoice already filed, a practice note saved over, Invoice 4420 binned. */
function used() {
  let fs = northfieldFs();
  const pc0 = ensure({ fs, mail: northfieldMail(NOW) }, MOUSE_DO.steps[0].kind === "sim" ? MOUSE_DO.steps[0].seed!.needs! : {}, NOW);
  fs = pc0.fs;
  const inv = findByPath(fs, "Desktop/Invoice 4417.pdf")!.id;
  fs = applyFs(fs, { type: "move", ids: [inv], to: findByPath(fs, "Desktop/Finance")!.id, now: NOW }).fs;
  fs = applyFs(fs, { type: "delete", ids: [findByPath(fs, "Desktop/Rotas")!.id], now: NOW }).fs;
  fs = applyFs(fs, { type: "delete", ids: [findByPath(fs, "Documents/Invoices/Invoice 4420.pdf")!.id], now: NOW }).fs;
  fs = applyFs(fs, { type: "writeFile", parent: findByPath(fs, "Documents")!.id, name: "Greeting.txt", content: "Hello", now: NOW }).fs;
  return { fs, mail: northfieldMail(NOW) };
}

describe("Module 0 on the shared practice computer", () => {
  it("no step brings a file system of its own", () => {
    for (const s of sims) expect(s.seed?.fs, s.id).toBeUndefined();
  });
  it("every step with a seed starts from what it needs, on a used computer", () => {
    for (const s of sims) {
      if (!s.seed?.needs) continue;
      const pc = ensure(used(), s.seed.needs, NOW);
      for (const f of s.seed.needs.files ?? []) {
        const n = findByPath(pc.fs, f.path);
        expect(n, `${s.id}: ${f.path}`).toBeDefined();
        if (f.fresh) expect(n?.content, `${s.id}: ${f.path} put back as written`).toBe(f.content);
      }
      for (const p of s.seed.needs.clear ?? []) expect(findByPath(pc.fs, p), `${s.id}: ${p} cleared`).toBeUndefined();
    }
  });
  it("the drag step can file the invoice again after it was filed before", () => {
    const drag = MOUSE_DO.steps.find((s) => s.id === "m0-mouse-drag") as SimStep;
    const pc = ensure(used(), drag.seed!.needs!, NOW);
    expect(findByPath(pc.fs, "Desktop/Invoice 4417.pdf")).toBeDefined();
    expect(findByPath(pc.fs, "Desktop/Finance/Invoice 4417.pdf")).toBeUndefined();
  });
  it("ensure leaves the learner's own work alone", () => {
    const start = used();
    const mine = applyFs(start.fs, { type: "writeFile", parent: findByPath(start.fs, "Documents")!.id, name: "My notes.txt", content: "Mine", now: NOW }).fs;
    let pc = { ...start, fs: mine };
    for (const s of sims) if (s.seed?.needs) pc = ensure(pc, s.seed.needs, NOW);
    expect(findByPath(pc.fs, "Documents/My notes.txt")?.content).toBe("Mine");
    expect(findByPath(pc.fs, "Documents/Timesheets/Timesheet 23-11-2026.xlsx")).toBeDefined();
  });
  it("Put this step back restores a step's practice note exactly", () => {
    const back = KEYBOARD_DO.steps.find((s) => s.id === "m0-keys-backspace") as SimStep;
    const pc = restore(used(), back.seed!.needs!, NOW);
    expect(findByPath(pc.fs, "Documents/Greeting.txt")?.content).toBe("Helloo");
  });
});
