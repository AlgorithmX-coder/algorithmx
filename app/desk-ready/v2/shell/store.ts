/* Desk Ready v2 progress in this browser, under the `desk2:` prefix so v1
 * progress is never touched. Every read and write is wrapped: blocked
 * storage (a private window, a locked-down work PC) must never break a
 * lesson, it only means progress is not remembered. */

export const KEY = {
  beat: (mod: string) => `desk2:${mod}:beat`,
  reached: (mod: string) => `desk2:${mod}:reached`,
  pins: (mod: string) => `desk2:cheat-pins-${mod}`,
};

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
