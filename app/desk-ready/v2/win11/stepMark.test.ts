import { describe, expect, it } from "vitest";
import { createController, freshState } from "./controller";
import { ensure, restore } from "./ensure";
import { MAIL_PEOPLE as P, northfieldFs } from "./seed";
import { settlePending, storyTimes } from "./outlook/storyTimes";
import { settleTeamsPending, teamsStoryTimes } from "./teams/tmState";
import { markNew, splitPending } from "./stepMark";
import type { EventInput, SimState } from "./types";
import type { Needs } from "./ensure";
import { CHAT_DO } from "../modules/m3Steps";

/* UAT 18 Dec follow-up to #1605 and #1608: on a step with a story clock, a
 * learner sent a message, then reloaded the page before the answer came.
 * The reload starts the step's clock again (15:10), so the message looked
 * "sent after now" and the colleague's answer came in at once, quietly,
 * with no pop-up, while the learner was still on that step. Now each answer
 * remembers the step it was sent on, and a reload of that step lets it come
 * in the usual way. */

const at = (h: number, m: number, s = 0) => new Date(2026, 11, 21, h, m, s).getTime();
const STORY = at(15, 10); // every step of Module 3 Lesson 4 starts at 15:10
const PRINTER = "m3l4/m3-chat-printer";
const CREDIT = "m3l4/m3-chat-credit";
const needsOf = (i: number): Needs => (CHAT_DO.steps[i] as { seed: { needs: Needs } }).seed.needs;

/** A practice computer on a Module 3 Lesson 4 step, its clock and step mark. */
function desk(step: number, mark: string | undefined, st0?: SimState) {
  let st: SimState = st0 ?? freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
  if (!st0) {
    const pc = ensure({ fs: st.fs, mail: st.mail, teams: st.teams }, needsOf(step), STORY);
    st = { ...st, fs: pc.fs, mail: pc.mail, teams: pc.teams ?? st.teams };
  }
  const events: EventInput[] = [];
  const d = { clock: STORY, events, get: () => st };
  const ctl = createController(
    () => st,
    (fn) => {
      st = fn(st);
    },
    (e) => events.push(e),
    () => d.clock,
    () => mark,
  );
  return Object.assign(d, { ctl });
}

/** What the simulator does as a step's page loads (Win11.tsx): answers on
 *  their way are settled, and every message is dated before the clock. */
function reload(st: SimState, step: number, mark: string | undefined, now = STORY): SimState {
  const needs = needsOf(step);
  const mail = storyTimes(settlePending(st.mail, now, (needs.rules ?? []).map((r) => r.id), mark), now);
  const teams = teamsStoryTimes(settleTeamsPending(st.teams, now, (needs.teams?.rules ?? []).map((r) => r.id), mark), now);
  return { ...st, mail, teams, toasts: [] };
}

function askSarah(d: ReturnType<typeof desk>, text: string) {
  const w = d.ctl.teams.open("chat");
  d.ctl.teams.openChat(w, "chat-daniel");
  d.ctl.teams.setDraft(w, "chat-sarah", text);
  d.ctl.teams.send(w, "chat-sarah");
}
function emailTom(d: ReturnType<typeof desk>, body: string) {
  const w = d.ctl.mail.open();
  d.ctl.mail.compose(w, "new");
  d.ctl.mail.addRecipient(w, "to", P.tom, "suggestion");
  d.ctl.mail.typeBody(w, body);
  d.ctl.mail.send(w, { subject: true });
}
const sarah = (st: SimState) => st.teams.chats.find((c) => c.id === "chat-sarah")!;
const fromTom = (st: SimState) => st.mail.messages.filter((m) => m.from.address === P.tom.address && m.folder === "inbox" && m.inReplyTo);
const popped = (d: ReturnType<typeof desk>) => d.events.filter((e) => e.type === "chatReceived" || e.type === "mailReceived");

describe("Teams: an answer to this step's own message, after a reload", () => {
  it("the tester's case: a message to Sarah that has not passed yet, then a reload: Sarah's answer still pops up, dated at the clock", () => {
    const a = desk(0, PRINTER);
    a.clock = at(15, 10, 8); // eight seconds into the step
    askSarah(a, "Hi Sarah, quick one");
    expect(a.get().teams.pending).toHaveLength(1);
    expect(a.get().teams.pending[0].step).toBe(PRINTER);

    const st = reload(a.get(), 0, PRINTER);
    expect(st.teams.pending).toHaveLength(1); // still on its way
    expect(st.teams.pending[0].dueAt).toBe(STORY + 4000); // its usual wait, from the clock
    expect(sarah(st).messages.at(-1)!.text).toBe("Hi Sarah, quick one");
    expect(sarah(st).messages.at(-1)!.time).toBeLessThan(STORY);

    const b = desk(0, PRINTER, st);
    b.clock = STORY + 2000;
    b.ctl.teams.tick();
    expect(popped(b)).toHaveLength(0); // not yet
    b.clock = STORY + 4000;
    b.ctl.teams.tick();
    expect(popped(b)).toHaveLength(1); // the usual arrival, pop-up and all
    const [ask, answer] = sarah(b.get()).messages.slice(-2);
    expect(answer.text).toMatch(/working again/);
    expect(answer.time).toBe(STORY + 4000); // the clock as it comes in, never after it
    expect(answer.time).toBeGreaterThanOrEqual(ask.time);
    expect(b.get().teams.pending).toHaveLength(0);
  });

  it("an answer set off on another step (the step before) still comes in quietly at once (#1608)", () => {
    const a = desk(0, PRINTER);
    a.clock = at(15, 10, 8);
    askSarah(a, "Hi Sarah, is the warehouse printer fixed yet?");
    const st = reload(a.get(), 1, CREDIT); // passed, so the reload opens step 2
    expect(st.teams.pending).toHaveLength(0);
    expect(sarah(st).messages.at(-1)!.text).toMatch(/working again/);
    expect(sarah(st).unread).toBe(sarah(a.get()).unread + 1);
    const b = desk(1, CREDIT, st);
    b.clock = STORY + 60_000;
    b.ctl.teams.tick();
    expect(popped(b)).toHaveLength(0);
  });

  it("an answer saved before the mark existed is settled as before: quietly", () => {
    const a = desk(0, PRINTER);
    a.clock = at(15, 10, 8);
    askSarah(a, "Hi Sarah, quick one");
    const old = { ...a.get(), teams: { ...a.get().teams, pending: a.get().teams.pending.map(({ step: _s, ...p }) => p) } };
    const st = reload(old, 0, PRINTER);
    expect(st.teams.pending).toHaveLength(0);
    expect(sarah(st).messages.at(-1)!.text).toMatch(/working again/);
  });
});

