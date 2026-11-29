import { describe, expect, it } from "vitest";
import { closedReason } from "./schoolClosed";

const past = new Date(Date.now() - 1000);
const ahead = new Date(Date.now() + 60_000);

describe("closedReason", () => {
  it("a licence is open", () => expect(closedReason({ revokedAt: null, trialExpiresAt: null })).toBeNull());
  it("a running trial is open", () => expect(closedReason({ revokedAt: null, trialExpiresAt: ahead })).toBeNull());
  it("an ended trial is closed", () => expect(closedReason({ revokedAt: null, trialExpiresAt: past })).toBe("trial_ended"));
  it("revoked wins over everything", () => expect(closedReason({ revokedAt: past, trialExpiresAt: past })).toBe("revoked"));
});
