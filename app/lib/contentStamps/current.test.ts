import { describe, expect, it } from "vitest";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readStamps, sourceModules, stampFiles } from "./files";
import { outOfDate, type StampSource } from "./stamps";

/* Every stamps file matches the content it stamps. When this fails you
 * changed a lesson: run `npm run content:stamps` and commit the JSON, so
 * learners part way through that lesson start it again from the top
 * rather than landing on a screen that has moved. */

async function allSources(): Promise<{ mod: string; src: StampSource }[]> {
  const out: { mod: string; src: StampSource }[] = [];
  for (const mod of sourceModules()) {
    const { STAMP_SOURCES } = (await import(/* @vite-ignore */ pathToFileURL(mod).href)) as { STAMP_SOURCES: StampSource[] };
    for (const src of STAMP_SOURCES) out.push({ mod: path.basename(mod), src });
  }
  return out;
}

describe("content stamps are current", async () => {
  const sources = await allSources();

  it("finds the stamp sources", () => {
    expect(sources.length).toBeGreaterThan(0);
  });

  for (const { mod, src } of sources) {
    it(`${src.file}.json matches its content (${mod})`, () => {
      const hashes = src.hashes();
      expect(Object.keys(hashes).length).toBeGreaterThan(0);
      const bad = outOfDate(readStamps(src.file), hashes);
      expect(bad, `Lesson content changed in ${src.file}: ${bad.join(", ")}. Run \`npm run content:stamps\` and commit app/lib/contentStamps/${src.file}.json (anyone part way through that lesson then starts it again; use \`npm run content:stamps -- --keep-times\` only when learners will see no difference).`).toEqual([]);
    }, 60_000);
  }

  it("has no stamps file without a source", () => {
    const named = new Set(sources.map((s) => s.src.file));
    expect(stampFiles().filter((f) => !named.has(f))).toEqual([]);
  });
});
