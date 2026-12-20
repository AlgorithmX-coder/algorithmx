import Player from "@/app/corporate-v2/player/Player";
import { DEFAULT_FIRM, TRACKS, type ModuleManifest, type Phase } from "@/app/ai-cleared/engine/types";
import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import { keyCardSets } from "@/app/corporate-v2/player/keycard/keyCards";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";

/* Dev-only preview of the new AI Fluent library modules on the v2 player,
 * before the catalogue and the picker reach them: no database and no model,
 * replies are scripted and nothing persists. Middleware 404s /dev in
 * production, so this route is never reachable there.
 * ?m=101 or ?m=105 picks the module, ?track= the desk (every library module has one
 * block for all desks), ?phase=practise|prove starts there, ?tool= sets the
 * tool (a pick stored in localStorage cv2:tool still wins after mount). */
export const dynamic = "force-dynamic";
export const metadata = { title: "AI Fluent library · preview" };

/* every library module with a manifest, in number order */
const LIBRARY = LIBRARY_MANIFESTS as Record<number, ModuleManifest>;
const LIST: ModuleSummary[] = Object.values(LIBRARY).map((m) => ({ n: m.n, title: m.title, minutes: m.minutes, available: true }));
const getModule = (n: number) => LIBRARY[n] ?? null;

const PHASES: Phase[] = ["learn", "practise", "prove"];
const TOOL_IDS = ["copilot", "chatgpt", "gemini", "claude"] as const;

export default async function DevFluentLibrary({ searchParams }: { searchParams: Promise<{ m?: string; track?: string; phase?: string; tool?: string }> }) {
  const { m, track: trackParam, phase, tool: toolParam } = await searchParams;
  const manifest = getModule(Number(m ?? 101)) ?? LIBRARY[101];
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
