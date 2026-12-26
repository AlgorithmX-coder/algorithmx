import { describe, expect, it } from "vitest";
import { performMail, type PerformKit } from "./perform";
import { kit, type Kit } from "../../modules/xlTestKit";
import { M1_SIM_STEPS } from "../../modules/m1Steps";
import { ADDR } from "../../modules/m1Checks";
import type { CheckResult } from "../../shell/sim";

/* "Do it for me" for Outlook, run for real on the headless practice
 * computer (the same controller the simulator runs): the pointer and the
 * pauses do nothing here, everything else is the real thing. */

const step = (id: string) => M1_SIM_STEPS.find((s) => s.id === id)!;
const say = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));

/** A PerformKit with no screen. `onPoint` runs as the pointer reaches a control. */
function screenless(k: Kit, onPoint: (sim: string) => void = () => {}): PerformKit {
  let last = { x: 0, y: 0 };
  return {
    ctl: k.ctl,
    point: async (sim) => {
      onPoint(sim);
      return true;
    },
    settle: async () => {},
    sleep: async () => {},
    setGhost: () => {},
    find: () => null,
    st: k.get,
    root: { querySelector: () => null, querySelectorAll: () => [] } as unknown as HTMLElement,
    last: () => last,
    setLast: (p) => {
      last = p;
    },
    toDesign: (x, y) => ({ x, y }),
  };
}

async function doItForMe(id: string, k: Kit, onPoint?: (sim: string) => void) {
  const pk = screenless(k, onPoint);
  for (const p of step(id).perform) await performMail(p.action, p.arg, pk);
  return step(id).check({ ...k.ctx(), now: Date.now() });
}

const timesheetStep = () => kit(step("m1-files-timesheet").seed);
const priya = { name: "Priya Shah", address: ADDR.priya };

describe("Do it for me, Module 1 Lesson 4 step 1 (new mail to Priya with the timesheet)", () => {
  it("from a fresh step, it sends the right email", async () => {
    const r = await doItForMe("m1-files-timesheet", timesheetStep());
    expect(r.status, say(r)).toBe("pass");
  });

  it("UAT 26 Dec: the To box losing the keyboard while the pointer moves does not leave a stray pri beside Priya Shah", async () => {
    const k = timesheetStep();
    /* a click on the page (or on another window) as the pointer reaches
     * Priya in the list: the To box turns what is typed in it into an address */
    const r = await doItForMe("m1-files-timesheet", k, (sim) => {
      if (sim.startsWith("outlook.compose.suggest.")) k.ctl.mail.commitTyped(k.ctl.mail.mainId()!, "to");
    });
    expect(r.status, say(r)).toBe("pass");
    const sent = k.log.filter((e) => e.type === "mailSent").pop() as unknown as { to: string[] } | undefined;
    expect(sent?.to).toEqual([ADDR.priya]);
  });

  it("the same while it is still typing the name", async () => {
    const k = timesheetStep();
    let once = false;
    const r = await doItForMe("m1-files-timesheet", k, (sim) => {
      if (sim === "outlook.compose.to" && !once) {
        once = true;
        k.ctl.mail.setInput(k.ctl.mail.mainId()!, "to", "p");
        k.ctl.mail.commitTyped(k.ctl.mail.mainId()!, "to");
      }
    });
    expect(r.status, say(r)).toBe("pass");
  });

  it("with a draft to Priya the learner popped out into its own window (open or minimised), it still writes and sends a new one", async () => {
    for (const minimise of [false, true]) {
      const k = timesheetStep();
      const m = k.ctl.mail;
      const main = m.mainId()!;
      m.compose(main, "new");
      m.addRecipient(main, "to", priya, "suggestion", "pri");
      m.updateCompose(main, { subject: "Times" });
      const pop = m.popOut(main)!;
      if (minimise) k.ctl.minimise(pop);
      const r = await doItForMe("m1-files-timesheet", k);
      expect(r.status, `${minimise ? "minimised" : "open"}: ${say(r)}`).toBe("pass");
    }
  });

  it("with half a name, a wrong person or the right person already in a draft in the main window, it starts a new one and sends it", async () => {
    for (const set of [(c: Kit["ctl"]["mail"], w: string) => c.setInput(w, "to", "pri"), (c: Kit["ctl"]["mail"], w: string) => c.addRecipient(w, "to", { name: "Tom Hale", address: "tom.hale@harlowpackaging.example" }, "suggestion"), (c: Kit["ctl"]["mail"], w: string) => c.addRecipient(w, "to", priya, "suggestion")]) {
      const k = timesheetStep();
      const w = k.ctl.mail.mainId()!;
      k.ctl.mail.compose(w, "new");
      set(k.ctl.mail, w);
      const r = await doItForMe("m1-files-timesheet", k);
      expect(r.status, say(r)).toBe("pass");
    }
  });
});
