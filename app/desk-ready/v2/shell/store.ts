/* Desk Ready v2 progress in this browser, under the `desk2:` prefix so v1
 * progress is never touched. Every read and write is wrapped: blocked
 * storage (a private window, a locked-down work PC) must never break a
 * lesson, it only means progress is not remembered here. The place in each
 * module and the module last in are also kept on the learner's account:
 * write those through learn/progress.ts (savePlace, saveLast), not here. */

/** The ONE remembered practice computer every module's Do-it steps share.
 *  The simulator stores it under desk2:pc (its storageKey is "pc"). */
export const PC = "pc";
export const PC_STORE = `desk2:${PC}`;

export const KEY = {
  beat: (mod: string) => `desk2:${mod}:beat`,
  reached: (mod: string) => `desk2:${mod}:reached`,
  /** When the beat was saved (ms), so this browser and the account can tell
   *  which place is newer (learn/deskSync.ts). */
  at: (mod: string) => `desk2:${mod}:at`,
  pins: (mod: string) => `desk2:cheat-pins-${mod}`,
  /** Which Do-it steps of a lesson are done ("1"/"0" per step). */
  doIt: (lessonId: string) => `desk2:do:${lessonId}`,
  /** The module the learner was last in, for "carry on" on the v2 home. */
  last: "desk2:last",
  lastAt: "desk2:last:at",
};

/** Forget every Desk Ready v2 practice and progress key in this browser:
 *  the full "Reset the practice computer" (progress too when asked). */
export function clearKeys(match: (key: string) => boolean): void {
  try {
    const ls = window.localStorage;
    const keys: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.startsWith("desk2:") && match(k)) keys.push(k);
    }
    for (const k of keys) ls.removeItem(k);
  } catch {
    /* storage blocked: nothing was remembered anyway */
  }
}

export function readStr(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStr(key: string, v: string): void {
  try {
    window.localStorage.setItem(key, v);
  } catch {
    /* storage blocked */
  }
}

export function readNum(key: string): number | null {
  try {
    const v = window.localStorage.getItem(key);
    if (v === null) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function writeNum(key: string, n: number): void {
  try {
    window.localStorage.setItem(key, String(n));
  } catch {
    /* storage blocked: progress is simply not remembered */
  }
}

export function readList(key: string): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writeList(key: string, list: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
}
