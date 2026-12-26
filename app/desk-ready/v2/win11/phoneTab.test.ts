import { describe, expect, it } from "vitest";
import { phoneSmallNext } from "./phoneTab";

describe("phoneSmallNext (UAT 25 Dec: the phone can be made smaller)", () => {
  it("stays as the learner left it while nothing changes", () => {
    expect(phoneSmallNext(true, "", "")).toBe(true);
    expect(phoneSmallNext(false, "", "")).toBe(false);
    expect(phoneSmallNext(true, "r1", "r1")).toBe(true);
  });
  it("opens again when a sign-in request arrives", () => {
    expect(phoneSmallNext(true, "", "r1")).toBe(false);
    expect(phoneSmallNext(true, "r1", "r2")).toBe(false);
  });
  it("stays small once a request has been answered", () => {
    expect(phoneSmallNext(true, "r1", "")).toBe(true);
  });
  it("starts full size when it comes back onto the desk", () => {
    expect(phoneSmallNext(true, "", null)).toBe(false);
    expect(phoneSmallNext(false, null, "")).toBe(false);
  });
});
