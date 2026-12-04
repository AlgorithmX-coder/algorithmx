import { describe, expect, it } from "vitest";
import { ME, emptyMail, applyMail, type MailState } from "./mail";
import { at, busyOf, clashes, dueReminders, inviteMessage, layoutDay, nextWorkday, removeCancelled, respond, saveEvent, whoIsBusy, withCal, answersTo, type CalEvent } from "./cal";

const NOW = new Date(2026, 11, 3, 9, 0).getTime(); // Thursday 3 December 2026
const DANIEL = { name: "Daniel Okafor", address: "daniel.okafor@northfieldsupplies.example" };
const SARAH = { name: "Sarah Patel", address: "sarah.patel@northfieldsupplies.example" };
const PRIYA = { name: "Priya Shah", address: "priya.shah@northfieldsupplies.example" };

const ev = (p: Partial<CalEvent> & Pick<CalEvent, "id" | "title" | "start" | "end">): CalEvent => ({ organiser: DANIEL, required: [ME], location: "", teams: false, body: "", response: "none", reminder: 15, ...p });

function mailWith(events: CalEvent[], busy = [] as { address: string; start: number; end: number }[]): MailState {
  return withCal(emptyMail(), events, busy);
}

describe("calendar", () => {
  const induction = ev({ id: "e-ind", title: "Health and safety induction", start: at(NOW, 11, 30), end: at(NOW, 12, 30), response: "accepted" });
  const visit = ev({ id: "e-visit", title: "Harlow Packaging visit", start: at(NOW, 11, 30), end: at(NOW, 12, 30), teams: true });

  it("finds a clash with your own calendar, and none at a free time", () => {
    const m = mailWith([induction, visit]);
    expect(clashes(m.cal!, visit, visit.id).map((e) => e.title)).toEqual(["Health and safety induction"]);
    expect(clashes(m.cal!, { start: at(NOW, 14), end: at(NOW, 15) })).toEqual([]);
  });

  it("lays clashing events side by side", () => {
    const out = layoutDay([induction, visit]);
    expect(out.map((x) => x.cols)).toEqual([2, 2]);
    expect(new Set(out.map((x) => x.col))).toEqual(new Set([0, 1]));
  });

  it("accepting puts it in the calendar and sends the answer to the organiser", () => {
    const m = mailWith([visit]);
    const r = respond(m, "e-visit", "accepted", NOW);
    expect(r.ok).toBe(true);
    expect(r.mail.cal!.events.find((e) => e.id === "e-visit")!.response).toBe("accepted");
    expect(r.sent!.subject).toBe("Accepted: Harlow Packaging visit");
    expect(r.sent!.to[0].address).toBe(DANIEL.address);
    expect(r.sent!.folder).toBe("sent");
  });

  it("declining takes it out of the calendar view", () => {
    const r = respond(mailWith([visit]), "e-visit", "declined", NOW);
    expect(clashes(r.mail.cal!, visit)).toEqual([]);
  });

  it("proposing a new time sends it, and refuses an empty time", () => {
    const m = mailWith([visit]);
    expect(respond(m, "e-visit", "proposed", NOW).ok).toBe(false);
    const r = respond(m, "e-visit", "proposed", NOW, { proposal: { start: at(NOW, 14), end: at(NOW, 15) } });
    expect(r.sent!.subject).toBe("New Time Proposed: Harlow Packaging visit");
    expect(r.mail.cal!.events[0].response).toBe("tentative");
    expect(r.mail.cal!.events[0].proposed!.start).toBe(at(NOW, 14));
  });

  it("knows who is busy, from their calendars", () => {
    const m = mailWith([induction], [{ address: SARAH.address, start: at(NOW, 9), end: at(NOW, 10) }]);
    expect(busyOf(m.cal!, SARAH.address, at(NOW, 8), at(NOW, 18))).toHaveLength(1);
    expect(whoIsBusy(m.cal!, { start: at(NOW, 9, 30), end: at(NOW, 10) }, [SARAH, PRIYA]).map((x) => x.who.name)).toEqual(["Sarah Patel"]);
    expect(whoIsBusy(m.cal!, { start: at(NOW, 11, 45), end: at(NOW, 12, 15) }, [SARAH]).map((x) => x.who.address)).toEqual([ME.address]);
    expect(whoIsBusy(m.cal!, { start: at(NOW, 10), end: at(NOW, 10, 30) }, [SARAH, PRIYA])).toEqual([]);
  });

  it("sends a meeting and the attendees' answers arrive later", () => {
    const m = mailWith([], [{ address: PRIYA.address, start: at(NOW, 10), end: at(NOW, 11) }]);
    const mine = ev({ id: "e-new", title: "Harlow delivery plan", start: at(NOW, 10), end: at(NOW, 10, 30), organiser: ME, required: [SARAH, PRIYA], response: "organiser" });
    const r = saveEvent(m, mine, NOW, true, 1000);
    expect(r.ok).toBe(true);
    expect(r.sent!.invite).toEqual({ eventId: "e-new", kind: "request" });
    const later = applyMail(r.mail, { type: "tick", now: NOW + 10_000 }).mail;
    const ans = answersTo(later, "e-new");
    expect(ans[SARAH.address]).toBe("accepted");
    expect(ans[PRIYA.address]).toBe("declined");
  });

  it("will not send a meeting with no title or no one invited", () => {
    const m = mailWith([]);
    expect(saveEvent(m, ev({ id: "x", title: " ", start: at(NOW, 10), end: at(NOW, 11) }), NOW, false).ok).toBe(false);
    expect(saveEvent(m, ev({ id: "x", title: "A", start: at(NOW, 10), end: at(NOW, 11), required: [] }), NOW, true).ok).toBe(false);
  });

  it("reminds 15 minutes before, until dismissed or over", () => {
    const m = mailWith([{ ...visit, response: "accepted" }]);
    expect(dueReminders(m.cal!, at(NOW, 11, 10))).toEqual([]);
    expect(dueReminders(m.cal!, at(NOW, 11, 16)).map((e) => e.id)).toEqual(["e-visit"]);
    expect(dueReminders(m.cal!, at(NOW, 12, 31))).toEqual([]);
  });

  it("removes a cancelled meeting, and only a cancelled one", () => {
    const m = mailWith([{ ...induction, cancelled: true }, visit]);
    expect(removeCancelled(m, "e-visit").ok).toBe(false);
    expect(removeCancelled(m, "e-ind").mail.cal!.events.map((e) => e.id)).toEqual(["e-visit"]);
  });

  it("builds the invitation email, and finds the next working day", () => {
    const x = inviteMessage(visit, "m-visit", NOW);
    expect(x.invite).toEqual({ eventId: "e-visit", kind: "request" });
    expect(new Date(nextWorkday(new Date(2026, 11, 4).getTime())).getDay()).toBe(1);
  });

  it("adds a step's events once and leaves an answered one alone", () => {
    const m = withCal(mailWith([visit]), [visit]);
    expect(m.cal!.events).toHaveLength(1);
    const answered = respond(m, "e-visit", "accepted", NOW).mail;
    expect(withCal(answered, [visit]).cal!.events[0].response).toBe("accepted");
    expect(withCal(answered, [visit], [], true).cal!.events[0].response).toBe("none");
  });
});
