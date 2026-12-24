import { getAvailableWeeks, getWeekContent } from "@/app/lesson/weekContent";
import { contentHash } from "../hash";
import type { StampSource } from "../stamps";

/* Cyber Heroes: one stamp per week, keyed by the week number ("12"),
 * hashed over the week's content exactly as the lesson gets it
 * (getWeekContent). Week content is plain data. */

function weekHashes(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const w of getAvailableWeeks()) {
    const content = getWeekContent(w);
    if (content) out[String(w)] = contentHash(content);
  }
  return out;
}

export const STAMP_SOURCES: StampSource[] = [{ file: "cyber-heroes", hashes: weekHashes }];
