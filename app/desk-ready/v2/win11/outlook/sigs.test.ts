import { describe, expect, it } from "vitest";
import { DEFAULT_SIGS, SIGNATURE, applyMail, deleteSignature, emptyMail, saveSignature, sigFor, sigsOf } from "./mail";
import { composeHtml, composeText, swapSigHtml } from "./olController";
import { ensure, mergeNeeds, restore } from "../ensure";
import { northfieldFs, northfieldMail } from "../seed";

/* Settings > Accounts > Signatures in the practice Outlook: the saved
 * signatures, where each one goes, and what a new message or a reply
 * carries. */

const NEW_SIG = "Jordan Miles\nOffice Administrator | Northfield Supplies\n01632 960 431";

describe("signatures", () => {
  it("a mailbox from before Settings had signatures uses the first-day one everywhere", () => {
    const m = emptyMail();
    expect(sigsOf(m)).toEqual(DEFAULT_SIGS);
    expect(sigFor(m, "new")).toBe(SIGNATURE);
    expect(sigFor(m, "reply")).toBe(SIGNATURE);
    expect(sigFor(m, "forward")).toBe(SIGNATURE);
  });
  it("editing the signature changes it on new messages and replies alike", () => {
    const r = saveSignature(emptyMail(), "Jordan Miles", { name: "Jordan Miles", text: NEW_SIG }, true, true);
    expect(r.error).toBeUndefined();
    const m = applyMail(emptyMail(), { type: "setSignatures", sigs: r.sigs }).mail;
    expect(sigFor(m, "new")).toBe(NEW_SIG);
    expect(sigFor(m, "replyAll")).toBe(NEW_SIG);
    expect(sigsOf(m).list).toHaveLength(1);
  });
  it("unticking a box takes it off there only, and renaming keeps where it goes", () => {
    const r = saveSignature(emptyMail(), "Jordan Miles", { name: "Work", text: SIGNATURE }, true, false);
    expect(r.sigs).toEqual({ list: [{ name: "Work", text: SIGNATURE }], onNew: "Work", onReply: null });
    expect(sigFor({ sigs: r.sigs }, "reply")).toBe("");
  });
  it("adding a second signature for new messages leaves replies with the first", () => {
    const r = saveSignature(emptyMail(), null, { name: "Short", text: "Jordan\n01632 960 431" }, true, false);
    expect(r.sigs.onNew).toBe("Short");
    expect(r.sigs.onReply).toBe("Jordan Miles");
    expect(r.sigs.list.map((x) => x.name)).toEqual(["Jordan Miles", "Short"]);
  });
  it("refuses a missing or repeated name, and says why", () => {
    expect(saveSignature(emptyMail(), null, { name: "  ", text: "x" }, true, true).error).toMatch(/name/);
    expect(saveSignature(emptyMail(), null, { name: "jordan miles", text: "x" }, true, true).error).toMatch(/already have a signature called jordan miles/);
  });
  it("deleting one takes it off wherever it was used", () => {
    expect(deleteSignature(emptyMail(), "Jordan Miles")).toEqual({ list: [], onNew: null, onReply: null });
  });
  it("a message's editor carries its own signature, and none when there is none", () => {
    expect(composeText("Hi", "", NEW_SIG)).toBe(`Hi\n\n${NEW_SIG}`);
    expect(composeText("Hi", "")).toBe(`Hi\n\n${SIGNATURE}`);
    expect(composeText("Hi", "", "")).toBe("Hi");
    expect(composeHtml("Hi", "", "")).not.toContain("data-sig");
    expect(composeHtml("Hi", "", NEW_SIG)).toContain("960 431");
  });
  it("putting in a signature from the ribbon swaps only the signature", () => {
    const html = composeHtml("<b>Hi</b>", "From: Tom", SIGNATURE);
    const out = swapSigHtml(html, NEW_SIG);
    expect(out).toContain("960 431");
    expect(out).not.toContain("960 409");
    expect(out).toContain("data-quote");
    expect(out.indexOf("data-sig")).toBeLessThan(out.indexOf("data-quote"));
    const none = swapSigHtml(composeHtml("Hi", "", ""), NEW_SIG);
    expect(none).toContain("960 431");
  });
  it("a step never forces signatures on the learner; only Put back restores them", () => {
    const pc = { fs: northfieldFs(), mail: applyMail(northfieldMail(), { type: "setSignatures", sigs: saveSignature(emptyMail(), "Jordan Miles", { name: "Jordan Miles", text: NEW_SIG }, true, true).sigs }).mail };
    const needs = mergeNeeds([{ sigs: DEFAULT_SIGS }]);
    expect(sigFor(ensure(pc, needs, 0).mail, "new")).toBe(NEW_SIG);
    expect(sigFor(restore(pc, needs, 0).mail, "new")).toBe(SIGNATURE);
  });
});
