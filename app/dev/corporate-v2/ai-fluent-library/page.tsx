import Player from "@/app/corporate-v2/player/Player";
import { DEFAULT_FIRM, TRACKS, type ModuleManifest, type Phase } from "@/app/ai-cleared/engine/types";
import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import { keyCardSets } from "@/app/corporate-v2/player/keycard/keyCards";
import { FLUENT_MODULE_101 } from "@/app/ai-fluent/manifests/module101";
import { FLUENT_MODULE_102 } from "@/app/ai-fluent/manifests/module102";
import { FLUENT_MODULE_103 } from "@/app/ai-fluent/manifests/module103";
import { FLUENT_MODULE_104 } from "@/app/ai-fluent/manifests/module104";
import { FLUENT_MODULE_105 } from "@/app/ai-fluent/manifests/module105";
import { FLUENT_MODULE_301 } from "@/app/ai-fluent/manifests/module301";
import { FLUENT_MODULE_320 } from "@/app/ai-fluent/manifests/module320";
import { FLUENT_MODULE_326 } from "@/app/ai-fluent/manifests/module326";
import { FLUENT_MODULE_203 } from "@/app/ai-fluent/manifests/module203";
import { FLUENT_MODULE_303 } from "@/app/ai-fluent/manifests/module303";

/* Dev-only preview of the new AI Fluent library modules on the v2 player,
 * before the catalogue and the picker reach them: no database and no model,
 * replies are scripted and nothing persists. Middleware 404s /dev in
 * production, so this route is never reachable there.
 * ?m=101 or ?m=105 picks the module, ?track= the desk (every library module has one
 * block for all desks), ?phase=practise|prove starts there, ?tool= sets the
 * tool (a pick stored in localStorage cv2:tool still wins after mount). */
export const dynamic = "force-dynamic";
export const metadata = { title: "AI Fluent library · preview" };

const LIBRARY: Record<number, ModuleManifest> = {
  101: FLUENT_MODULE_101,
  102: FLUENT_MODULE_102,
  103: FLUENT_MODULE_103,
  104: FLUENT_MODULE_104,
  105: FLUENT_MODULE_105,
  301: FLUENT_MODULE_301,
  320: FLUENT_MODULE_320,
  326: FLUENT_MODULE_326,
  203: FLUENT_MODULE_203,
  303: FLUENT_MODULE_303,
};
const LIST: ModuleSummary[] = Object.values(LIBRARY).map((m) => ({ n: m.n, title: m.title, minutes: m.minutes, available: true }));
const getModule = (n: number) => LIBRARY[n] ?? null;

const PHASES: Phase[] = ["learn", "practise", "prove"];
const TOOL_IDS = ["copilot", "chatgpt", "gemini", "claude"] as const;

export default async function DevFluentLibrary({ searchParams }: { searchParams: Promise<{ m?: string; track?: string; phase?: string; tool?: string }> }) {
  const { m, track: trackParam, phase, tool: toolParam } = await searchParams;
  const manifest = getModule(Number(m ?? 101)) ?? FLUENT_MODULE_101;
  const track = TRACKS.find((t) => t === trackParam) ?? "general";
  const tool = TOOL_IDS.find((t) => t === toolParam) ?? "copilot";
  return (
    <Player
      key={`${manifest.n}:${track}:${phase ?? ""}:${tool}`}
      manifest={manifest}
      track={track}
      firm={DEFAULT_FIRM}
      firmTool={tool}
      learnerName="Hannah"
      courseMap={LIST.map((x) => ({ ...x, done: false }))}
      initialPhase={PHASES.find((p) => p === phase)}
      live={false}
      exitHref="/dev/corporate-v2/ai-fluent-library"
      keyCards={keyCardSets(manifest, LIST, getModule, [])}
    />
  );
}
