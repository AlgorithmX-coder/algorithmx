/* Topics finished before Cyber Pro saved to the account live only in this
 * browser (pro:lesson:<topicId> with phase "done"). Copy them to the
 * signed-in learner's record (/api/pro/progress) and remove each browser copy
 * once the server has it, so the course hub, the module map and Test me all
 * read one account-wide record that is right on any device.
 *
 * Client-only. Best-effort: a failed copy leaves the browser keys for the
 * next try. Runs at most once per page load. */

import { legacyDoneByModule } from "./proSave";
import { lessonCheckpointKey } from "./types";

let running: Promise<void> | null = null;

export function importLegacyDone(): Promise<void> {
  if (running) return running;
  running = (async () => {
    let byModule: Record<string, string[]>;
    try {
      byModule = legacyDoneByModule(localStorage);
    } catch {
      return;
    }
    for (const [moduleId, topicIds] of Object.entries(byModule)) {
      try {
        const res = await fetch("/api/pro/progress", {
          method: "POST",
          headers: { "content-type": "application/json" },
          // legacy: finished before the account save, so not counted as
          // learning today for the weekly streak.
          body: JSON.stringify({ moduleId, topicIds, legacy: true }),
        });
        const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
        if (!res.ok || !data?.ok) continue;
        for (const id of topicIds) {
          try { localStorage.removeItem(lessonCheckpointKey(id)); } catch { /* ignore */ }
        }
      } catch { /* offline: keep the browser copy for next time */ }
    }
  })();
  return running;
}

/** The learner's finished topic ids and an opaque tag for their account, or
 *  null when they could not be read (not the same as none finished). */
export async function fetchProgress(): Promise<{ done: string[]; account: string | null } | null> {
  try {
    const res = await fetch("/api/pro/progress", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { done?: string[]; account?: string | null };
    return { done: Array.isArray(data.done) ? data.done : [], account: typeof data.account === "string" ? data.account : null };
  } catch {
    return null;
  }
}

/** fetchProgress, tried again after short pauses when it fails. */
export async function fetchProgressWithRetry(
  delays: number[] = [800, 2000],
  wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
  read: () => Promise<{ done: string[]; account: string | null } | null> = fetchProgress,
): Promise<{ done: string[]; account: string | null } | null> {
  for (let i = 0; ; i++) {
    const p = await read();
    if (p || i >= delays.length) return p;
    await wait(delays[i]);
  }
}

/** The learner's finished topic ids, from their account. */
export async function fetchDoneTopics(): Promise<string[] | null> {
  return (await fetchProgress())?.done ?? null;
}
