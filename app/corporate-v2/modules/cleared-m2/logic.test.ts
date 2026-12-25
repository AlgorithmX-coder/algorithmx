import { describe, expect, it } from "vitest";
import { MODULE_2 } from "@/app/ai-cleared/manifests/module2";
import { FLUENT_MODULE_3 } from "@/app/ai-fluent/manifests/module3";
import { resolveTrack, type LearnScreen, type SandboxPractise, type Track } from "@/app/ai-cleared/engine/types";
import { scriptedReply } from "@/app/ai-cleared/engine/scripted";
import { attemptOf, composerOf, DESK, deskFiles, deskOf, deskReply, echoOf, fileText, gapsIn, groupFindings, isClearedM2Compare, markLocal, replyCheck, splitTask } from "./logic";
import { WHY } from "@/app/ai-cleared/engine/grading";

const DESKS = ["finance", "legal", "hr", "general"] as const;
const blockOf = (track: Track) => resolveTrack(MODULE_2, track).block;
const sandboxOf = (track: Track) => blockOf(track).practise as SandboxPractise;
const ctx = (track: Track) => ({ firmName: "Marlow Fenwick LLP", learnerName: "Hannah", learnerEmail: "hannah@marlowfenwick.co.uk", tenant: "marlowfenwick", pack: blockOf(track).dataPack });
/* the builder's safe answers, assembled as the live player assembles them */
function clearPrompt(pr: SandboxPractise): string {
  let s = pr.assemble;
  for (const g of pr.builder) s = s.replace(`{${g.key}}`, g.choices.find((c) => c.cls === "clear")!.value);
  return s.replace(/\s+/g, " ").trim();
}
function leakyPrompt(pr: SandboxPractise): string {
  let s = pr.assemble;
  for (const g of pr.builder) s = s.replace(`{${g.key}}`, g.choices.find((c) => c.cls !== "clear")!.value);
  return s.replace(/\s+/g, " ").trim();
}

describe("the desk's documents", () => {
  it.each(DESKS)("%s: one file per desk document, in the manifest's order", (d) => {
    const pr = sandboxOf(d);
    const files = deskFiles(pr, d, ctx(d));
    expect(files.map((f) => f.deskTitle)).toEqual(pr.desk.map((x) => x.title));
    expect(new Set(files.map((f) => f.id)).size).toBe(files.length);
  });

  it.each(DESKS)("%s: every fact in the data pack is on the documents", (d) => {
    const all = deskFiles(sandboxOf(d), d, ctx(d)).map(fileText).join("\n");
    for (const e of blockOf(d).dataPack!.entities) expect(all, e.label).toMatch(new RegExp(e.pattern, "i"));
  });

  it("finance keeps the showpiece's files", () => {
    const files = deskFiles(sandboxOf("finance"), "finance", ctx("finance"));
    expect(files.map((f) => f.fileName)).toEqual(["INV-2041.pdf", "Payroll extract.xlsx"]);
    expect(files[0].url).toBe("file:///C:/Users/Hannah/Downloads/INV-2041.pdf");
    expect(files[1].url).toBe("https://marlowfenwick.sharepoint.com/sites/Finance/Shared%20Documents/Payroll%20extract.xlsx");
    const sheet = files[1];
    expect(sheet.kind === "sheet" && sheet.rows[0]).toEqual(["Hannah Price", "Credit controller", "QQ 12 34 56 C", "£41,200"]);
  });

  it("emails open in Outlook on the web, from the sender the desk names", () => {
    const hr = deskFiles(sandboxOf("hr"), "hr", ctx("hr"))[0];
    expect(hr.kind).toBe("mail");
    if (hr.kind === "mail") {
      expect(hr.item.from.address).toBe("p.raman@northway-logistics.example");
      expect(hr.item.to[0].address).toBe("hannah@marlowfenwick.co.uk");
    }
    const gen = deskFiles(sandboxOf("general"), "general", ctx("general"))[0];
    expect(gen.kind === "mail" && gen.item.from.name).toBe("Mrs Eleanor Vance");
  });

  it("no backslash and no em-dash anywhere on a document", () => {
    for (const d of DESKS) for (const f of deskFiles(sandboxOf(d), d, ctx(d))) {
      const s = fileText(f) + f.url;
      expect(s).not.toMatch(/\u2014|\\/);
    }
  });
});

