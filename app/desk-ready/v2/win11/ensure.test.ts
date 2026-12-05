import { describe, expect, it } from "vitest";
import { MAIL_PEOPLE, northfieldFs, northfieldMail } from "./seed";
import { applyFs, findByPath } from "./fs";
import { ensure, mergeNeeds, restore, type Needs } from "./ensure";
import { F, ME, applyMail, folderId, msg, ruleMatches, type Message, type ReplyRule } from "./outlook/mail";

/* The remembered computer: ensure tops up, restore puts one step back. */

const NOW = new Date(2026, 10, 30, 10, 0).getTime();
const pc = () => ({ fs: northfieldFs(), mail: northfieldMail(NOW) });
const byId = (m: { messages: Message[] }, id: string) => m.messages.find((x) => x.id === id)!;

const lesson = msg({ id: "m-step", from: MAIL_PEOPLE.sarah, subject: "Step email", body: "Hi", time: NOW });
const rule: ReplyRule = { id: "r-step", when: { to: MAIL_PEOPLE.sarah.address, inReplyTo: "m-step" }, delayMs: 1000, reply: { id: "m-step-thanks", from: MAIL_PEOPLE.sarah, body: "Thanks" }, once: false };
const needs: Needs = {
  folders: ["Desktop/Finance"],
  files: [
    { path: "Desktop/Invoice 4417.pdf", bytes: 10 },
    { path: "Documents/Practice.txt", content: "Helloo", fresh: true },
  ],
  clear: ["Desktop/Finance/Invoice 4417.pdf"],
  mailFolders: [],
  clearMailFolders: ["Suppliers"],
  messages: [lesson],
  rules: [rule],
};

function sendTo(mail: ReturnType<typeof northfieldMail>, id: string, inReplyTo: string) {
  const sent = msg({ id, from: ME, to: [MAIL_PEOPLE.sarah], subject: "RE: Step email", body: "Thanks", time: NOW, inReplyTo });
  return applyMail(mail, { type: "send", message: sent, now: NOW }).mail;
}

describe("ensure on the remembered computer", () => {
  it("puts a step's own practice file back as written, every time", () => {
    let c = ensure(pc(), needs, NOW);
    const id = findByPath(c.fs, "Documents/Practice.txt")!.id;
    c = { ...c, fs: applyFs(c.fs, { type: "updateFile", id, content: "Hello", now: NOW }).fs };
    expect(findByPath(ensure(c, needs, NOW).fs, "Documents/Practice.txt")?.content).toBe("Helloo");
  });
  it("clears the step's own result from last time, and nothing else", () => {
    let c = ensure(pc(), needs, NOW);
    const inv = findByPath(c.fs, "Desktop/Invoice 4417.pdf")!.id;
    const fin = findByPath(c.fs, "Desktop/Finance")!.id;
    c = { ...c, fs: applyFs(c.fs, { type: "move", ids: [inv], to: fin, now: NOW }).fs };
    const again = ensure(c, needs, NOW);
    expect(findByPath(again.fs, "Desktop/Finance/Invoice 4417.pdf")).toBeUndefined();
    expect(findByPath(again.fs, "Desktop/Invoice 4417.pdf")).toBeDefined();
    expect(findByPath(again.fs, "Documents/Timesheets/Timesheet 23-11-2026.xlsx")).toBeDefined();
  });
  it("keeps an answering-every-time rule up to date, but never re-arms a once rule", () => {
    const c = ensure(pc(), needs, NOW);
    const fired = { ...c, mail: sendTo(c.mail, "s1", "m-sarah-4417") };
    expect(fired.mail.rules.find((r) => r.id === "r-sarah-4417")?.fired).toBe(NOW);
    const again = ensure(fired, { rules: [{ ...northfieldMail(NOW).rules[0] }] }, NOW);
    expect(again.mail.rules.find((r) => r.id === "r-sarah-4417")?.fired).toBe(NOW);
  });
});

