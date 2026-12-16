import { describe, expect, it } from "vitest";
import { practisesOf, type CallsPractise, type SpotPractise } from "../engine/types";
import { MODULE_LIST, getModule } from "./index";
import { MODULE_7, OPS_MEETING } from "./module7";
import { hangUpAt, walkCall, rightOn } from "@/app/corporate-v2/modules/cyber-m7/logic";

const [MINUTES, CALL] = practisesOf(MODULE_7.tracks.general!) as [SpotPractise, CallsPractise];
const text = JSON.stringify(MODULE_7);

describe("AI Cleared Module 7, Meetings, voices and fakes", () => {
  it("is in the list, sixth in the running order, with the same length and pass mark as the others", () => {
    expect(MODULE_LIST.map((m) => m.n)).toEqual([1, 2, 3, 4, 6, 7, 5]);
    expect(getModule(7)).toMatchObject({ n: 7, place: 6, title: MODULE_7.title });
    expect(MODULE_LIST.find((m) => m.n === 7)).toMatchObject({ title: MODULE_7.title, minutes: MODULE_7.minutes, available: true });
    expect(MODULE_7.passMark).toBe(4);
    expect(MODULE_7.tracks.general!.prove).toHaveLength(5);
  });

  it("numbers every module out of the full list on its first screen", () => {
    MODULE_LIST.forEach((m, i) => {
      const intro = getModule(m.n)!.learn[0];
      expect(intro.kind === "intro" && intro.eyebrow.startsWith(`Module ${i + 1} of ${MODULE_LIST.length} ·`)).toBe(true);
    });
  });

  it("runs the minutes check first, then one call asking for an urgent payment", () => {
    expect(MINUTES.kind).toBe("spot");
    expect(CALL.kind).toBe("calls");
    expect(CALL.calls).toHaveLength(1);
    expect(CALL.calls[0].genuine).toBe(false);
    expect(CALL.calls[0].opening.join(" ")).toMatch(/pay/i);
  });

  it("plants a minutes mistake that turns the transcript's not-yet into a yes", () => {
    const said = OPS_MEETING.transcript!.map((l) => l.line).join(" ");
    expect(said).toMatch(/Nothing changes until/);
    expect(MINUTES.sentences[MINUTES.errorIndex]).toMatch(/confirmed/);
    expect(MINUTES.material?.kind).toMatch(/^Meeting recap, Thursday, [0-9]+ minutes$/);
    /* the account rule: the scene says the company allows meeting notes in its account */
    expect(MINUTES.task).toMatch(/your company allows/);
  });

  it("makes ringing back on a number you hold the red-button answer at every turn", () => {
    const call = CALL.calls[0];
    call.turns.forEach((_, ti) => {
      const h = hangUpAt(call, ti);
      expect(h).not.toBeNull();
      expect(call.turns[ti].options[h!].grade).toBe("best");
    });
    /* every route through the call ends */
    for (const o of call.turns[0].options.map((_, i) => i)) {
      const first = call.turns[0].options[o];
      const path = first.next === undefined ? [o] : [o, 0];
      expect(walkCall(call, path).ended).toBe(true);
    }
    expect(rightOn(walkCall(call, [2]))).toBe(false);
  });

  it("uses only Ofcom drama numbers, no real addresses and no sort codes", () => {
    const phones = text.match(/\b0[0-9]{3,4} ?[0-9]{3} ?[0-9]{3,4}\b/g) ?? [];
    expect(phones.length).toBeGreaterThan(0);
    for (const p of phones) expect(p).toMatch(/^(07700 ?900|01632 ?960|020 ?7946 ?0)/);
    expect(text).not.toMatch(/@/);
    expect(text).not.toMatch(/\b[0-9]{2}-[0-9]{2}-[0-9]{2}\b/);
  });

  it("makes no legal claim and never says required by law", () => {
    expect(text).not.toMatch(/required by law|the law says|illegal/i);
  });
});

describe("Module 7 review fixes", () => {
  it("asks everyone before the transcript starts, and the minutes say so", () => {
    const lines = OPS_MEETING.transcript!.map((l) => l.line);
    const asked = lines.findIndex((l) => /is everyone fine with me turning on the transcript/i.test(l));
    const started = lines.findIndex((l) => /It is on now/.test(l));
    expect(asked).toBe(0);
    expect(started).toBeGreaterThan(asked);
    expect(lines.slice(0, started).join(" ")).not.toMatch(/I have started/);
    expect(MINUTES.sentences[0]).toMatch(/asked first/);
  });

  it("teaches looking the number up and dialling it, never a number on the screen or from the caller", () => {
    expect(text).not.toMatch(/number you (already )?hold/);
    expect(text).toMatch(/faked call can show the real number/);
    expect(text).toMatch(/Never use a number they give you/);
  });

  it("says of Arup only what the source says, and makes no absolute promise", () => {
    expect(text).toMatch(/confirmed it was the victim of a fraud, reported at about £20m/);
    expect(text).not.toMatch(/lost about £20m/);
    expect(text).not.toMatch(/cannot be\./);
    expect(text).not.toMatch(/happy to be checked/);
    expect(text).toMatch(/should be fine with being checked/);
  });

  it("dates the call from the meeting, the day after it", () => {
    expect(CALL.after).toBe("Thu");
    expect(CALL.calls[0].time.startsWith("Fri ")).toBe(true);
  });
});
