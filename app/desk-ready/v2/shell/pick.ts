/* The check for a "pick" step (choose the better line, or tick every one
 * that applies): pure, so it is unit-tested. A wrong pick is refused with
 * that option's own reason; a pick that is right but short says how many
 * are still to find. */

import { fail, pass, pending, type CheckResult } from "./sim";

export interface PickOption {
  text: string;
  correct?: boolean;
  why: string;
}

export function pickCheck(options: PickOption[], several = false, note?: string) {
  const right = options.filter((o) => o.correct).map((o) => o.text);
  return (picked: string[]): CheckResult => {
    if (!picked.length) return pending(several ? "Tick every one that applies, then press Check my answer." : "Choose one, then press Check my answer.");
    const wrong = options.find((o) => !o.correct && picked.includes(o.text));
    if (wrong) return fail(several ? `"${wrong.text}" is not one of them. ${wrong.why}` : wrong.why);
    const missing = right.filter((t) => !picked.includes(t));
    if (missing.length) return fail(`Right so far, but there ${missing.length === 1 ? "is 1 more" : `are ${missing.length} more`} to find. Read it again, line by line.`);
    const chosen = options.find((o) => o.correct && picked.includes(o.text));
    return pass(note ?? (several ? undefined : chosen?.why));
  };
}
