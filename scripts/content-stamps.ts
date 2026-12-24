/* Brings the content stamps up to date (app/lib/contentStamps/stamps.ts).
 *
 *   npm run content:stamps            recompute every lesson's hash; every
 *                                     lesson whose content differs from
 *                                     origin/main gets changedAt = now, so a
 *                                     learner who saved a place in it before
 *                                     now starts it again from the top;
 *                                     lessons this branch did not change keep
 *                                     main's stamp
 *   npm run content:stamps -- --check say what is out of date, change nothing
 *   npm run content:stamps -- --at=2026-12-01T00:00:00.000Z
 *                                     use that time instead of now
 *   npm run content:stamps -- --keep-times
 *                                     take the new hashes but keep each
 *                                     lesson's changedAt: ONLY for an edit
 *                                     learners cannot see (a refactor or a
 *                                     comment in a code-defined lesson), so
 *                                     nobody is restarted for it
 *   npm run content:stamps -- --base=<ref>
 *                                     compare with <ref> instead of origin/main
 *
 * Run it after editing any lesson's content, and commit the JSON it writes
 * with the edit. The stamps test fails until you do.
 *
 * WORKFLOW: changedAt is when this ran, not when the change went live, so a
 * learner who saves a place between the two keeps it. Run it once more as
 * the LAST commit before merging any content PR (git fetch, bring the branch
 * up to date with main, run, commit): each run moves the changed lessons'
 * time up to now, and only theirs. */

import path from "node:path";
import { readStamps, readStampsAt, sourceModules, writeStamps } from "../app/lib/contentStamps/files";
import { FIRST_STAMP_AT, updateStamps, type StampSource } from "../app/lib/contentStamps/stamps";

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const keepTimes = args.includes("--keep-times");
  const atArg = args.find((a) => a.startsWith("--at="))?.slice("--at=".length);
  const baseRef = args.find((a) => a.startsWith("--base="))?.slice("--base=".length) ?? "origin/main";
  const now = atArg ? new Date(atArg).toISOString() : new Date().toISOString();
  let dirty = 0;
  for (const mod of sourceModules()) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { STAMP_SOURCES } = require(mod) as { STAMP_SOURCES: StampSource[] };
    for (const src of STAMP_SOURCES) {
      const where = `${src.file}.json (${path.basename(mod)})`;
      const current = readStamps(src.file);
      const hashes = src.hashes();
      if (check) {
        const stale = Object.keys(hashes).filter((u) => current[u]?.hash !== hashes[u]);
        const gone = Object.keys(current).filter((u) => !(u in hashes));
        if (stale.length || gone.length) {
          dirty += stale.length + gone.length;
          console.log(`${where}: OUT OF DATE: ${[...stale, ...gone].join(", ")}`);
        } else console.log(`${where}: up to date, ${Object.keys(hashes).length} lessons`);
        continue;
      }
      /* main's file; when main has none (this branch adds it), the branch's */
      const onBase = readStampsAt(baseRef, src.file);
      const base = onBase ?? current;
      /* a file made from nothing stamps every lesson in the past, so
       * bringing stamps to a course restarts nobody */
      const at = !atArg && !onBase && Object.keys(current).length === 0 ? FIRST_STAMP_AT : now;
      const { next, changed, added, removed } = updateStamps(base, hashes, at, keepTimes, current);
      const same = JSON.stringify(next) === JSON.stringify(current);
      const vs = onBase ? baseRef : "this branch";
      const parts = [changed.length && `changed ${changed.join(", ")}`, added.length && `new ${added.join(", ")}`, removed.length && `gone ${removed.join(", ")}`].filter(Boolean).join("; ");
      if (!same) writeStamps(src.file, next);
      if (!parts) console.log(`${where}: same as ${vs}, ${Object.keys(next).length} lessons${same ? "" : " (file rewritten)"}`);
      else console.log(`${where}: vs ${vs}: ${parts} (${keepTimes ? "changedAt kept" : `changedAt ${at}`})`);
    }
  }
  if (check && dirty) {
    console.log("Run `npm run content:stamps` and commit the JSON.");
    process.exit(1);
  }
}

main();