describe("Outlook: an answer to this step's own email, after a reload", () => {
  it("the tester's case: an email to Tom that has not passed yet, then a reload: Tom's answer still pops up, after the email", () => {
    const a = desk(1, CREDIT);
    a.clock = at(15, 12);
    emailTom(a, "Hi Tom,\nCould you send a credit note for the 2 missing pallets?\nJordan");
    expect(a.get().mail.pending).toHaveLength(1);
    expect(a.get().mail.pending[0].step).toBe(CREDIT);

    const st = reload(a.get(), 1, CREDIT);
    expect(st.mail.pending).toHaveLength(1);
    expect(fromTom(st)).toHaveLength(0);
    const sent = st.mail.messages.find((m) => m.id === a.get().mail.pending[0].message.inReplyTo)!;
    expect(sent.time).toBeLessThan(STORY); // dated before the clock, as before

    const b = desk(1, CREDIT, st);
    b.clock = st.mail.pending[0].dueAt;
    b.ctl.mail.tick();
    expect(popped(b)).toHaveLength(1);
    const reply = fromTom(b.get())[0];
    expect(reply.unread).toBe(true);
    expect(reply.time).toBe(b.clock);
    expect(reply.time).toBeGreaterThan(sent.time);
    expect(reply.time - STORY).toBeLessThanOrEqual(10_000);
  });

  it("an answer set off on another step comes in quietly at once (#1605)", () => {
    const a = desk(1, CREDIT);
    a.clock = at(15, 12);
    emailTom(a, "Hi Tom,\nPlease send a credit note for invoice HP-2291, 2 pallets were missing.\nJordan");
    const st = reload(a.get(), 2, "m3l4/m3-chat-channel");
    expect(st.mail.pending).toHaveLength(0);
    expect(fromTom(st)).toHaveLength(1);
    expect(fromTom(st)[0].time).toBeLessThan(STORY);
  });

  it("an answer saved before the mark existed is settled as before: quietly", () => {
    const a = desk(1, CREDIT);
    a.clock = at(15, 12);
    emailTom(a, "Hi Tom,\nCould you send a credit note?\nJordan");
    const old = { ...a.get(), mail: { ...a.get().mail, pending: a.get().mail.pending.map(({ step: _s, ...p }) => p) } };
    const st = reload(old, 1, CREDIT);
    expect(st.mail.pending).toHaveLength(0);
    expect(fromTom(st)).toHaveLength(1);
  });
});

describe("the step mark itself", () => {
  it("with no step known (the practice harness, the final task) nothing is marked", () => {
    const a = desk(0, undefined);
    askSarah(a, "Hi Sarah, quick one");
    expect(a.get().teams.pending).toHaveLength(1);
    expect(a.get().teams.pending[0].step).toBeUndefined();
  });
  it("Put this step back to the start still takes the step's answers away", () => {
    const a = desk(1, CREDIT);
    a.clock = at(15, 12);
    askSarah(a, "Hi Sarah, quick one");
    emailTom(a, "Hi Tom,\nCould you send a credit note?\nJordan");
    const st = a.get();
    const back = restore({ fs: st.fs, mail: st.mail, teams: st.teams }, needsOf(1), STORY);
    expect(back.mail.pending).toHaveLength(0);
    expect(back.teams!.pending).toHaveLength(0);
  });
  it("a reload on a step with the real clock (sent before now) leaves it exactly as it was", () => {
    const p = [{ ruleId: "r", dueAt: at(20, 0, 4), step: PRINTER }];
    const r = splitPending(p, (x) => x.dueAt - 4000, at(20, 0, 2), [], PRINTER);
    expect(r.keep[0]).toBe(p[0]);
    expect(r.settle).toEqual([]);
  });
  it("only new answers are marked; one already marked keeps its own step", () => {
    type W = { ruleId: string; dueAt: number; step?: string };
    const old: W = { ruleId: "a", dueAt: 1 };
    const mine: W = { ruleId: "b", dueAt: 2, step: "x/1" };
    const fresh: W = { ruleId: "c", dueAt: 3 };
    const out = markNew([old, mine], [old, mine, fresh], "x/2");
    expect(out[0]).toBe(old);
    expect(out[1].step).toBe("x/1");
    expect(out[2].step).toBe("x/2");
    expect(markNew([old], [old], "x/2")).toEqual([old]);
  });
});
