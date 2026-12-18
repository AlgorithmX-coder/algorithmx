import { describe, expect, it } from "vitest";
import type { SimEvent, StepCtx } from "./sim";
import type { SimStep } from "./types";
import { stepAnswers } from "./answers";
import { ensure } from "../win11/ensure";
import { findByPath } from "../win11/fs";
import { northfieldFs } from "../win11/seed";
import { createController, freshState } from "../win11/controller";
import type { EventInput, SimState } from "../win11/types";
import { CHASE_DO, M2_SIM_STEPS } from "../modules/m2Steps";
import { FILES_DO, M1_SIM_STEPS } from "../modules/m1Steps";
import { ADDR } from "../modules/m1Checks";

/* UAT 18 Dec: in Module 2's "sorry, here is the right timesheet" step,
 * attaching the 23-11 timesheet (the one Module 1 sends) set off Module 1's
 * answer from Priya. Only the step's own colleagues may write back now. */

const NOW = new Date(2026, 11, 14, 11, 0).getTime();
const step = (id: string) => M2_SIM_STEPS.find((s) => s.id === id)!;

describe("whose answers a Do it step allows", () => {
  it("a step's own rules, or those of the step its run began with", () => {
    expect(stepAnswers(CHASE_DO.steps, 1)).toEqual(["r-m2-priya-rightweek"]);
    expect(stepAnswers(FILES_DO.steps, 0)).toEqual(["r-priya-timesheet"]);
    /* a step that brings no colleagues lets nobody answer */
    expect(stepAnswers(FILES_DO.steps, 2)).toEqual([]);
    /* a step with no seed carries on from the one before */
    const carry = [FILES_DO.steps[0], { ...(FILES_DO.steps[1] as SimStep), seed: undefined }];
    expect(stepAnswers(carry, 1)).toEqual(["r-priya-timesheet"]);
  });
});

describe("Module 2, sorry with the right file: no stray answer from Module 1", () => {
  /** The remembered computer after Module 1, at Module 2's step. */
  function play(attach: string, scoped: boolean) {
    const s = step("m2-sorry-file");
    let st: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    let pc = { fs: st.fs, mail: st.mail };
    for (const x of M1_SIM_STEPS) if (x.seed?.needs) pc = ensure(pc, x.seed.needs, NOW);
    pc = ensure(pc, s.seed!.needs!, NOW);
    st = { ...st, fs: pc.fs, mail: pc.mail };
    const log: SimEvent[] = [];
    let clock = NOW;
    const ctl = createController(
      () => st,
      (fn) => {
        st = fn(st);
      },
      (e: EventInput) => log.push({ t: log.length + 1, ...(e as object) } as SimEvent),
      () => clock,
    );
    if (scoped) ctl.mail.answerOnly(() => stepAnswers(CHASE_DO.steps, 1));
    const w = ctl.mail.open();
    ctl.mail.compose(w, "reply", "m2-priya-wrongweek");
    ctl.mail.typeBody(w, "Hi Priya,\nSorry, I sent the wrong week. The right one is attached.\nThanks,\nJordan");
    ctl.mail.attachNode(w, findByPath(st.fs, `Documents/Timesheets/${attach}`)!.id);
    ctl.mail.send(w);
    clock += 60_000;
    ctl.mail.tick();
    const ctx: StepCtx = { events: [], raw: log, mail: st.mail };
    const fromPriya = st.mail.messages.filter((m) => m.folder === "inbox" && m.from.address === ADDR.priya && m.inReplyTo && log.some((e) => e.type === "mailSent" && e.id === m.inReplyTo));
    return { result: s.check(ctx), replies: fromPriya.map((m) => m.body.split("\n")[0]) };
  }

  it("the cause: with every rule allowed, Module 1's Priya answers the wrong file", () => {
    expect(play("Timesheet 23-11-2026.xlsx", false).replies).toEqual(["Got it, thank you Jordan. That's everything I need for this week's pay run."]);
  });
  it("the tester's case: the 23-11 file gets the step's own 'not quite', and nobody writes back", () => {
    const r = play("Timesheet 23-11-2026.xlsx", true);
    expect(r.result.status).toBe("fail");
    expect(r.result.status === "fail" && r.result.reason).toMatch(/week of 23 November/);
    expect(r.replies).toEqual([]);
  });
  it("the right file passes, and only Priya's own answer for this step arrives, once", () => {
    const r = play("Timesheet 16-11-2026.xlsx", true);
    expect(r.result.status).toBe("pass");
    expect(r.replies).toEqual(["That's the one, thanks Jordan."]);
  });
  it("another wrong file (14-11, the week first sent) is still refused, with no answer", () => {
    const r = play("Timesheet 14-11-2026.txt", true);
    expect(r.result.status).toBe("fail");
    expect(r.replies).toEqual([]);
  });
});
