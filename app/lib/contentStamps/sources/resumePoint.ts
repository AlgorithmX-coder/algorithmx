import fs from "node:fs";
import path from "node:path";
import { sourceHash } from "../hash";
import type { StampSource } from "../stamps";

/* Cyber Explorers, Cyber Ops, Cyber Pro and Desk Ready. Their lessons are
 * defined in code (components, lab widgets, a boss component inside a
 * manifest), so each is hashed over the source text of the files that
 * define its screens, line endings made the same (hash.ts sourceHash).
 * A comment edit in one of those files counts as a change too.
 *
 * Keys are the units each course saves its place under:
 *  - Explorers: the case id ("explorers-m06"), ResumePoint "explorers";
 *  - Ops: the module number ("7"), ResumePoint "ops";
 *  - Pro: the module's manifest id ("module-04", "week-01"), ResumePoint "pro";
 *  - Desk Ready: the rebuilt module id ("m5"), the desk2 place keys. */

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const list = (rel: string) => fs.readdirSync(path.join(ROOT, rel)).sort();
const isTest = (f: string) => /\.test\.tsx?$/.test(f);

/* Explorers: cases 1-5 play their mission manifest; cases 6-20 play a
 * script (phone, console or war room) and carry the manifest too. */
function explorersFiles(): Record<string, string[]> {
  const scripts: Record<string, string> = {};
  for (const dir of ["phone", "console", "warroom"]) {
    for (const f of list(`app/explorers/${dir}`)) {
      const m = /^case(\d\d)\.ts$/.exec(f);
      if (m) scripts[m[1]] = `app/explorers/${dir}/${f}`;
    }
  }
  const out: Record<string, string[]> = {};
  for (const f of list("app/explorers/missions")) {
    const m = /^mission(\d\d)\.ts$/.exec(f);
    if (!m) continue;
    out[`explorers-m${m[1]}`] = [`app/explorers/missions/${f}`, ...(scripts[m[1]] ? [scripts[m[1]]] : [])];
  }
  return out;
}

/* Ops: one file per module, app/operators/range/moduleNN.tsx. */
function opsFiles(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const f of list("app/operators/range")) {
    const m = /^module(\d\d)\.tsx$/.exec(f);
    if (m) out[String(Number(m[1]))] = [`app/operators/range/${f}`];
  }
  return out;
}

/* Pro: one folder per module under app/pro/lessons (index.ts names the
 * manifest id; the topics sit beside it). */
function proFiles(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const dir of list("app/pro/lessons")) {
    const rel = `app/pro/lessons/${dir}`;
    if (!fs.statSync(path.join(ROOT, rel)).isDirectory()) continue;
    const index = read(`${rel}/index.ts`);
    const id = /\bid:\s*"([a-z0-9-]+)"/.exec(index)?.[1];
    if (!id) throw new Error(`content stamps: no manifest id in ${rel}/index.ts`);
    const files = list(rel).filter((f) => /\.tsx?$/.test(f) && !isTest(f));
    out[id] = files.map((f) => `${rel}/${f}`);
  }
  return out;
}

/* Desk Ready: each rebuilt module is app/desk-ready/v2/modules/mN.tsx plus
 * its mNChecks / mNData / mNFigures / mNSteps files. */
function deskFiles(): Record<string, string[]> {
  const files: Record<string, string[]> = {};
  for (const f of list("app/desk-ready/v2/modules")) {
    const m = /^(m\d+)(?=[A-Z.])/.exec(f);
    if (!m || isTest(f) || !/\.tsx?$/.test(f)) continue;
    (files[m[1]] ??= []).push(`app/desk-ready/v2/modules/${f}`);
  }
  const out: Record<string, string[]> = {};
  for (const id of Object.keys(files).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))) out[id] = files[id];
  return out;
}

/* The files each unit is hashed over, by stamps file. Every file belongs
 * to one unit only, and no course list or registry (the page that lists
 * the cases, modules.ts, a catalogue, a lessons index) is ever one of
 * them, so a list-only change moves no unit's stamp. */
export const UNIT_FILES: Record<string, () => Record<string, string[]>> = {
  "cyber-explorers": explorersFiles,
  "cyber-ops": opsFiles,
  "cyber-pro": proFiles,
  "desk-ready": deskFiles,
};

const hashed = (files: () => Record<string, string[]>) => () => {
  const out: Record<string, string> = {};
  for (const [unit, paths] of Object.entries(files())) out[unit] = sourceHash(...paths.map(read));
  return out;
};

export const STAMP_SOURCES: StampSource[] = Object.entries(UNIT_FILES).map(([file, files]) => ({ file, hashes: hashed(files) }));
