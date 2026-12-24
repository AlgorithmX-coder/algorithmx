import { createHash } from "node:crypto";
import { stableStringify } from "./stamps";

/* Fingerprints for content stamps (stamps.ts). Node only: the script and
 * the stamps test compute hashes; the app only reads the JSON files.
 * Sixteen hex characters of SHA-256 is plenty to tell two versions of a
 * lesson apart. */

const short = (text: string) => createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16);

/* A lesson defined as plain data (a manifest, a week's screens). */
export function contentHash(content: unknown): string {
  return short(stableStringify(content));
}

/* A lesson defined in code (a component, a script with functions): its
 * source text, with line endings made the same so a Windows checkout and
 * the CI checkout agree. */
export function sourceHash(...texts: string[]): string {
  return short(texts.map((t) => t.replace(/\r\n?/g, "\n")).join("\n\u0000\n"));
}
