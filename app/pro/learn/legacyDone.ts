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
          body: JSON.stringify({ moduleId, topicIds }),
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

/** The learner's finished topic ids, from their account. */
export async function fetchDoneTopics(): Promise<string[] | null> {
  try {
    const res = await fetch("/api/pro/progress", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { done?: string[] };
    return Array.isArray(data.done) ? data.done : [];
  } catch {
    return null;
  }
}
