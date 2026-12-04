import { describe, expect, it } from "vitest";
import { emptyTeams, type CallRecord, type Voicemail } from "./tmState";
import { ensureTeams, restoreTeams } from "./teamsNeeds";
import { addCalls, advance, callsOf, clockOf, linesAt, markHeard, reachedEnd, unheard, voicemailsOf } from "./voicemail";

const NOW = 1_700_000_000_000;
const VM: Voicemail = {
  id: "vm-kent",
  name: "Mr Ahmed",
  company: "Kent Bakery",
  number: "0116 496 0738",
  at: NOW - 600_000,
  seconds: 24,
  lines: [
    { at: 0, text: "Hello, it's Mr Ahmed from Kent Bakery." },
    { at: 7, text: "We need 30 sacks on Thursday, not 20." },
    { at: 16, text: "Please ring me back on 0116 496 0738 before 4pm." },
  ],
  heard: false,
};
const CALL: CallRecord = { id: "c1", name: "Tom Hale", company: "Harlow Packaging", number: "01632 960 552", at: NOW - 3_600_000, way: "in", seconds: 134 };

describe("the desk phone", () => {
  it("shows the clock as minutes and seconds", () => {
    expect(clockOf(7)).toBe("0:07");
    expect(clockOf(24.9)).toBe("0:24");
    expect(clockOf(75)).toBe("1:15");
    expect(clockOf(-3)).toBe("0:00");
  });

  it("shows transcript lines as playback passes them", () => {
    expect(linesAt(VM, 0).map((l) => l.at)).toEqual([0]);
    expect(linesAt(VM, 6.9)).toHaveLength(1);
    expect(linesAt(VM, 7)).toHaveLength(2);
    expect(linesAt(VM, 15)).toHaveLength(2);
    expect(linesAt(VM, 24)).toHaveLength(3);
    expect(linesAt(VM, 99)).toHaveLength(3);
  });

  it("is heard only once playback reaches the end", () => {
    expect(reachedEnd(VM, 23.9)).toBe(false);
    expect(reachedEnd(VM, 24)).toBe(true);
    expect(advance(VM, 20, 3)).toEqual({ pos: 23, ended: false });
    expect(advance(VM, 23, 3)).toEqual({ pos: 24, ended: true });
    const t = { ...emptyTeams(), voicemails: [VM] };
    expect(unheard(t)).toBe(1);
    const h = markHeard(t, VM.id);
    expect(unheard(h)).toBe(0);
    expect(markHeard(h, VM.id)).toBe(h);
  });

  it("adds a step's voicemails and calls when missing, leaving the learner's alone", () => {
    let t = ensureTeams(emptyTeams(), { voicemails: [VM], calls: [CALL] }, NOW);
    expect(t.voicemails).toHaveLength(1);
    expect(t.calls).toHaveLength(1);
    t = markHeard(t, VM.id);
    const again = ensureTeams(t, { voicemails: [VM], calls: [CALL] }, NOW);
    expect(again.voicemails![0].heard).toBe(true);
    expect(again.calls).toHaveLength(1);
    expect(addCalls(again, [CALL])).toBe(again);
  });

  it("puts a step's voicemails back unheard", () => {
    const heard = markHeard(ensureTeams(emptyTeams(), { voicemails: [VM] }, NOW), VM.id);
    const back = restoreTeams(heard, { voicemails: [VM] }, NOW);
    expect(back.voicemails).toHaveLength(1);
    expect(back.voicemails![0].heard).toBe(false);
  });

  it("lists newest first", () => {
    const older: Voicemail = { ...VM, id: "vm-old", at: NOW - 86_400_000 };
    const t = { ...emptyTeams(), voicemails: [older, VM], calls: [CALL, { ...CALL, id: "c2", at: NOW }] };
    expect(voicemailsOf(t).map((v) => v.id)).toEqual(["vm-kent", "vm-old"]);
    expect(callsOf(t).map((c) => c.id)).toEqual(["c2", "c1"]);
  });
});
