import { describe, expect, it } from "vitest";
import { textScroll } from "./textFit";

/* A Word window narrower than its page (UAT 24 Dec): the text shows whole. */
describe("textScroll", () => {
  it("does nothing when the page fits", () => {
    expect(textScroll(136, 602, 900, 0)).toBe(0);
  });
  it("centres the text column when it fits but the page does not", () => {
    /* text from 136 to 738, a 630 wide window: 14 to spare each side */
    expect(textScroll(136, 602, 630, 244)).toBe(122);
  });
  it("shows the start of the text when even the text is wider than the window", () => {
    expect(textScroll(136, 602, 400, 474)).toBe(136);
  });
  it("never scrolls past either end", () => {
    expect(textScroll(10, 602, 630, 244)).toBe(0);
    expect(textScroll(400, 602, 630, 244)).toBe(244);
  });
});
