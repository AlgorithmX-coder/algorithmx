import { describe, expect, it } from "vitest";
import { MAIL_PEOPLE, northfieldFs, northfieldMail } from "../seed";
import { findByPath } from "../fs";
import { ensure } from "../ensure";
import {
  F,
  ME,
  applyMail,
  draftFor,
  folderCount,
  folderId,
  folderTree,
  forwardSubject,
  groupByDate,
  isExternal,
  listMessages,
  listTime,
  mentionsAttachment,
  msg,
  plainBody,
  replySubject,
  resolveTyped,
  searchMail,
  suggest,
  unreadInbox,
  type Message,
} from "./mail";

const NOW = new Date(2026, 10, 30, 10, 0).getTime(); // Monday 30 November 2026, 10:00
const box = () => northfieldMail(NOW);
const byId = (m: ReturnType<typeof box>, id: string) => m.messages.find((x) => x.id === id)!;

describe("the seeded mailbox", () => {
  it("has a believable Monday inbox of 12 to 15 messages", () => {
    const m = box();
    const inbox = listMessages(m, F.inbox);
    expect(inbox.length).toBeGreaterThanOrEqual(12);
    expect(inbox.length).toBeLessThanOrEqual(15);
    expect(listMessages(m, F.inbox, "other").map((x) => x.subject)[0]).toMatch(/Catering Trade Weekly|December issue/);
    expect(listMessages(m, F.junk)).toHaveLength(1);
    expect(listMessages(m, F.sent)).toHaveLength(1);
  });
  it("attaches files that also exist on the computer", () => {
    const m = box();
    const fs = northfieldFs();
    expect(findByPath(fs, `Documents/Invoices/${byId(m, "m-tom-invoice").attachments[0].name}`)).toBeTruthy();
    expect(findByPath(fs, "Documents/Timesheets/Timesheet 23-11-2026.xlsx")).toBeTruthy();
  });
  it("counts unread messages per folder, and Drafts by total", () => {
    const m = box();
    expect(folderCount(m, F.inbox)).toBe(unreadInbox(m));
    expect(unreadInbox(m)).toBe(5);
    expect(folderCount(m, F.sent)).toBe(0);
  });
  it("marks outside senders as external", () => {
    const m = box();
    expect(byId(m, "m-tom-invoice").external).toBe(true);
    expect(byId(m, "m-sarah-4417").external).toBe(false);
    expect(isExternal("Sarah.Patel@NorthfieldSupplies.example")).toBe(false);
  });
});

describe("list order and date groups", () => {
  it("puts pinned messages first, then newest first", () => {
    let m = box();
    m = applyMail(m, { type: "pin", ids: ["m-kentflour"], on: true }).mail;
    const list = listMessages(m, F.inbox, "focused");
    expect(list[0].id).toBe("m-kentflour");
    expect(list[1].id).toBe("m-daniel-welcome");
  });
  it("groups by Today, Yesterday, weekday and Last week", () => {
    const m = box();
    const groups = groupByDate(listMessages(m, F.inbox, "focused"), NOW).map((g) => g.label);
    expect(groups[0]).toBe("Today");
    expect(groups).toContain("Yesterday");
    expect(groups).toContain("Last week");
  });
  it("shows times the way the list does", () => {
    expect(listTime(new Date(2026, 10, 30, 9, 5).getTime(), NOW)).toBe("09:05");
    expect(listTime(new Date(2026, 10, 27, 16, 55).getTime(), NOW)).toBe("Fri 16:55");
    expect(listTime(new Date(2026, 10, 2, 9, 0).getTime(), NOW)).toBe("02/11/2026");
  });
});

