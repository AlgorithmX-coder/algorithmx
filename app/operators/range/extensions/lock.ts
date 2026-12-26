/* When an extension is open, as the course home, the route and the staff view
 * all read it. Pure, so it can be tested on its own (lock.test.ts).
 *
 * An extension opens once its module is cleared, so nobody runs ahead of the
 * course; it never blocks anything, and finishing it is kept apart from the
 * module (it is not a module finish). */

export type ExtensionState = "done" | "ready" | "after" | "none";

/** The clip on one module tile: done (ticked), ready (module cleared),
 *  after (opens after the module), or none (no extension for this module yet). */
export function extensionState(moduleNo: number, built: readonly number[], modulesDone: ReadonlySet<number>, extensionsDone: ReadonlySet<number>): ExtensionState {
  if (!built.includes(moduleNo)) return "none";
  if (extensionsDone.has(moduleNo)) return "done";
  return modulesDone.has(moduleNo) ? "ready" : "after";
}

/** The extension the "Start here" card offers: the newest one whose module is
 *  cleared and which is not finished yet, or null. */
export function latestReadyExtension(built: readonly number[], modulesDone: ReadonlySet<number>, extensionsDone: ReadonlySet<number>): number | null {
  let best: number | null = null;
  for (const n of built) {
    if (modulesDone.has(n) && !extensionsDone.has(n) && (best === null || n > best)) best = n;
  }
  return best;
}

/** Whether a learner may open this extension now. */
export function extensionOpen(moduleNo: number, built: readonly number[], modulesDone: ReadonlySet<number>): boolean {
  return built.includes(moduleNo) && modulesDone.has(moduleNo);
}