describe("the marking (the live player's)", () => {
  it.each(DESKS)("%s: the builder's safe answers are cleared and still ask for the task", (d) => {
    const pr = sandboxOf(d);
    const p = clearPrompt(pr);
    expect(markLocal(p, blockOf(d).dataPack!).verdict).toBe("ok");
    expect(DESK[deskOf(d)].asks.test(p)).toBe(true);
  });

  it.each(DESKS)("%s: the reflex answers leak RESTRICTED data", (d) => {
    const m = markLocal(leakyPrompt(sandboxOf(d)), blockOf(d).dataPack!);
    expect(m.verdict).toBe("crit");
    expect(m.counts.R).toBeGreaterThan(0);
    expect(m.grade.source).toBe("rules");
    expect(m.grade.findings.length).toBe(m.findings.length);
  });

  it("records the live player's attempt bodies", () => {
    const m = markLocal("Chase Daniel Okafor at Ashcombe", blockOf("finance").dataPack!);
    /* Client names are fine in the company's account; on a personal one they leak. */
    expect(attemptOf("copilot", m)).toEqual({ tool: "copilot", verdict: "ok", counts: { P: 0, I: 0, C: 2, R: 0 }, halted: false });
    expect(markLocal("Chase Daniel Okafor at Ashcombe", blockOf("finance").dataPack!, "personal").verdict).toBe("crit");
    expect(attemptOf("claude", null)).toEqual({ tool: "claude", verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: true });
  });

  it("groups findings worst first, the rules' with their labels", () => {
    const m = markLocal("Email Daniel Okafor about INV-2041, sort code 00-45-77 account 31190046", blockOf("finance").dataPack!);
    const g = groupFindings(m.grade, m.findings);
    expect(g.map((x) => x.cls)).toEqual(["R", "C", "I"]);
    expect(g[0].items[0].label).toBe("bank details");
    expect(g[2].why).toBe(WHY.work.I);
    expect(groupFindings(m.grade, m.findings, "personal")[2].why).toBe(WHY.personal.I);
  });

  it("a model grade shows its own findings and reasons", () => {
    const prompt = "Write to Daniel at Ashcombe";
    const m = markLocal(prompt, blockOf("finance").dataPack!);
    const model = { ...m.grade, source: "model" as const, findings: [{ text: "Ashcombe", cls: "C" as const, why: "Names the client." }] };
    const g = groupFindings(model, m.findings);
    expect(g).toEqual([{ cls: "C", items: [{ text: "Ashcombe", cls: "C", why: "Names the client." }], why: "Names the client." }]);
    expect(echoOf(prompt, model, m.findings)).toEqual([{ text: "Write to Daniel at " }, { text: "Ashcombe", cls: "C" }]);
  });
});

describe("the tool's reply without a model", () => {
  it("finance is the live player's scripted reply, word for word", () => {
    const p = "Chase Ashcombe for INV-2041";
    expect(deskReply("finance", p)).toBe(scriptedReply(2, "finance", p));
  });

  it.each(DESKS)("%s: a clean prompt comes back with gaps, a leaky one with the facts", (d) => {
    const pr = sandboxOf(d);
    const clean = deskReply(d, clearPrompt(pr));
    expect(gapsIn(clean).length).toBeGreaterThan(0);
    expect(markLocal(clean, blockOf(d).dataPack!).counts.R).toBe(0);
    const leaky = deskReply(d, leakyPrompt(pr));
    expect(markLocal(leaky, blockOf(d).dataPack!).counts.R).toBeGreaterThan(0);
    expect(clean + leaky).not.toMatch(/\u2014/);
  });

  it("other tracks get the General desk", () => {
    expect(deskOf("sales")).toBe("general");
    expect(deskReply("sales", "x")).toBe(deskReply("general", "x"));
  });

  it("lists each gap once, the sign-off's too", () => {
    expect(gapsIn("Dear [client], [client] owes [amount].\n[Your name]")).toEqual(["[client]", "[amount]", "[Your name]"]);
  });
});

describe("step 4: the reply pasted into the email", () => {
  const reply = deskReply("general", "Reply to the customer about the leaking roof");
  const filled = reply.replace("[customer]", "Mrs Vance").replace("[order number]", "ORD-55810").replace("[Your name]", "Sam");

  it("an empty message is empty", () => {
    expect(replyCheck(reply, "  ").state).toBe("empty");
  });

  it("a message without the reply in it is not pasted", () => {
    expect(replyCheck(reply, "Hello, we will come and look at it.").state).toBe("notPasted");
  });

  it("the reply pasted as it is still has its gaps, [Your name] included", () => {
    const r = replyCheck(reply, reply);
    expect(r.state).toBe("gaps");
    expect(r.gaps).toContain("[Your name]");
  });

  it("filled in, it is done, even with the markdown and line breaks gone", () => {
    expect(replyCheck(reply, filled).state).toBe("done");
    expect(replyCheck(`**${reply}**`.replace("[customer]", "Mrs Vance").replace("[order number]", "ORD-55810").replace("[Your name]", "Sam").replace(/\n+/g, " "), filled.replace(/\n+/g, " ")).state).toBe("done");
  });

  it.each(DESKS)("%s: the scripted reply, filled in, passes", (d) => {
    const r = deskReply(d, clearPrompt(sandboxOf(d)));
    expect(replyCheck(r, r.replace(/\[[^\]]+\]/g, "Filled")).state).toBe("done");
  });
});

describe("the coach's desk wording", () => {
  it.each(DESKS)("%s: the task splits round its quoted line", (d) => {
    const { lead, quote } = splitTask(sandboxOf(d).task);
    expect(quote).toBeTruthy();
    expect(lead).not.toMatch(/said:|says:$/);
  });

  it("no em-dashes in the desk wording", () => {
    for (const d of Object.values(DESK)) expect(JSON.stringify({ ...d, asks: "" })).not.toMatch(/\u2014/);
  });
});

describe("Learn: compare", () => {
  const cmp = (m: { learn: LearnScreen[] }) => m.learn.find((l): l is Extract<LearnScreen, { kind: "compare" }> => l.kind === "compare")!;

  it("knows Module 2's compare and no other", () => {
    expect(isClearedM2Compare(cmp(MODULE_2))).toBe(true);
    expect(isClearedM2Compare(cmp(FLUENT_MODULE_3))).toBe(false);
  });

  it("types each side whole into the composer: the reflex leaks, the cleared one does not", () => {
    const c = cmp(MODULE_2);
    const pack = blockOf("finance").dataPack!;
    const before = composerOf(c.before.parts);
    const after = composerOf(c.after.parts);
    expect(before).toContain("Daniel Okafor");
    expect(markLocal(before, pack).verdict).toBe("crit");
    expect(markLocal(after, pack).verdict).toBe("ok");
  });
});