describe("delete, move, report, folders", () => {
  it("delete moves to Deleted Items, and deleting there removes it for good", () => {
    let m = box();
    m = applyMail(m, { type: "delete", ids: ["m-kentflour"] }).mail;
    expect(byId(m, "m-kentflour").folder).toBe(F.deleted);
    expect(byId(m, "m-kentflour").movedFrom).toBe(F.inbox);
    m = applyMail(m, { type: "move", ids: ["m-kentflour"], to: F.inbox }).mail;
    expect(byId(m, "m-kentflour").folder).toBe(F.inbox);
    m = applyMail(m, { type: "delete", ids: ["m-kentflour"] }).mail;
    m = applyMail(m, { type: "delete", ids: ["m-kentflour"] }).mail;
    expect(m.messages.some((x) => x.id === "m-kentflour")).toBe(false);
  });
  it("report phishing moves to Junk Email and records how it was reported", () => {
    const m = applyMail(box(), { type: "report", ids: ["m-docshare"], as: "phishing" }).mail;
    expect(byId(m, "m-docshare")).toMatchObject({ folder: F.junk, reported: "phishing", movedFrom: F.inbox });
  });
  it("creates folders, refuses a duplicate name, and files into them", () => {
    let m = box();
    const r = applyMail(m, { type: "createFolder", name: "Deliveries" });
    expect(r.ok).toBe(true);
    m = r.mail;
    expect(applyMail(m, { type: "createFolder", name: "deliveries" }).ok).toBe(false);
    const id = folderId(m, "Deliveries")!;
    m = applyMail(m, { type: "move", ids: ["m-sarah-4417"], to: id }).mail;
    expect(listMessages(m, id).map((x) => x.id)).toEqual(["m-sarah-4417"]);
    expect(folderTree(m).map((f) => f.folder.name)).toEqual(["Inbox", "Drafts", "Sent Items", "Deleted Items", "Junk Email", "Archive", "Deliveries"]);
  });
  it("will not rename or delete a standard folder", () => {
    const m = box();
    expect(applyMail(m, { type: "renameFolder", id: F.inbox, name: "Mail" }).ok).toBe(false);
    expect(applyMail(m, { type: "deleteFolder", id: F.sent }).ok).toBe(false);
  });
  it("deleting a folder moves what was in it to Deleted Items", () => {
    let m = box();
    m = applyMail(m, { type: "createFolder", name: "Old" }).mail;
    const id = folderId(m, "Old")!;
    m = applyMail(m, { type: "move", ids: ["m-hr-payslip"], to: id }).mail;
    m = applyMail(m, { type: "deleteFolder", id }).mail;
    expect(byId(m, "m-hr-payslip").folder).toBe(F.deleted);
  });
  it("records a clicked link", () => {
    const m = applyMail(box(), { type: "clickLink", id: "m-docshare", linkId: "sign" }).mail;
    expect(byId(m, "m-docshare").clicked).toEqual(["sign"]);
  });
});

describe("suggestions as you type", () => {
  it("orders matches most recently used first, as name and address", () => {
    const m = box();
    // "dan" matches Daniel Okafor and Daniel Price; Okafor was used more recently.
    expect(suggest(m.contacts, "dan").map((c) => c.name)).toEqual(["Daniel Okafor", "Daniel Price"]);
    // A word inside the name counts, and so does the start of the address.
    expect(suggest(m.contacts, "pat")[0].address).toBe(MAIL_PEOPLE.sarah.address);
    expect(suggest(m.contacts, "tom.h")[0].name).toBe("Tom Hale");
  });
  it("leaves out people already added and empty queries", () => {
    const m = box();
    expect(suggest(m.contacts, "dan", [MAIL_PEOPLE.daniel.address]).map((c) => c.name)).toEqual(["Daniel Price"]);
    expect(suggest(m.contacts, "  ")).toEqual([]);
  });
  it("moves someone to the top once you have written to them", () => {
    let m = box();
    const out = msg({ id: "m-out", from: ME, to: [{ name: "Daniel Price", address: "daniel.price@brightcafe.example" }], subject: "Hello", body: "Hi", time: 0, folder: F.drafts });
    m = applyMail(m, { type: "send", message: out, now: NOW }).mail;
    expect(suggest(m.contacts, "dan")[0].name).toBe("Daniel Price");
  });
  it("turns typed text into a person", () => {
    const m = box();
    expect(resolveTyped(m.contacts, "sarah.patel@northfieldsupplies.example")).toEqual(MAIL_PEOPLE.sarah);
    expect(resolveTyped(m.contacts, "new.person@example.org;")).toEqual({ name: "new.person@example.org", address: "new.person@example.org" });
  });
});

