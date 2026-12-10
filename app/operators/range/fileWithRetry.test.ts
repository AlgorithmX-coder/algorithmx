import { describe, expect, it, vi } from "vitest";
import { fileWithRetry } from "./fileWithRetry";
import type { FileEngagementResult } from "@/app/lib/opsPortfolio.actions";

const OK: FileEngagementResult = { ok: true, totalRep: 100, rank: { rank: "Recruit", label: "x", fraction: 0.5 } as never };
const noWait = { sleep: async () => {} };

describe("fileWithRetry", () => {
  it("files once when the first try works", async () => {
    const send = vi.fn().mockResolvedValue(OK);
    expect(await fileWithRetry(send, noWait)).toBe(OK);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("tries again after a dropped request or a server error", async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ ok: false, reason: "error" })
      .mockResolvedValueOnce(OK);
    expect(await fileWithRetry(send, noWait)).toBe(OK);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("gives up after three tries and says it did not save", async () => {
    const send = vi.fn().mockRejectedValue(new Error("offline"));
    expect(await fileWithRetry(send, noWait)).toBeNull();
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("does not retry what another try cannot fix", async () => {
    const send = vi.fn().mockResolvedValue({ ok: false, reason: "unauthenticated" });
    expect(await fileWithRetry(send, noWait)).toEqual({ ok: false, reason: "unauthenticated" });
    expect(send).toHaveBeenCalledTimes(1);
  });
});
