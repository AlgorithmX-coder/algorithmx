import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Practise } from "@/app/ai-cleared/engine/types";
import { MADE_UP_CHIP, NOTHING_SENT_CHIP, OWN_WORK_CHIP, PRACTICE_SENDS, chipFor, modelNoteFor } from "./disclosure";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { TRACKS, practisesOf, resolveTrack } from "@/app/ai-cleared/engine/types";

/* The chip says what each practice does. A practice whose code calls a
 * model route must not show "nothing is sent". */

const ROOT = process.cwd();
const MODEL_ROUTE = /\/api\/ai-fluent\/(reply|grade)|\/api\/ai-cleared\/(reply|grade)/;
const REGISTRY = join(ROOT, "app/corporate-v2/player/practice/registry.tsx");

/** True when any source file in the folder calls a model route. */
function folderCallsModel(dir: string): boolean {
  return readdirSync(dir, { withFileTypes: true }).some(
    (e) => e.isFile() && /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) && MODEL_ROUTE.test(readFileSync(join(dir, e.name), "utf8")),
  );
}

/** The folder each practice kind's component lives in, read from registry.tsx. */
function componentFolders(): Record<string, string> {
  const src = readFileSync(REGISTRY, "utf8");
  const imports = new Map<string, string>();
  for (const m of src.matchAll(/import (\w+)(?:, \{[^}]*\})? from "([^"]+)";/g)) {
    const spec = m[2];
    const file = spec.startsWith("@/") ? join(ROOT, spec.slice(2)) : spec.startsWith(".") ? join(dirname(REGISTRY), spec) : null;
    if (file) imports.set(m[1], dirname(file));
  }
  const out: Record<string, string> = {};
  for (const m of src.matchAll(/(\w+):\s*\{\s*component:\s*(\w+)/g)) {
    /* A component defined in the registry itself (InboxEntry) lives beside it. */
    out[m[1]] = imports.get(m[2]) ?? dirname(REGISTRY);
  }
  return out;
}

const sample = (kind: string, extra: Record<string, unknown> = {}) => ({ kind, ...extra }) as unknown as Practise;

describe("practice chip", () => {
  const folders = componentFolders();

  it("finds the component of every practice kind", () => {
    /* situations points at the shared placeholder, which calls nothing. */
    const kinds = Object.keys(PRACTICE_SENDS).filter((k) => k !== "situations");
    expect(Object.keys(folders).sort()).toEqual(kinds.sort());
  });

  it("never says nothing is sent on a practice whose code calls a model", () => {
    const wrong: string[] = [];
    for (const [kind, dir] of Object.entries(folders)) {
      const calls = folderCallsModel(dir);
      if (calls && (chipFor(sample(kind)) === NOTHING_SENT_CHIP || !modelNoteFor(sample(kind)))) wrong.push(`${kind} calls a model but says nothing is sent`);
      if (!calls && PRACTICE_SENDS[kind as Practise["kind"]].model !== "none") wrong.push(`${kind} declares a model but its code calls none`);
    }
    expect(wrong).toEqual([]);
  });

  /* 20 s, not the 5 s default: this reads every source file under app, which runs past 5 s when the
     whole suite loads a slow machine at once. Only this test is given more. */
  it("any other screen that calls a model sets its own chip", () => {
    const wrong: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== "node_modules" && e.name !== "dev") walk(p);
        } else if (/\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name)) {
          const src = readFileSync(p, "utf8");
          if (src.includes("<Workstation") && folderCallsModel(dir) && !/<Workstation[\s\S]*?chip=/.test(src)) wrong.push(p);
        }
      }
    };
    walk(join(ROOT, "app"));
    expect(wrong).toEqual([]);
  }, 20_000);

  it("says what each kind of practice does", () => {
    expect(chipFor(sample("sort"))).toBe(NOTHING_SENT_CHIP);
    expect(modelNoteFor(sample("sort"))).toBeNull();
    expect(chipFor(sample("sandbox"))).toBe(MADE_UP_CHIP);
    expect(modelNoteFor(sample("sandbox"))).toBe("What you type here goes to an AI model to be answered and marked. We do not store it.");
    expect(modelNoteFor(sample("loop"))).toBe("What you type here goes to an AI model to be answered and marked. We do not store it.");
    expect(modelNoteFor(sample("loop", { playbook: { workflow: "Draft", whenToUse: "", check: "" } }))).toBe(
      "What you type here goes to an AI model to be answered and marked. We do not store it unless you save it to your playbook.",
    );
    expect(modelNoteFor(sample("loop"), { model: "marks" })).toBe("What you type here goes to an AI model to be marked. We do not store it.");
  });

  it("lets a practice set its own chip", () => {
    const own = { model: "answers-and-marks" as const, chip: () => "Practice copy · real details in [brackets]" };
    expect(chipFor(sample("loop"), own)).toBe("Practice copy · real details in [brackets]");
  });
});

describe("the AI Fluent library's practices", () => {
  const practicesOf = (n: number) => practisesOf(resolveTrack(getFluentModule(n)!, "general").block);

  it("the practice on the learner's own work says brackets, not real details, keyed on bracketCheck", () => {
    expect(chipFor(sample("loop", { bracketCheck: true }))).toBe(OWN_WORK_CHIP);
    expect(chipFor(sample("loop"))).toBe(MADE_UP_CHIP);
    const own = practicesOf(401).find((p) => p.kind === "loop")!;
    expect(chipFor(own)).toBe("Practice copy · [brackets], not real details");
    for (const n of [101, 102]) for (const p of practicesOf(n).filter((x) => x.kind === "loop")) expect(chipFor(p)).toBe(MADE_UP_CHIP);
  });

  it("only the loops in 101, 102 and 401 say anything is sent, on every module and track", () => {
    const sending: string[] = [];
    for (const m of LIBRARY) {
      const manifest = getFluentModule(m.n);
      if (!manifest) continue;
      for (const track of TRACKS) {
        practisesOf(resolveTrack(manifest, track).block).forEach((p) => {
          if (chipFor(p) !== NOTHING_SENT_CHIP || modelNoteFor(p)) sending.push(`${m.n} ${p.kind}`);
        });
      }
    }
    expect([...new Set(sending)].sort()).toEqual(["101 loop", "102 loop", "401 loop"]);
  });

  it("the coach line on 101, 102 and 401 is true of each practice as a whole: answered, and marked on at least one turn", () => {
    for (const n of [101, 102, 401]) {
      for (const p of practicesOf(n)) {
        if (p.kind !== "loop") continue;
        expect(p.turns.some((t) => !t.asSent), `${n}: a turn is marked`).toBe(true);
        expect(modelNoteFor(p)).toBe(p.playbook ? "What you type here goes to an AI model to be answered and marked. We do not store it unless you save it to your playbook." : "What you type here goes to an AI model to be answered and marked. We do not store it.");
      }
    }
  });
});