describe("reply, reply all and forward", () => {
  it("reply goes to the sender only, with RE: and the original quoted", () => {
    const m = box();
    const d = draftFor("reply", byId(m, "m-sarah-4417"));
    expect(d.to).toEqual([MAIL_PEOPLE.sarah]);
    expect(d.cc).toEqual([]);
    expect(d.subject).toBe("RE: Delivery 4417 is two pallets short");
    expect(d.quote).toContain(`From: Sarah Patel <${MAIL_PEOPLE.sarah.address}>`);
    expect(d.quote).toContain("Subject: Delivery 4417 is two pallets short");
    expect(d.quote).toContain("two pallets short");
  });
  it("reply all keeps everyone except you, Cc stays Cc", () => {
    const d = draftFor("replyAll", byId(box(), "m-sarah-4417"));
    expect(d.to).toEqual([MAIL_PEOPLE.sarah]);
    expect(d.cc).toEqual([MAIL_PEOPLE.daniel]);
  });
  it("forward has no recipients, FW:, and carries the attachments", () => {
    const d = draftFor("forward", byId(box(), "m-tom-invoice"), ME, (p) => `${p}-new`);
    expect(d.to).toEqual([]);
    expect(d.subject).toBe("FW: Invoice HP-2291");
    expect(d.attachments.map((a) => a.name)).toEqual(["Invoice HP-2291.pdf"]);
    expect(d.attachments[0].id).toBe("a-new");
  });
  it("does not stack prefixes", () => {
    expect(replySubject("RE: Hello")).toBe("RE: Hello");
    expect(replySubject("Re: Hello")).toBe("Re: Hello");
    expect(forwardSubject("FW: Hello")).toBe("FW: Hello");
    expect(replySubject("FW: Hello")).toBe("RE: FW: Hello");
  });
  it("replying to your own sent message goes to whoever you sent it to", () => {
    const d = draftFor("reply", byId(box(), "m-sent-start"));
    expect(d.to).toEqual([MAIL_PEOPLE.daniel]);
  });
  it("spots a mention of an attachment", () => {
    expect(mentionsAttachment("Please find the timesheet attached.")).toBe(true);
    expect(mentionsAttachment("See the attachment")).toBe(true);
    expect(mentionsAttachment("I'll call you later")).toBe(false);
  });
});

describe("sending and the seeded replies", () => {
  const reply = (over: Partial<Message> = {}): Message =>
    msg({ id: "d1", folder: F.drafts, from: ME, to: [MAIL_PEOPLE.sarah], subject: "RE: Delivery 4417 is two pallets short", body: "Thanks Sarah, I'll check it.", ownBody: "Thanks Sarah, I'll check it.", time: 0, inReplyTo: "m-sarah-4417", unread: false, ...over });

  it("sent mail lands in Sent Items", () => {
    const m = applyMail(box(), { type: "send", message: reply(), now: NOW }).mail;
    expect(byId(m, "d1")).toMatchObject({ folder: F.sent, time: NOW, unread: false });
    expect(byId(m, "d1").draft).toBeUndefined();
  });
  it("a matching reply waits, then arrives with tick", () => {
    let m = applyMail(box(), { type: "send", message: reply(), now: NOW }).mail;
    expect(m.pending).toHaveLength(1);
    expect(applyMail(m, { type: "tick", now: NOW + 4000 }).ids).toEqual([]);
    const r = applyMail(m, { type: "tick", now: NOW + 5000 });
    expect(r.ids).toEqual(["m-sarah-thanks"]);
    m = r.mail;
    expect(byId(m, "m-sarah-thanks")).toMatchObject({ folder: F.inbox, unread: true, inReplyTo: "d1", subject: "RE: RE: Delivery 4417 is two pallets short".replace("RE: RE:", "RE:") });
    expect(m.pending).toHaveLength(0);
  });
  it("a rule fires only once", () => {
    let m = applyMail(box(), { type: "send", message: reply(), now: NOW }).mail;
    m = applyMail(m, { type: "send", message: reply({ id: "d2" }), now: NOW + 1 }).mail;
    expect(m.pending).toHaveLength(1);
  });
  it("Priya answers only when the timesheet is attached", () => {
    const toPriya = (att: boolean) =>
      msg({ id: "d3", folder: F.drafts, from: ME, to: [MAIL_PEOPLE.priya], subject: "Timesheet", body: "Here it is", time: 0, attachments: att ? [{ id: "x", name: "Timesheet 23-11-2026.xlsx", bytes: 100 }] : [] });
    expect(applyMail(box(), { type: "send", message: toPriya(false), now: NOW }).mail.pending).toHaveLength(0);
    expect(applyMail(box(), { type: "send", message: toPriya(true), now: NOW }).mail.pending).toHaveLength(1);
  });
  it("only the rules a step names may answer: a matching rule left out stays quiet", () => {
    expect(applyMail(box(), { type: "send", message: reply(), now: NOW, only: [] }).mail.pending).toHaveLength(0);
    expect(applyMail(box(), { type: "send", message: reply(), now: NOW, only: ["r-priya-timesheet"] }).mail.pending).toHaveLength(0);
    const m = applyMail(box(), { type: "send", message: reply(), now: NOW, only: ["r-sarah-4417"] }).mail;
    expect(m.pending.map((p) => p.ruleId)).toEqual(["r-sarah-4417"]);
    expect(m.rules.find((r) => r.id === "r-priya-timesheet")?.fired).toBeUndefined();
  });
  it("drafts save in place and discard removes them", () => {
    let m = applyMail(box(), { type: "saveDraft", draft: reply() }).mail;
    m = applyMail(m, { type: "saveDraft", draft: reply({ subject: "Changed" }) }).mail;
    expect(listMessages(m, F.drafts).map((x) => x.subject)).toEqual(["Changed"]);
    expect(folderCount(m, F.drafts)).toBe(1);
    m = applyMail(m, { type: "discardDraft", id: "d1" }).mail;
    expect(listMessages(m, F.drafts)).toEqual([]);
  });
});

