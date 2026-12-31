/**
 * Filing a finished Ops module, with a couple of retries.
 *
 * The module's in-progress save is cleared only once filing has succeeded
 * (LiveEngagement), so a dropped request can never lose a finished module: on
 * failure the place stays saved and the learner can file it again.
 */

import type { FileEngagementResult } from "@/app/lib/opsPortfolio.actions";

/** Failures that another try cannot fix. */
const FINAL = new Set(["unauthenticated", "invalid", "forbidden"]);

export async function fileWithRetry(
  send: () => Promise<FileEngagementResult>,
  opts: { attempts?: number; waitMs?: (attempt: number) => number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<FileEngagementResult | null> {
  const attempts = opts.attempts ?? 3;
  const waitMs = opts.waitMs ?? ((n) => 1200 * n);
  const sleep = opts.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  let last: FileEngagementResult | null = null;
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(waitMs(i));
    try {
      last = await send();
      if (last.ok || FINAL.has(last.reason)) return last;
    } catch {
      last = null; // offline or a server error: try again
    }
  }
  return last;
}
