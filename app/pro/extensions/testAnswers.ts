import type { ExtensionManifest, ExtensionTask } from "./types";

/* Test-only: a full set of right answers for any extension, built from its
 * own answer data, so every registered extension can be checked from start
 * to finish (marking, the one-pager and its PDF) without a hand-written
 * fixture. Imported by tests only; never by the app. */

export function rightAnswer(task: ExtensionTask, opening?: string): unknown {
  switch (task.kind) {
    case "rate":
      return JSON.parse(JSON.stringify(task.answer));
    case "register":
      return {
        picks: Object.fromEntries(task.items.map((i) => [i.id, Object.fromEntries(task.slots.map((s) => [s.id, i.accept[s.id][0]]))])),
        place: Object.fromEntries(task.items.map((i) => [i.id, { ...i.place }])),
      };
    case "treat":
      /* Enough fitting layers on every item that it passes whichever are on top. */
      return Object.fromEntries(task.items.map((i) => {
        const fit = i.controls.filter((c) => c.fits).slice(0, Math.max(i.minLayers, task.top?.layers ?? 1));
        return [i.id, { treatment: i.accept[0], ticked: fit.map((c) => c.id), tags: Object.fromEntries(fit.map((c) => [c.id, c.kind])) }];
      }));
    case "chain":
      return { order: task.steps.map((s) => s.id), pick: task.pick.answer };
    case "write":
      return { text: opening ?? task.model, compared: true };
    default:
      return rightOther(task);
  }
}

/* Kinds added after Module 1 (kept apart so the switch above stays exhaustive per kind). */
function rightOther(task: ExtensionTask): unknown {
  const t = task as unknown as { kind: string; items?: { id: string; accept: Record<string, string[]> }[]; fields?: { id: string }[] };
  if (t.kind === "classify" && t.items && t.fields) {
    return Object.fromEntries(t.items.map((i) => [i.id, Object.fromEntries(t.fields!.map((f) => [f.id, i.accept[f.id][0]]))]));
  }
  throw new Error(`no right answer for kind ${t.kind}`);
}

export function rightAnswers(ext: ExtensionManifest, opening?: string): Record<string, unknown> {
  return Object.fromEntries(ext.tasks.map((t) => [t.id, rightAnswer(t, opening)]));
}
