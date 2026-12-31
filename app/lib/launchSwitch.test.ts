import { describe, expect, it } from "vitest";
import { CONSUMER_CHECKOUT_OPEN, TESTER_FREE_ACCESS } from "./launchSwitch";

/* The two consumer switches move together (owner: nothing is free once
 * buying is open). Open with the tester grant still on gives every course
 * away beside its own buy button; shut with it off leaves no way in. */
describe("the launch switches", () => {
  it("buying is open and nothing is granted without paying", () => {
    expect(CONSUMER_CHECKOUT_OPEN).toBe(true);
    expect(TESTER_FREE_ACCESS).toBe(false);
  });
});