describe("restore: put this step back to the start", () => {
  it("brings the step's email back where it started, unread and unflagged", () => {
    let c = ensure(pc(), needs, NOW);
    c = { ...c, mail: applyMail(c.mail, { type: "flag", ids: ["m-step"], on: true }).mail };
    c = { ...c, mail: applyMail(c.mail, { type: "delete", ids: ["m-step"] }).mail };
    expect(byId(c.mail, "m-step").folder).toBe(F.deleted);
    const back = restore(c, needs, NOW);
    expect(byId(back.mail, "m-step")).toMatchObject({ folder: F.inbox, flagged: false, unread: true });
  });
  it("takes away the folder the step asks for, with its emails back in the Inbox", () => {
    let c = pc();
    c = { ...c, mail: applyMail(c.mail, { type: "createFolder", name: "Suppliers" }).mail };
    const sup = folderId(c.mail, "Suppliers")!;
    c = { ...c, mail: applyMail(c.mail, { type: "move", ids: ["m-kentflour"], to: sup }).mail };
    const back = restore(c, needs, NOW);
    expect(folderId(back.mail, "Suppliers")).toBeUndefined();
    expect(byId(back.mail, "m-kentflour").folder).toBe(F.inbox);
  });
  it("lets the colleague answer again: rule re-armed, last answer taken away", () => {
    let c = ensure(pc(), needs, NOW);
    c = { ...c, mail: sendTo(c.mail, "s1", "m-step") };
    c = { ...c, mail: applyMail(c.mail, { type: "tick", now: NOW + 5000 }).mail };
    expect(c.mail.messages.some((m) => m.id.startsWith("m-step-thanks"))).toBe(true);
    const back = restore(c, needs, NOW);
    expect(back.mail.messages.some((m) => m.id.startsWith("m-step-thanks"))).toBe(false);
    expect(back.mail.rules.find((r) => r.id === "r-step")?.fired).toBeUndefined();
    expect(back.mail.messages.some((m) => m.id === "m-sarah-4417")).toBe(true);
  });
  it("takes off the sharing the learner added to a file the step puts back", () => {
    const file = { path: "Documents/Customers.xlsx", content: "c", fresh: true, meta: { by: "Daniel Okafor" } };
    let c = ensure(pc(), { files: [file] }, NOW);
    const n = findByPath(c.fs, file.path)!;
    c = { ...c, fs: { ...c.fs, nodes: { ...c.fs.nodes, [n.id]: { ...n, share: { people: [{ address: "tom@x.example", role: "edit" }], links: [] } as never } } } };
    expect(findByPath(restore(c, { files: [file] }, NOW).fs, file.path)?.share).toBeUndefined();
    expect(findByPath(ensure(c, { files: [file] }, NOW).fs, file.path)?.share).toBeUndefined();
    expect(findByPath(ensure(c, { files: [{ ...file, fresh: false }] }, NOW).fs, file.path)?.share).toBeDefined();
  });
  it("merges a run of steps' needs", () => {
    const m = mergeNeeds([{ files: [{ path: "a" }] }, undefined, { files: [{ path: "b" }], messages: [lesson] }]);
    expect(m.files?.map((f) => f.path)).toEqual(["a", "b"]);
    expect(m.messages?.length).toBe(1);
  });
});

describe("reply rules that tell a plain Reply from Reply all, and a forward", () => {
  const sent = (to: string[], extra: Partial<Message> = {}) => msg({ id: "x", from: ME, to: to.map((a) => ({ name: a, address: a })), subject: "s", body: "b", time: NOW, ...extra });
  const sarah = MAIL_PEOPLE.sarah.address;
  it("toOnly answers a plain Reply but not a Reply all", () => {
    const r: ReplyRule = { id: "r", when: { to: sarah, toOnly: true }, delayMs: 0, reply: { from: MAIL_PEOPLE.sarah, body: "ok" } };
    expect(ruleMatches(r, sent([sarah]))).toBe(true);
    expect(ruleMatches(r, sent([sarah, MAIL_PEOPLE.daniel.address]))).toBe(false);
  });
  it("forward: true answers only a forward", () => {
    const r: ReplyRule = { id: "r", when: { to: sarah, forward: true }, delayMs: 0, reply: { from: MAIL_PEOPLE.sarah, body: "ok" } };
    expect(ruleMatches(r, sent([sarah]))).toBe(false);
    expect(ruleMatches(r, sent([sarah], { forwardOf: "m-tom-invoice" }))).toBe(true);
  });
});