describe("search", () => {
  it("finds by sender, subject, body and attachment, ignoring case", () => {
    const m = box();
    expect(searchMail(m, "tom hale").map((x) => x.id)).toContain("m-tom-invoice");
    expect(searchMail(m, "PALLETS").map((x) => x.id)).toContain("m-sarah-4417");
    expect(searchMail(m, "dn-77790").map((x) => x.id)).toEqual(["m-sarah-dn"]);
    expect(searchMail(m, "fire alarm wednesday").map((x) => x.id)).toEqual(["m-facilities"]);
    expect(searchMail(m, "nothing-like-this")).toEqual([]);
  });
  it("searches link text, not the link markers", () => {
    const m = box();
    expect(plainBody(byId(m, "m-docshare"))).toContain("Review and sign document");
    expect(searchMail(m, "link:sign")).toEqual([]);
  });
});

describe("ensure", () => {
  const pc = () => ({ fs: northfieldFs(), mail: northfieldMail(NOW) });
  const needs = {
    folders: ["Documents/Quotes"],
    files: [
      { path: "Documents/Quotes/Quote Q-118.txt", content: "Quote" },
      { path: "Documents/Invoices/Invoice 4420.pdf", bytes: 1 },
    ],
    mailFolders: ["Deliveries"],
    messages: [msg({ id: "m-lesson", from: MAIL_PEOPLE.daniel, subject: "Lesson email", body: "Hi", time: NOW, folder: "Deliveries" })],
    contacts: [{ name: "New Person", address: "new.person@example.org", lastUsed: 0 }],
  };
  it("adds what is missing", () => {
    const out = ensure(pc(), needs, NOW);
    expect(findByPath(out.fs, "Documents/Quotes/Quote Q-118.txt")?.content).toBe("Quote");
    expect(out.mail.folders.some((f) => f.name === "Deliveries")).toBe(true);
    const lesson = out.mail.messages.find((x) => x.id === "m-lesson")!;
    expect(lesson.folder).toBe(folderId(out.mail, "Deliveries"));
    expect(out.mail.contacts.some((c) => c.address === "new.person@example.org")).toBe(true);
  });
  it("keeps the existing file rather than overwriting it", () => {
    const before = pc();
    const out = ensure(before, needs, NOW);
    expect(findByPath(out.fs, "Documents/Invoices/Invoice 4420.pdf")?.bytes).toBe(72_704);
  });
  it("leaves the learner's own changes alone, and is idempotent", () => {
    let start = pc();
    start = { ...start, mail: applyMail(start.mail, { type: "delete", ids: ["m-sarah-4417"] }).mail };
    const once = ensure(start, { ...needs, messages: [...needs.messages, byId(northfieldMail(NOW), "m-sarah-4417")] }, NOW);
    expect(byId(once.mail, "m-sarah-4417").folder).toBe(F.deleted);
    const twice = ensure(once, needs, NOW);
    expect(twice).toBe(once);
    expect(Object.keys(twice.fs.nodes).length).toBe(Object.keys(once.fs.nodes).length);
  });
});
