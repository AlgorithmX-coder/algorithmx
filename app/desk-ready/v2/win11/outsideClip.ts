/* Ctrl+V with two clipboards: the practice computer's own (what Excel,
 * Notepad and the rest copied inside it) and the learner's real one (what
 * they copied outside it: another window, the lesson text). A real computer
 * has one clipboard, so the newer of the two wins.
 *
 * The practice apps copy without touching the real clipboard, so a real
 * clipboard that differs from the practice one is only newer if the learner
 * could have copied something since: they left the page (another window or
 * tab) or copied on the page outside the practice computer. */

export type PasteFrom = "outside" | "practice";

export function pasteFrom(o: {
  /** The text on the real clipboard ("" when the browser gave none). */
  real: string;
  /** The practice clipboard's text, or null when it holds none. */
  practice: string | null;
  /** When the practice clipboard last changed (0 = not since the page opened). */
  practiceAt: number;
  /** When the learner last left the page or copied outside the practice computer. */
  outsideAt: number;
}): PasteFrom {
  const real = norm(o.real);
  if (!real.trim()) return "practice";
  if (o.practice === null) return "outside";
  if (norm(o.practice) === real) return "practice"; // the same thing: keep Excel's own copy (formulas, formats)
  return o.outsideAt > o.practiceAt ? "outside" : "practice";
}

const norm = (t: string) => t.replace(/\r\n/g, "\n").replace(/\n+$/, "");
