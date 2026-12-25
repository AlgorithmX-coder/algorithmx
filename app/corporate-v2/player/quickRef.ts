/* The coach's Quick reference during Prove. Cyber Awareness (UAT 12-22)
 * and AI Cleared (UAT 12-24, every module): the quick reference holds the
 * module's rules almost word for word, so open beside a Prove question it
 * gives the answer away. It is not shown on those courses' Prove items; it
 * is back on the result, and on every Learn and Practise screen. AI Fluent
 * keeps it on Prove, as before. */

export const NO_QUICK_REF_IN_PROVE: readonly string[] = ["cyber-awareness", "ai-cleared"];

export function quickRefInProve(course: string): boolean {
  return !NO_QUICK_REF_IN_PROVE.includes(course);
}
