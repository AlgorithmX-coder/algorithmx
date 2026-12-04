import Player from "@/app/corporate-v2/player/Player";
import { defaultToolFor } from "@/app/corporate-v2/player/toolChoice";
import { DEFAULT_FIRM, TRACKS, type Phase } from "@/app/ai-cleared/engine/types";
import { MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";

/* Dev-only preview of an AI Cleared module on the v2 player, with no
 * database: nothing persists, every reply is scripted. Mirrors
 * /dev/ai-cleared. Middleware 404s /dev in production.
 * ?m=1..5 picks the module, ?track=finance|legal|hr|general the desk,
 * ?phase=practise|prove starts there as a resumed learner would,
 * ?done=all marks every other module done. ?tool= sets the firm's tool;
 * a pick stored by the tool picker (localStorage cv2:tool) still wins after
 * mount, so clear it when testing tools from the address bar. */
export const dynamic = "force-dynamic";
export const metadata = { title: "AI Cleared · Corporate v2" };

const PHASES: Phase[] = ["learn", "practise", "prove"];
const TOOLS = ["copilot", "chatgpt", "gemini", "claude"] as const;

export default async function DevCorporateV2AiCleared({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; track?: string; done?: string; phase?: string; tool?: string }>;
}) {
  const { m, track: trackParam, done, phase, tool: toolParam } = await searchParams;
  const manifest = getModule(Number(m ?? 1)) ?? getModule(1)!;
  const track = TRACKS.find((t) => t === trackParam) ?? "finance";
  const firm = {
    ...DEFAULT_FIRM,
    name: "Marlow Fenwick LLP",
    contactName: "Priya Nair",
    contactRole: "Data Protection Officer",
    /* A tool name only: the manifests add "with your work account". */
    approvedTools: ["Microsoft 365 Copilot"],
    askFirstTools: ["Claude Team", "Gemini in Google Workspace"],
    bannedTools: ["Personal ChatGPT", "Browser extensions that read the page", "Meeting note-takers"],
  };
  const tool = TOOLS.find((t) => t === toolParam);
  return (
    <Player
      key={`${manifest.n}:${track}:${phase ?? ""}:${tool ?? ""}`}
      manifest={manifest}
      track={track}
      firm={firm}
      firmTool={tool ?? defaultToolFor(firm)}
      learnerName="Hannah"
      courseMap={MODULE_LIST.map((x) => ({ ...x, done: done === "all" && x.n !== manifest.n }))}
      initialPhase={PHASES.find((p) => p === phase)}
      live={false}
    />
  );
}
