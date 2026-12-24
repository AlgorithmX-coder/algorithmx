import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { StampFile } from "./stamps";

/* Reading and writing the stamps files (stamps.ts). Node only: used by
 * scripts/content-stamps.ts and the stamps tests, never by the app, which
 * imports the JSON directly. Paths are from the repo root, where both run. */

export const STAMPS_DIR = path.join(process.cwd(), "app", "lib", "contentStamps");
export const SOURCES_DIR = path.join(STAMPS_DIR, "sources");

export const stampsPath = (file: string) => path.join(STAMPS_DIR, `${file}.json`);

/* The source modules that define stamps files: every .ts in sources/ that
 * is not a test. */
export function sourceModules(): string[] {
  return fs
    .readdirSync(SOURCES_DIR)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .sort()
    .map((f) => path.join(SOURCES_DIR, f));
}

/* The stamps files on disk, by name ("ai-cleared"). */
export function stampFiles(): string[] {
  return fs
    .readdirSync(STAMPS_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -".json".length))
    .sort();
}

export function readStamps(file: string): StampFile {
  const p = stampsPath(file);
  if (!fs.existsSync(p)) return {};
  return JSON.parse(fs.readFileSync(p, "utf8")) as StampFile;
}

/* A stamps file as it is at a git ref (origin/main), or null when the ref
 * or the file is not there (a course whose stamps this branch adds). */
export function readStampsAt(ref: string, file: string): StampFile | null {
  try {
    const text = execFileSync("git", ["show", `${ref}:app/lib/contentStamps/${file}.json`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return JSON.parse(text) as StampFile;
  } catch {
    return null;
  }
}

export function writeStamps(file: string, stamps: StampFile): void {
  const text = JSON.stringify(stamps, null, 2).replace(/\n/g, os.EOL) + os.EOL;
  fs.writeFileSync(stampsPath(file), text, "utf8");
}
