/* Brings the content stamps up to date (app/lib/contentStamps/stamps.ts).
 *
 *   npm run content:stamps            recompute every lesson's hash; any
 *                                     lesson whose content changed gets
 *                                     changedAt = now, so a learner who
 *                                     saved a place in it before now starts
 *                                     it again from the top
 *   npm run content:stamps -- --check say what is out of date, change nothing
 *   npm run content:stamps -- --at=2026-12-01T00:00:00.000Z
 *                                     use that time instead of now
 *   npm run content:stamps -- --keep-times
 *                                     take the new hashes but keep each
 *                                     lesson's changedAt: ONLY for an edit
 *                                     learners cannot see (a refactor or a
 *                                     comment in a code-defined lesson), so
 *                                     nobody is restarted for it
 *
 * Run it after editing any lesson's content, and commit the JSON it writes
 * with the edit. The stamps test fails until you do. */

import path from "node:path";
import { readStamps, sourceModules, writeStamps } from "../app/lib/contentStamps/files";
import { updateStamps, type StampSource } from "../app/lib/contentStamps/stamps";

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const keepTimes = args.includes("--keep-times");
  const atArg = args.find((a) => a.startsWith("--at="))?.slice("--at=".length);
  const at = atArg ? new Date(atArg).toISOString() : new Date().toISOString();
  let dirty = 0;
  for (const mod of sourceModules()) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { STAMP_SOURCES } = require(mod) as { STAMP_SOURCES: StampSource[] };
    for (const src of STAMP_SOURCES) {
      const old = readStamps(src.file);
      const { next, changed, added, removed } = updateStamps(old, src.hashes(), at, keepTimes);
      const moved = changed.length + added.length + removed.length;
      const where = `${src.file}.json (${path.basename(mod)})`;
      if (!moved) {
        console.log(`${where}: up to date, ${Object.keys(next).length} lessons`);
        continue;
      }
      dirty += moved;
      const parts = [changed.length && `changed ${changed.join(", ")}`, added.length && `new ${added.join(", ")}`, removed.length && `gone ${removed.join(", ")}`].filter(Boolean).join("; ");
      if (check) {
        console.log(`${where}: OUT OF DATE: ${parts}`);
      } else {
        writeStamps(src.file, next);
        console.log(`${where}: ${parts} (${keepTimes ? "changedAt kept" : `changedAt ${at}`})`);
      }
    }
  }
  if (check && dirty) {
    console.log("Run `npm run content:stamps` and commit the JSON.");
    process.exit(1);
  }
}

main();
